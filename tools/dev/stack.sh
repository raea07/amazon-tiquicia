#!/usr/bin/env bash
# Runs the whole local stack — database, API stand-in and the web apps — in a
# numbered "lane", so several checkouts (git worktrees, CI jobs, two people on
# one machine) can each have their own without colliding.
#
#   tools/dev/stack.sh up [lane]              database + API + build + start the apps,
#                                             plus the notification, payments and invoice workers against
#                                             the local fake providers, the fake payment gateway and the
#                                             fake of Hacienda
#   tools/dev/stack.sh notify [lane]          (re)start only the notification and payments workers and their fakes
#   tools/dev/stack.sh invoicing [lane]       (re)start only the invoice worker and the fake of Hacienda
#   tools/dev/stack.sh api [lane]             database + API only (enough for most tests)
#   tools/dev/stack.sh env [lane]             print the lane's settings as `export` lines
#   tools/dev/stack.sh e2e [lane] [journey…]  run browser journeys against the lane
#                                             (E2E_LOCALE=en: the shop in English;
#                                             screenshots in .lane/<n>/screenshots-en)
#   tools/dev/stack.sh down [lane]            stop what `up`/`api` started
#   tools/dev/stack.sh status [lane]
#   tools/dev/stack.sh native [lane] [app…]          web export of the native apps, served
#   tools/dev/stack.sh native-e2e [lane] [journey…]  run the native journeys against them
#
# Lane 0 (the default) is the usual setup: database yuntera_local, API on
# :54321, apps on :3000–:3003. Lane N (1–9) uses database yuntera_lane<N>, API
# on :544<N>0 and apps on :3<N>00–:3<N>03. Lanes 10–19 use database
# yuntera_lane<N>, API on :546<N-10>0 and apps on :4<N-10>00–:4<N-10>03.
# The functions (notifications and payments) listen on the API port + 1, the
# fake providers on the API port + 2, the fake payment gateway on the API port
# + 3, the fake of Hacienda on the API port + 4 and the invoicing functions on
# the API port + 5 (lane 0 :54322–:54326, lane 5 :54451–:54455, lane 12
# :54621–:54625); API ports are ten apart, so no lane reaches another's.
#
# The apps read the API address when they are BUILT, so each lane builds its own
# copy; `up` writes apps/*/.env.local for the lane before building.
#
# Error reports are off in a lane: the websites are built without a tracker
# address, so they load no tracker code and send nothing. With
# `ERROR_TRACKER=standin tools/dev/stack.sh up <lane>` the websites are built
# to report to a stand-in tracker on this machine instead (API port + 6,
# tools/e2e/lib/tracker-standin.cjs), which only records what arrives in
# .lane/<lane>/error-tracker.jsonl; the error-reports journey then checks it.
# The next `up` without it builds them off again.
#
# `native` builds the WEB EXPORT of the native apps (apps/*-native) for the
# lane, into .lane/<lane>/native/<app>, and serves each on the lane's first app
# port plus 10 to 13 (shop +10, seller +11, driver +12, warehouse +13: lane 0
# :3010–:3013, lane 5 :3510–:3513, lane 12 :4210–:4213).
# It starts the database and the API first if the lane's API is not answering
# (which resets that lane's database), and leaves them alone if it is.
# `native-e2e` runs tools/native-e2e/journeys against those exports. `down`
# stops them with everything else.
#
# Every port above lies inside the kernel's range of temporary ports for
# outgoing connections, so a server can find its port held for a moment
# ("listen EADDRINUSE"). When a server dies before it answers, the script
# starts it again, up to 4 more times 2 seconds apart, and says so in one line.
# If a command still fails, it stops every service it had started before it
# exits, so a failed `up` or `api` leaves nothing of the lane running, and a
# failed `native` leaves running only what was running before it.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMMAND="${1:-}"
LANE="${2:-0}"
[[ "$LANE" =~ ^1?[0-9]$ ]] || { echo "Lane must be a number from 0 to 19." >&2; exit 2; }

if [ "$LANE" = "0" ]; then
  DB_NAME="yuntera_local"; API_PORT=54321; APP_BASE=3000
elif [ "$LANE" -le 9 ]; then
  DB_NAME="yuntera_lane${LANE}"; API_PORT="544${LANE}0"; APP_BASE="3${LANE}00"
else
  DB_NAME="yuntera_lane${LANE}"; API_PORT="546${LANE#1}0"; APP_BASE="4${LANE#1}00"
fi
ADMIN_URL="${PG_ADMIN_URL:-postgres://postgres:postgres@127.0.0.1:5432/postgres}"
DB_URL="${ADMIN_URL%/*}/${DB_NAME}"
API_URL="http://127.0.0.1:${API_PORT}"
FUNCTIONS_PORT=$((API_PORT + 1)); FAKE_PORT=$((API_PORT + 2)); FAKE_PAY_PORT=$((API_PORT + 3))
HACIENDA_PORT=$((API_PORT + 4)); INVOICE_FUNCTIONS_PORT=$((API_PORT + 5))
TRACKER_PORT=$((API_PORT + 6))
API_KEY="sb_publishable_local_development_only"
# Lets the seller centre, the console and the journeys ask the shop to drop its cached
# catalogue (apps/web/src/app/api/catalogo/refrescar). A local value, not a secret.
REFRESH_KEY="local-refresh-key-lane-${LANE}"
GUARD_KEY="local-guard-key-lane-${LANE}"
STATE="$ROOT/.lane/$LANE"
APPS=(web seller ops field)
NATIVE_APPS=(shop seller driver warehouse)
NATIVE_BASE=$((APP_BASE + 10))

app_port() { # app name → port
  local index=0
  for app in "${APPS[@]}"; do
    [ "$app" = "$1" ] && { echo $((APP_BASE + index)); return; }
    index=$((index + 1))
  done
}

native_port() { # native app name → port
  local index=0
  for app in "${NATIVE_APPS[@]}"; do
    [ "$app" = "$1" ] && { echo $((NATIVE_BASE + index)); return; }
    index=$((index + 1))
  done
}

print_native_env() {
  for app in "${NATIVE_APPS[@]}"; do
    echo "export NATIVE_$(echo "$app" | tr '[:lower:]' '[:upper:]')_URL=http://127.0.0.1:$(native_port "$app")"
  done
}

print_env() {
  # An English run of the journeys (E2E_LOCALE=en) keeps its screenshots
  # apart, so they never replace the Spanish ones compare.mjs reads.
  local shots="$STATE/screenshots"
  [ "${E2E_LOCALE:-}" = "en" ] && shots="$STATE/screenshots-en"
  cat <<ENV
export PG_DB_NAME=$DB_NAME
export DATABASE_URL=$DB_URL
export DEV_API_PORT=$API_PORT
export API_URL=$API_URL
export API_KEY=$API_KEY
export SHOP_REFRESH_KEY=$REFRESH_KEY
export AUTH_GUARD_KEY=$GUARD_KEY
export E2E_SHOTS=$shots
export NATIVE_SHOTS=$STATE/native-screenshots
export NEXT_PUBLIC_SUPABASE_URL=$API_URL
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$API_KEY
export EXPO_PUBLIC_SUPABASE_URL=$API_URL
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$API_KEY
export WEB_URL=http://127.0.0.1:$(app_port web)
export DEV_SITE_URL=http://localhost:$(app_port web)
export SELLER_URL=http://127.0.0.1:$(app_port seller)
export OPS_URL=http://127.0.0.1:$(app_port ops)
export FIELD_URL=http://127.0.0.1:$(app_port field)
export DEV_FUNCTIONS_PORT=$FUNCTIONS_PORT
export DEV_FAKE_PROVIDERS_PORT=$FAKE_PORT
export FUNCTIONS_URL=http://127.0.0.1:$FUNCTIONS_PORT
export FAKE_PROVIDERS_URL=http://127.0.0.1:$FAKE_PORT
export DEV_FAKE_PAY_PORT=$FAKE_PAY_PORT
export FAKE_PAY_URL=http://127.0.0.1:$FAKE_PAY_PORT
export DEV_HACIENDA_PORT=$HACIENDA_PORT
export DEV_INVOICE_FUNCTIONS_PORT=$INVOICE_FUNCTIONS_PORT
export HACIENDA_FAKE_URL=http://127.0.0.1:$HACIENDA_PORT
export INVOICE_FUNCTIONS_URL=http://127.0.0.1:$INVOICE_FUNCTIONS_PORT
export ERROR_TRACKER_URL=http://127.0.0.1:$TRACKER_PORT
export ERROR_TRACKER_LOG=$STATE/error-tracker.jsonl
export ERROR_TRACKER_ON=$([ -e "$STATE/error-tracker.on" ] && echo 1 || echo 0)
ENV
}

# How each service was started, so wait_for can start it again.
declare -A START_DIR=() START_CMD=()

wait_for() { # url, seconds[, service name started with `start`]
  local name="${3:-}" tries=0 pid reason port
  port="${1#http://127.0.0.1:}"; port="${port%%/*}"
  for _ in $(seq 1 "$2"); do
    curl -sf -m 2 -o /dev/null "$1" && return 0
    # A server that died before answering (most often because a temporary
    # outgoing connection held its port: "listen EADDRINUSE") is started again.
    if [ -n "$name" ] && [ -e "$STATE/$name.pid" ]; then
      pid="$(cat "$STATE/$name.pid")"
      if ! kill -0 "$pid" 2>/dev/null || grep -q EADDRINUSE "$STATE/$name.log" 2>/dev/null; then
        if [ "$tries" -lt 4 ]; then
          tries=$((tries + 1))
          reason="it stopped"
          grep -q EADDRINUSE "$STATE/$name.log" 2>/dev/null && reason="port $port was in use"
          echo "lane $LANE: $name did not start ($reason); starting it again ($tries of 4)" >&2
          kill -- "-$pid" 2>/dev/null || true
          sleep 2
          eval "start $(printf '%q %q' "$name" "${START_DIR[$name]}") ${START_CMD[$name]}"
          continue
        fi
      fi
    fi
    sleep 1
  done
  if [ -n "$name" ] && grep -q EADDRINUSE "$STATE/$name.log" 2>/dev/null; then
    echo "lane $LANE: $name could not listen on port $port (still in use after 4 tries)" >&2
  else
    echo "lane $LANE: timed out waiting for $1" >&2
  fi
  return 1
}

stop_all() {
  [ -d "$STATE" ] || return 0
  for pidfile in "$STATE"/*.pid; do
    [ -e "$pidfile" ] || continue
    pid="$(cat "$pidfile")"
    # Each service runs in its own process group, so its children stop with it.
    kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true
    rm -f "$pidfile"
  done
}

# Services this run started; if the run fails, the trap below stops them.
STARTED=()
stop_started() {
  local status=$?
  [ "$status" -ne 0 ] && [ ${#STARTED[@]} -gt 0 ] || return 0
  for name in "${STARTED[@]}"; do
    [ -e "$STATE/$name.pid" ] || continue
    kill -- "-$(cat "$STATE/$name.pid")" 2>/dev/null || kill "$(cat "$STATE/$name.pid")" 2>/dev/null || true
    rm -f "$STATE/$name.pid"
  done
  echo "lane $LANE: failed; stopped what this run had started" >&2
}
trap stop_started EXIT

start() { # name, working dir, command…
  local name="$1" dir="$2"; shift 2
  mkdir -p "$STATE"
  START_DIR[$name]="$dir"; START_CMD[$name]="$(printf '%q ' "$@")"
  STARTED+=("$name")
  # Detached from this script's terminal and pipes, so the script can return
  # while the service keeps running; `setsid` gives it its own process group.
  ( cd "$dir" && exec setsid nohup "$@" ) > "$STATE/$name.log" 2>&1 < /dev/null &
  echo $! > "$STATE/$name.pid"
}

start_api() {
  eval "$(print_env)"
  bash "$ROOT/supabase/scripts/local-db.sh" up
  bash "$ROOT/supabase/scripts/local-db.sh" reset > "$STATE/db.log" 2>&1 || {
    cat "$STATE/db.log" >&2; exit 1; }
  start api "$ROOT/tools/dev-api" pnpm exec tsx src/server.ts
  wait_for "$API_URL/auth/v1/.well-known/jwks.json" 40 api
  echo "lane $LANE: database $DB_NAME, API $API_URL"
}

# The notification and payments workers (served as the Edge Functions would
# be), the fake providers they send to and the fake payment gateway. Nothing
# here can reach a real provider.
start_notify() {
  eval "$(print_env)"
  for name in fake fakepay functions; do
    [ -e "$STATE/$name.pid" ] && { kill -- "-$(cat "$STATE/$name.pid")" 2>/dev/null || true; rm -f "$STATE/$name.pid"; }
  done
  start fake "$ROOT/tools/dev-notify" pnpm exec tsx src/fake-providers.ts
  start fakepay "$ROOT/tools/dev-notify" pnpm exec tsx src/fake-pay.ts
  start functions "$ROOT/tools/dev-notify" pnpm exec tsx src/functions-host.ts
  wait_for "$FAKE_PROVIDERS_URL/_fake/messages" 40 fake
  wait_for "$FAKE_PAY_URL/_fake/health" 40 fakepay
  wait_for "$FUNCTIONS_URL/health" 40 functions
  echo "lane $LANE: functions $FUNCTIONS_URL, fake providers $FAKE_PROVIDERS_URL, fake gateway $FAKE_PAY_URL"
}

# The electronic-invoice worker (served as the Edge Functions would be, with a
# throwaway signing key) and the fake of Hacienda it sends to. Nothing here can
# reach Hacienda.
start_invoicing() {
  eval "$(print_env)"
  for name in hacienda invoicing; do
    [ -e "$STATE/$name.pid" ] && { kill -- "-$(cat "$STATE/$name.pid")" 2>/dev/null || true; rm -f "$STATE/$name.pid"; }
  done
  start hacienda "$ROOT/tools/dev-hacienda" pnpm exec tsx src/fake-hacienda.ts
  start invoicing "$ROOT/tools/dev-hacienda" pnpm exec tsx src/functions-host.ts
  wait_for "$HACIENDA_FAKE_URL/_fake/documents" 40 hacienda
  wait_for "$INVOICE_FUNCTIONS_URL/health" 40 invoicing
  echo "lane $LANE: invoicing $INVOICE_FUNCTIONS_URL, fake Hacienda $HACIENDA_FAKE_URL"
}

case "$COMMAND" in
  env)
    print_env
    print_native_env
    ;;

  api)
    mkdir -p "$STATE"; stop_all
    start_api
    ;;

  up)
    mkdir -p "$STATE"; stop_all
    # Error reports: off, unless this run asks for the stand-in tracker.
    if [ "${ERROR_TRACKER:-}" = "standin" ]; then
      touch "$STATE/error-tracker.on"; : > "$STATE/error-tracker.jsonl"
    else
      rm -f "$STATE/error-tracker.on"
    fi
    start_api
    for app in "${APPS[@]}"; do
      [ -d "$ROOT/apps/$app" ] || continue
      {
        echo "# Written by tools/dev/stack.sh for lane $LANE. Local values only; nothing here is secret."
        echo "NEXT_PUBLIC_SUPABASE_URL=$API_URL"
        echo "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$API_KEY"
        echo "NEXT_PUBLIC_SITE_URL=http://localhost:$(app_port "$app")"
        echo "NEXT_PUBLIC_SHOP_URL=http://localhost:$(app_port web)"
        echo "SHOP_REFRESH_KEY=$REFRESH_KEY"
        # Signs the sign-in limit's hashes and the console's activity cookie. A local value.
        echo "AUTH_GUARD_KEY=$GUARD_KEY"
        # Which commit the build is from, and where the console asks the seller centre and
        # the field app for theirs (the console's Versiones panel; packages/next-kit/src/version.ts).
        echo "YUNTERA_BUILD_COMMIT=$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || true)"
        echo "YUNTERA_SELLER_URL=http://127.0.0.1:$(app_port seller)"
        echo "YUNTERA_FIELD_URL=http://127.0.0.1:$(app_port field)"
        # Nothing stands in front of the apps here, so the journeys may say who the
        # visitor is in X-Forwarded-For; a deployment trusts only its own proxy.
        echo "AUTH_CLIENT_IP_HEADER=x-forwarded-for"
        # A production build on this machine: the readable keys above are accepted
        # only because this says it is a local run (guard.ts, isLocalRun).
        echo "YUNTERA_LOCAL_RUN=1"
        # Only with ERROR_TRACKER=standin: report errors to the stand-in on this
        # machine, one project number per website (web 1, seller 2, ops 3, field 4).
        if [ -e "$STATE/error-tracker.on" ]; then
          echo "NEXT_PUBLIC_SENTRY_DSN=http://lane${LANE}@127.0.0.1:${TRACKER_PORT}/$(( $(app_port "$app") - APP_BASE + 1 ))"
        fi
      } > "$ROOT/apps/$app/.env.local"
    done
    echo "lane $LANE: building the apps (log: $STATE/build.log)"
    # Always a fresh build: a build restored from the cache carries pages
    # prerendered against an older database, older than the shop's cache
    # lifetime, and a journey would then meet offers that no longer exist.
    ( cd "$ROOT" && pnpm exec turbo run build --force > "$STATE/build.log" 2>&1 ) || {
      tail -40 "$STATE/build.log" >&2; exit 1; }
    if [ -e "$STATE/error-tracker.on" ]; then
      start tracker "$ROOT/tools/e2e" env ERROR_TRACKER_PORT="$TRACKER_PORT" \
        ERROR_TRACKER_LOG="$STATE/error-tracker.jsonl" node lib/tracker-standin.cjs
      wait_for "http://127.0.0.1:$TRACKER_PORT/ready" 20 tracker
      : > "$STATE/error-tracker.jsonl"
      echo "lane $LANE: error reports go to the stand-in tracker on http://127.0.0.1:$TRACKER_PORT"
    fi
    for app in "${APPS[@]}"; do
      [ -d "$ROOT/apps/$app" ] || continue
      start "$app" "$ROOT/apps/$app" pnpm exec next start --port "$(app_port "$app")"
    done
    for app in "${APPS[@]}"; do
      [ -d "$ROOT/apps/$app" ] || continue
      wait_for "http://127.0.0.1:$(app_port "$app")/ingresar" 60 "$app"
      echo "lane $LANE: $app on http://127.0.0.1:$(app_port "$app")"
    done
    start_notify
    start_invoicing
    ;;

  notify)
    mkdir -p "$STATE"
    start_notify
    ;;

  invoicing)
    mkdir -p "$STATE"
    start_invoicing
    ;;

  e2e)
    shift; [ $# -gt 0 ] && shift
    eval "$(print_env)"
    ( cd "$ROOT" && pnpm --filter @yuntera/e2e journeys "$@" )
    ;;

  native)
    shift; [ $# -gt 0 ] && shift
    chosen=("$@"); [ ${#chosen[@]} -gt 0 ] || chosen=("${NATIVE_APPS[@]}")
    mkdir -p "$STATE/native"
    eval "$(print_env)"
    curl -sf -o /dev/null "$API_URL/health" || start_api
    for app in "${chosen[@]}"; do
      [ -n "$(native_port "$app")" ] && [ -d "$ROOT/apps/$app-native" ] || {
        echo "No native app called \"$app\" (choose from: ${NATIVE_APPS[*]})." >&2; exit 2; }
      if [ -e "$STATE/native-$app.pid" ]; then
        kill -- "-$(cat "$STATE/native-$app.pid")" 2>/dev/null || true
        rm -f "$STATE/native-$app.pid"
      fi
      echo "lane $LANE: exporting $app-native for the web (log: $STATE/native-$app-export.log)"
      # EXPO_PUBLIC_SHOP_URL is left empty: product pictures then come from
      # the same origin, where the server below reads them from apps/web/public.
      ( cd "$ROOT/apps/$app-native" && CI=1 EXPO_PUBLIC_SUPABASE_URL="$API_URL" \
          EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$API_KEY" EXPO_PUBLIC_SHOP_URL="" \
          pnpm exec expo export --platform web --clear --output-dir "$STATE/native/$app" \
          > "$STATE/native-$app-export.log" 2>&1 ) || { tail -40 "$STATE/native-$app-export.log" >&2; exit 1; }
      # No cipher of our own may reach a bundle (decisions.md §18).
      node "$ROOT/packages/expo-kit/scripts/scan-bundles.mjs" "$STATE/native/$app"
      start "native-$app" "$ROOT" node tools/native-e2e/serve.mjs "$STATE/native/$app" "$(native_port "$app")"
      wait_for "http://127.0.0.1:$(native_port "$app")/" 20 "native-$app"
      echo "lane $LANE: $app-native (web export) on http://127.0.0.1:$(native_port "$app")"
    done
    ;;

  native-e2e)
    shift; [ $# -gt 0 ] && shift
    eval "$(print_env)"
    eval "$(print_native_env)"
    ( cd "$ROOT" && pnpm --filter @yuntera/native-e2e journeys "$@" )
    ;;

  down)
    stop_all
    echo "lane $LANE: stopped"
    ;;

  status)
    print_env | sed 's/^export /  /'
    for pidfile in "$STATE"/*.pid; do
      [ -e "$pidfile" ] || continue
      name="$(basename "$pidfile" .pid)"
      if kill -0 "$(cat "$pidfile")" 2>/dev/null; then echo "  $name: running"; else echo "  $name: stopped"; fi
    done
    ;;

  *)
    sed -n '2,/^set -e/{/^set -e/!p}' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
    exit 2
    ;;
esac
