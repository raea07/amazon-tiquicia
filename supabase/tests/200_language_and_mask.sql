-- A person's stored language and the mask of a shopper's own code inside a
-- longer number (20261121085100_language_and_mask.sql).
--
--   right caller: a signed-in shopper sets their own language with
--                 set_locale ('es-CR' or 'en'), reads it in my_profile, and
--                 keeps it when they save their name and phone with
--                 update_profile without a language (as the shop's form and
--                 the store build of 3f251c3 call it); a language that is
--                 sent to update_profile is still written;
--   wrong caller: a visitor may call neither function (not granted); any
--                 other value, null and 'es' among them, is invalid_locale
--                 (set_locale) or invalid_profile (update_profile); nobody
--                 changes another person's language;
--   left behind:  set_locale changes only the caller's own `locale` (and
--                 updated_at); a refused call changes nothing;
--   the mask:     a shopper's own live code is masked wherever it stands in
--                 a run of digits (alone, at its start, its end or its
--                 middle, through separators, other scripts' digits and
--                 invisible characters), the whole run as '••••'; a text that
--                 holds no live code comes back exactly as written; staff
--                 still read through ops_case and ops_care_queues, and what
--                 staff may write is checked as before.
--
-- Everything is this suite's own and rolls back.

begin;
\ir _helpers.sql
\ir _money_helpers.sql

select pg_temp.shopper('cliente200@yuntera.example', 'Dora Cliente Idioma');
select pg_temp.shopper('otro200@yuntera.example', 'Elías Otro Cliente');
select pg_temp.shopper('soporte200@yuntera.example', 'Sonia Soporte');
insert into public.staff_members (user_id, role)
select u.id, 'support' from auth.users u where u.email = 'soporte200@yuntera.example';
update public.profiles p set phone = '+50688887777'
from auth.users u where u.id = p.id and u.email = 'cliente200@yuntera.example';

-- ── The grants ────────────────────────────────────────────────────────────

do $$
begin
  assert has_function_privilege('authenticated', 'public.set_locale(text)', 'execute'),
    'a signed-in person may set their language';
  assert not has_function_privilege('anon', 'public.set_locale(text)', 'execute'),
    'a visitor may not';
  assert not exists (select 1 from information_schema.routine_privileges
                     where routine_schema = 'public' and routine_name = 'set_locale'
                       and grantee not in ('authenticated', 'postgres', 'service_role')),
    'set_locale is granted to authenticated only (and to the owner and service_role, as every function)';
  assert has_function_privilege('authenticated', 'public.update_profile(text, text, text, boolean)', 'execute')
     and not has_function_privilege('anon', 'public.update_profile(text, text, text, boolean)', 'execute'),
    'update_profile keeps its grant';
  assert has_function_privilege('authenticated', 'public.my_profile()', 'execute')
     and not has_function_privilege('anon', 'public.my_profile()', 'execute'),
    'my_profile is for a signed-in person only';
  assert (select p.prosecdef and p.proconfig @> array['search_path=""']
          from pg_proc p where p.oid = 'public.set_locale(text)'::regprocedure),
    'set_locale is security definer with an empty search path';
  assert (select pg_get_function_arguments(p.oid) from pg_proc p
          where p.oid = 'public.update_profile(text, text, text, boolean)'::regprocedure)
         = 'p_full_name text, p_phone text DEFAULT NULL::text, p_locale text DEFAULT NULL::text, p_marketing_opt_in boolean DEFAULT false',
    'update_profile: same arguments, a language that is not sent is null';
end $$;

-- A visitor is refused by the grants.
select pg_temp.login_anon();
select pg_temp.refused('select public.set_locale(''en'')', 'forbidden');
select pg_temp.refused('select public.update_profile(''Nadie'')', 'forbidden');
reset role;

-- ── Setting and keeping the language, as the Data API calls ──────────────

-- Signed in for real (role authenticated, grants and row-level security apply).
select pg_temp.login('cliente200@yuntera.example');
do $$
declare
  v jsonb;
begin
  assert (public.my_profile() ->> 'locale') = 'es-CR', 'Spanish is the default';
  v := public.set_locale('en');
  assert v = '{"locale": "en"}'::jsonb, format('set_locale answers what is stored: %s', v);
  assert (public.my_profile() ->> 'locale') = 'en', 'my_profile reads it';
  -- The shop's form and the store build of 3f251c3: name and phone, no language.
  perform public.update_profile(p_full_name => 'Dora Cliente Inglés', p_phone => '+50688887777');
  v := public.my_profile();
  assert v ->> 'locale' = 'en', format('saving the profile keeps English: %s', v ->> 'locale');
  assert v ->> 'full_name' = 'Dora Cliente Inglés' and v ->> 'phone' = '+50688887777', 'the profile is saved';
  -- An explicit null is "not sent" too.
  perform public.update_profile('Dora Cliente Inglés', '+50688887777', null);
  assert (public.my_profile() ->> 'locale') = 'en', 'a null language keeps English';
  -- A language that is sent is still written.
  perform public.update_profile('Dora Cliente Inglés', '+50688887777', 'es-CR');
  assert (public.my_profile() ->> 'locale') = 'es-CR', 'a language sent to update_profile is written';
  v := public.set_locale('en');
  assert v ->> 'locale' = 'en', 'and set again';
  -- Setting the same language twice is harmless.
  assert public.set_locale('en') ->> 'locale' = 'en', 'the same language again';
end $$;

-- Refused values change nothing.
select pg_temp.refused('select public.set_locale(''es'')', 'invalid_locale');
select pg_temp.refused('select public.set_locale(''EN'')', 'invalid_locale');
select pg_temp.refused('select public.set_locale(''fr'')', 'invalid_locale');
select pg_temp.refused('select public.set_locale('''')', 'invalid_locale');
select pg_temp.refused('select public.set_locale(null)', 'invalid_locale');
select pg_temp.refused('select public.update_profile(''Dora Cliente Inglés'', ''+50688887777'', ''fr'')',
  'invalid_profile');
do $$
begin
  assert (public.my_profile() ->> 'locale') = 'en', 'every refusal left English in place';
  assert (public.my_profile() ->> 'full_name') = 'Dora Cliente Inglés', 'and the name';
end $$;
reset role;

-- ── What set_locale leaves behind ─────────────────────────────────────────

do $$
declare
  v_mine public.profiles;
  v_after public.profiles;
  v_other_before public.profiles;
  v_other_after public.profiles;
begin
  select p.* into v_mine from public.profiles p join auth.users u on u.id = p.id
  where u.email = 'cliente200@yuntera.example';
  select p.* into v_other_before from public.profiles p join auth.users u on u.id = p.id
  where u.email = 'otro200@yuntera.example';
  perform pg_temp.act('cliente200@yuntera.example');
  perform public.set_locale('es-CR');
  perform pg_temp.logout();
  select p.* into v_after from public.profiles p where p.id = v_mine.id;
  select p.* into v_other_after from public.profiles p where p.id = v_other_before.id;
  assert v_after.locale = 'es-CR', 'the caller''s language changed';
  assert v_after.full_name is not distinct from v_mine.full_name
     and v_after.phone is not distinct from v_mine.phone
     and v_after.phone_verified_at is not distinct from v_mine.phone_verified_at
     and v_after.marketing_opt_in = v_mine.marketing_opt_in
     and v_after.created_at = v_mine.created_at,
    'nothing else of the profile changed';
  assert v_other_after = v_other_before, 'another person''s profile is untouched';
  -- The other person sets their own; the first keeps theirs.
  perform pg_temp.act('otro200@yuntera.example');
  perform public.set_locale('en');
  perform pg_temp.logout();
  assert (select locale from public.profiles where id = v_other_before.id) = 'en', 'each sets their own';
  assert (select locale from public.profiles where id = v_mine.id) = 'es-CR', 'and nobody else''s';
end $$;

-- ── The mask: a shopper's own live code wherever it stands ────────────────

-- A delivered order (its code spent) and a live one, and another customer's
-- live order, with known codes.
select pg_temp.remember('order_d', pg_temp.place('cliente200@yuntera.example',
  pg_temp.items('libreta-tapa-dura-a5:1'), 'card', 'idioma-200-d')::text);
select pg_temp.pay(current_setting('t.order_d')::uuid);
select pg_temp.deliver(current_setting('t.order_d')::uuid);
select pg_temp.remember('order_l', pg_temp.place('cliente200@yuntera.example',
  pg_temp.items('libreta-tapa-dura-a5:1'), 'card', 'idioma-200-l')::text);
select pg_temp.pay(current_setting('t.order_l')::uuid);
select pg_temp.remember('order_o', pg_temp.place('otro200@yuntera.example',
  pg_temp.items('libreta-tapa-dura-a5:1'), 'card', 'idioma-200-o')::text);
select pg_temp.pay(current_setting('t.order_o')::uuid);
update private.delivery_codes set code = '5173' where order_id = current_setting('t.order_d')::uuid;
update private.delivery_codes set code = '1628' where order_id = current_setting('t.order_l')::uuid;
update private.delivery_codes set code = '7395' where order_id = current_setting('t.order_o')::uuid;
select pg_temp.remember('user_c', (select id::text from auth.users where email = 'cliente200@yuntera.example'));

do $$
declare
  v_user uuid := current_setting('t.user_c')::uuid;
  v_in text;
  v_out text;
  v_got text;
  v_shapes int := 0;
begin
  for v_in, v_out in values
    -- alone, and at the ends of a longer run (as before)
    ('Mi código es 1628.', 'Mi código es ••••.'),
    ('Tel. 8888-1628, gracias.', 'Tel. ••••, gracias.'),
    ('Número 16284455.', 'Número ••••.'),
    ('Número 44551628.', 'Número ••••.'),
    -- in the middle of an unbroken run (the outside attack's finding)
    ('Llame al 12162845.', 'Llame al ••••.'),
    ('Mi cédula es 116280099.', 'Mi cédula es ••••.'),
    -- in the middle, across separators the run joins
    ('Mi nuevo teléfono es 8816-2899.', 'Mi nuevo teléfono es ••••.'),
    ('Llame al 88 16 28 99.', 'Llame al ••••.'),
    ('Pagué ₡116 280 en total.', 'Pagué ₡•••• en total.'),
    ('Código: 9 - 1 - 6 - 2 - 8 - 9.', 'Código: ••••.'),
    ('Código: 1/6/2/8.', 'Código: ••••.'),
    (E'Código:\n1\n6\n2\n8\nfin', E'Código:\n••••\nfin'),
    ('Código 1   6   2   8 listo', 'Código •••• listo'),
    -- other scripts' digits and invisible characters (shown in plain digits)
    ('Código ١٦٢٨.', 'Código ••••.'),
    ('Código ३१६२८३.', 'Código ••••.'),
    ('Código １６２８.', 'Código ••••.'),
    (E'Código 16​28.', 'Código ••••.'),
    -- repeated, and twice in one text, each run masked whole
    ('16281628', '••••'),
    ('1628 y luego 9916283.', '•••• y luego ••••.'),
    -- only the runs that hold it; another customer's code stays
    ('Mi código es 1628 y el de mi vecino 7395.', 'Mi código es •••• y el de mi vecino 7395.'),
    ('Código 1628, teléfono 8888-1234.', 'Código ••••, teléfono 8888-1234.')
  loop
    v_got := private.mask_shopper_codes(v_in, null, v_user);
    assert v_got = v_out, format('%L reaches staff as %L, not %L', v_in, v_got, v_out);
    assert v_got !~ '1.{0,9}6.{0,9}2.{0,9}8', format('no form of the code in %L', v_got);
    v_shapes := v_shapes + 1;
  end loop;
  assert v_shapes >= 12, 'at least twelve shapes';

  -- Texts that hold no live code come back exactly as written, also with
  -- invisible characters and other scripts' digits in them.
  foreach v_in in array array[
    'Pedido YT-1234, tel. 8888-1234, el 27/11/2026 a las 10:30.',
    'Usé el código 5173 y ya me lo entregaron.',
    'El código de mi vecino es 7395.',
    'Una letra en medio: 16a28.',
    'Muy separado: 16          28.',
    'Llegó tarde y nadie me avisó.',
    E'Otro número: ١٢٣٤ y 9​999.',
    '',
    '1 6 2 9'] loop
    assert private.mask_shopper_codes(v_in, null, v_user) = v_in,
      format('%L comes back as written, not %L', v_in, private.mask_shopper_codes(v_in, null, v_user));
  end loop;
  assert private.mask_shopper_codes(null, null, v_user) is null, 'null stays null';
  -- A delivered order's spent code is masked only on its own case.
  assert private.mask_shopper_codes('Usé 5173.', current_setting('t.order_d')::uuid, v_user) = 'Usé ••••.',
    'the case''s own order code is masked even when spent';
  assert private.mask_shopper_codes('Llame al 12162845.', null,
           (select id from auth.users where email = 'soporte200@yuntera.example')) = 'Llame al 12162845.',
    'a person without live codes: nothing to mask';
end $$;

-- ── Where staff read it, and what staff may write ─────────────────────────

do $$
declare
  v_complaint uuid;
  v_case uuid;
  v text;
  v_note bigint;
begin
  perform pg_temp.act('cliente200@yuntera.example');
  v_complaint := public.file_complaint('delivery', 'El repartidor no llamó. Mi número es 12162845.',
    (select order_number from public.orders where id = current_setting('t.order_d')::uuid));
  perform pg_temp.logout();
  v_case := (select id from private.cases where complaint_id = v_complaint);

  perform pg_temp.act('soporte200@yuntera.example');
  v := public.ops_case(v_case) #>> '{request,text}';
  assert v = 'El repartidor no llamó. Mi número es ••••.', format('ops_case: %s', v);
  assert public.ops_case(v_case)::text !~ '1628', 'no form of the code anywhere in the case';
  assert (select e ->> 'description' from jsonb_array_elements(public.ops_care_queues() -> 'complaints') e
          where e ->> 'id' = v_complaint::text) = 'El repartidor no llamó. Mi número es ••••.',
    'Atención masks it too';

  -- What staff may write is unchanged (085100 does not touch the guard): a
  -- phone that ends in the live code, and an unbroken longer number that
  -- holds it, are read whole by the guard, kept, and shown as written (never
  -- masked: decision 61); the code itself is refused (null, one refusal on
  -- the trail).
  v_note := public.ops_add_case_note(v_case, 'Llamó desde el 8888-1628, sin respuesta.');
  assert v_note is not null, 'a note with a phone is kept';
  assert (select e ->> 'body' from jsonb_array_elements(public.ops_case(v_case) -> 'entries') e
          where (e ->> 'id')::bigint = v_note) = 'Llamó desde el 8888-1628, sin respuesta.',
    'and staff read it as written, never masked';
  v_note := public.ops_add_case_note(v_case, 'Número de referencia 12162845.');
  assert v_note is not null, 'a note with a longer number is kept, as before';
  assert (select e ->> 'body' from jsonb_array_elements(public.ops_case(v_case) -> 'entries') e
          where (e ->> 'id')::bigint = v_note) = 'Número de referencia 12162845.',
    'and shown as written';
  assert public.ops_add_case_note(v_case, 'Probar el 1628.') is null, 'the code itself is refused';
  perform pg_temp.logout();
  assert (select count(*) from private.audit_log a
          where a.actor_id = (select id from auth.users where email = 'soporte200@yuntera.example')
            and a.action = 'REFUSED_CODE') = 1, 'one refusal on the trail';

  -- The customer's row keeps their words.
  assert (select description from public.complaints where id = v_complaint)
         = 'El repartidor no llamó. Mi número es 12162845.', 'the complaint keeps the customer''s words';
end $$;

select 'ok' as language_and_mask;
rollback;
