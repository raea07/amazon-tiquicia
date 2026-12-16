#!/usr/bin/env bash
# Makes a LOCAL database look as if its demo data had been seeded N days ago,
# so the SQL suites can be run against data as old as the hosted test
# database's (seeded once and never reloaded).
#
#   age-local-data.sh <days>
#
# Typical use, on a lane of your own (never one somebody else is using):
#
#   eval "$(tools/dev/stack.sh env 9)"
#   pnpm db:local:reset
#   bash supabase/scripts/age-local-data.sh 45
#   pnpm db:local:test          # runs the suites; it does not reset first
#
# Connection settings are the ones local-db.sh uses: PG_ADMIN_URL (default the
# local superuser) and PG_DB_NAME (default yuntera_local). It refuses any
# database whose name is not yuntera_local or yuntera_lane<N>, and any host
# other than 127.0.0.1 or localhost: it rewrites every date in the database
# and is for a disposable local copy only.
#
# What it does, in one transaction:
#   - switches triggers off for its own session (session_replication_role =
#     replica), so no `updated_at` trigger, audit trigger or outbox trigger
#     fires and no foreign-key check runs for these updates;
#   - in every table of the public, private, auth and storage schemas, moves
#     every stored `timestamptz` and `timestamp` back by N days and every
#     `date` back by N days, all columns of a row in the same statement, so
#     what must move together (placed, delivered and the return deadline of an
#     order; a parcel and its order; a route and its service day; a session and
#     its expiry) keeps the same distance;
#   - moves in two steps (far into the past, then forward to the target), so a
#     unique key on a date (a payout run's cut-off day, a zone's closed day)
#     never meets a row not yet moved;
#   - leaves alone the dates that are facts of the calendar rather than of the
#     seed: public.holidays.day and public.fee_schedules.effective_from, which
#     the migrations write as fixed days and which the hosted database also
#     holds unmoved.
#
# Its limits (what an aged lane does NOT reproduce):
#   - Dates inside text or jsonb (order event payloads, audit details, outbox
#     payloads, invoice XML, app_settings values) are not moved.
#   - Counters that a nightly job would have refreshed (products.views_30d,
#     units_sold_30d and the like) keep the values of seed time.
#   - It ages only what the seed made. The hosted database also holds rows
#     that journeys and checks left behind after the seed (orders, refunds,
#     returns, payouts); a suite that passes on an aged lane can still meet
#     those there.
#   - Generated columns hold no dates, so none needs recomputing; if one ever
#     does, it is recomputed by PostgreSQL on update as usual.
#   - Rows written by the migrations at migration time (settings, zones) are
#     moved too; on the hosted database those are older still, which no suite
#     is known to read.
#   - It moves whole days, so the time of day of every timestamp is kept.
set -euo pipefail

DAYS="${1:-}"
if ! [[ "$DAYS" =~ ^[0-9]+$ ]] || [ "$DAYS" -lt 1 ] || [ "$DAYS" -gt 3650 ]; then
  echo "usage: $0 <days>   (a whole number of days from 1 to 3650)" >&2
  exit 2
fi

ADMIN_URL="${PG_ADMIN_URL:-postgres://postgres:postgres@127.0.0.1:5432/postgres}"
DB_NAME="${PG_DB_NAME:-yuntera_local}"
DB_URL="${ADMIN_URL%/*}/${DB_NAME}"

if ! [[ "$DB_NAME" = "yuntera_local" || "$DB_NAME" =~ ^yuntera_lane[0-9]+$ ]]; then
  echo "Refusing: $DB_NAME is not a local test database (yuntera_local or yuntera_lane<N>)." >&2
  exit 1
fi

# The host as psql would use it: `host`/`hostaddr` in the query, else the URL's host.
host="$(node -e '
  let url;
  try { url = new URL(process.argv[1]); } catch { process.exit(3); }
  if (!/^postgres(ql)?:$/.test(url.protocol)) process.exit(3);
  console.log(url.searchParams.get("hostaddr") || url.searchParams.get("host")
    || decodeURIComponent(url.hostname) || "");
' "$DB_URL")" || {
  echo "Refusing: PG_ADMIN_URL must be a postgres:// URL." >&2
  exit 1
}
case "$host" in
  127.0.0.1 | localhost) ;;
  *)
    echo "Refusing: ${host:-an unnamed host} is not 127.0.0.1 or localhost. This script is for a local database only." >&2
    exit 1
    ;;
esac

psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 -v days="$DAYS" <<'SQL'
begin;
-- No trigger fires for these updates (updated_at, audit, outbox, foreign keys).
set local session_replication_role = replica;
set local age.days = :'days';

create temporary table age_columns on commit drop as
select c.table_schema, c.table_name, c.column_name, c.data_type
from information_schema.columns c
join information_schema.tables t
  on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
where c.table_schema in ('public', 'private', 'auth', 'storage')
  and c.data_type in ('timestamp with time zone', 'timestamp without time zone', 'date')
  and c.is_generated = 'NEVER'
  -- Facts of the calendar, written as fixed days by the migrations.
  and (c.table_schema, c.table_name, c.column_name) not in (
    ('public', 'holidays', 'day'),
    ('public', 'fee_schedules', 'effective_from'));

do $$
declare
  v_days integer := current_setting('age.days')::integer;
  -- Far enough that the first step never lands on a value not yet moved.
  v_far integer := 200000;
  v_table record;
  v_step integer;
  v_set text;
  v_count bigint;
  v_tables integer := 0;
  v_rows bigint := 0;
begin
  for v_table in
    select table_schema, table_name from age_columns group by 1, 2 order by 1, 2
  loop
    foreach v_step in array array[-(v_days + v_far), v_far] loop
      select string_agg(format('%I = %I + %s', column_name, column_name,
               case when data_type = 'date' then v_step::text
                    else format('make_interval(days => %s)', v_step) end), ', ')
      into v_set
      from age_columns
      where table_schema = v_table.table_schema and table_name = v_table.table_name;
      execute format('update %I.%I set %s', v_table.table_schema, v_table.table_name, v_set);
      get diagnostics v_count = row_count;
    end loop;
    if v_count > 0 then
      v_tables := v_tables + 1;
      v_rows := v_rows + v_count;
    end if;
  end loop;
  raise notice 'Moved the dates of % rows in % tables back by % days.', v_rows, v_tables, v_days;
end
$$;
commit;
SQL
