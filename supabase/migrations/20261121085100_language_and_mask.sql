-- A person's stored language, and the mask of a shopper's own delivery code
-- inside a longer number (the one database change of stage 2 of the
-- rebuild, the shopper website in English).
--
-- public.update_profile and private.mask_shopper_codes are faithful copies of
-- their newest definitions, except for the lines named here (node
-- tools/races/faithful-copies.cjs 20261121085100_language_and_mask.sql prints
-- the difference). Each is `create or replace` with the same arguments and
-- the same answer, so its owner, security definer, empty search path and
-- grants stay as they were. public.set_locale is new.
--
-- What this migration decides, and why:
--
--   1. SAVING A PROFILE KEEPS THE LANGUAGE.
--      public.update_profile (082600) had `p_locale text default 'es-CR'` and
--      set `locale = p_locale` every time, so a caller that did not send a
--      language set the person back to Spanish. Both profile forms send none:
--      the shop's (apps/web, «Guardar») and the shopper app's, including the
--      store build of 3f251c3 on testers' phones. A shopper who chose English
--      would have been returned to Spanish the next time they saved their
--      name (docs/research/english-translation-plan.md, 2.2). The default is
--      now null, and null keeps the stored language; a language that is sent
--      is still written, and one outside the two ('es-CR', 'en') is still
--      refused as invalid_profile by the table's check, as before. The
--      arguments, their order and the empty answer are unchanged, so every
--      caller of today, the store build among them, calls it as it did.
--      (PostgreSQL lets `create or replace` change an argument's default; it
--      refuses only removing one, which this does not do.)
--
--   2. A SIGNED-IN PERSON SETS THEIR LANGUAGE ON ITS OWN.
--      public.set_locale(p_locale) writes only the language of the caller's
--      own profile and answers {"locale": <what is stored>}. It accepts the
--      two values the table holds: 'es-CR' (Spanish, the default) and 'en'
--      (English). Anything else, null included, is invalid_locale, before
--      anything is written. A visitor is not_authenticated. It is granted to
--      authenticated only. The website calls it when a signed-in person
--      chooses the other language (the plan's 4.2, point 5); the language
--      itself is read, as before, from public.my_profile, whose `locale`
--      field is unchanged. Nothing else of the profile changes, so a
--      language choice never touches the name or the phone (update_profile
--      clears an omitted phone, which is why the choice is not sent through
--      it).
--
--   3. A SHOPPER'S CODE INSIDE A LONGER NUMBER IS MASKED, AND SO IS THE NUMBER.
--      private.mask_shopper_codes (084700) masked a shopper's own live code
--      in their own words when it stood alone or at the start or the end of
--      a longer run of digits, not in its middle: '12162845' with the code
--      1628 reached staff as written (the low finding of the outside attack
--      on the hosted preview, wave 9; decision 61). It now reads every run of
--      digits the way the staff guard (private.case_text_numbers) reads one:
--      digits joined by gaps of characters that are neither a letter nor a
--      digit (here up to eight, as the mask read the code's own gaps
--      before), and every four-digit window of the run's digits. When any
--      window is a live code, the WHOLE run is shown as '••••', not only the
--      window, because that leaks least: a masked window shows where the code
--      sits in the number and every digit around it, so anyone who knows the
--      number another way (the delivery phone, which support may read with
--      ops_order_contact, an amount on the order) reads the code exactly;
--      the whole run shows only that it held a live code, not where, not its
--      neighbours and not its length. Masking more costs staff little: the
--      customer can repeat the rest of the number, and staff have the
--      order's own records. So a phone that holds the shopper's code (at its
--      end, its start or its middle) is now masked as a whole, where it was
--      '8888-••••' before.
--      What did not change: only a customer's own words are masked, never a
--      text staff wrote (a staff text that is masked would be an oracle:
--      decision 61), so what staff may write and how it is checked
--      (case_text_numbers, case_text_allowed, guard_case_text) are not
--      touched; a text without a live code comes back exactly as written;
--      one with a code comes back in plain digits (case_text_plain) with
--      the code's runs masked; the callers (ops_case, ops_care_queues) are
--      unchanged.

-- ── 1. update_profile keeps the language it is not sent ───────────────────

-- The marketing box used to live on the profile form, which saved it without a
-- consent record. It now has its own, recorded, place: the profile no longer
-- changes it (the argument is kept so existing callers do not break).
-- A language that is not sent (null) keeps the stored one (085100).
create or replace function public.update_profile(
  p_full_name text,
  p_phone text default null,
  p_locale text default null,
  p_marketing_opt_in boolean default false
) returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    perform private.fail('not_authenticated');
  end if;
  update public.profiles
  set full_name = nullif(trim(p_full_name), ''),
      phone = nullif(trim(p_phone), ''),
      locale = coalesce(p_locale, locale)
  where id = (select auth.uid());
exception
  when check_violation then
    perform private.fail('invalid_profile');
end;
$$;

-- ── 2. set_locale ─────────────────────────────────────────────────────────

-- The caller's own language: 'es-CR' or 'en'. Answers what is stored.
create or replace function public.set_locale(p_locale text) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_locale text;
begin
  if (select auth.uid()) is null then
    perform private.fail('not_authenticated');
  end if;
  if p_locale is null or p_locale not in ('es-CR', 'en') then
    perform private.fail('invalid_locale');
  end if;
  update public.profiles
  set locale = p_locale
  where id = (select auth.uid())
  returning locale into v_locale;
  if v_locale is null then
    -- A signed-in account always has a profile (private.handle_new_user);
    -- one without is treated as no account.
    perform private.fail('not_authenticated');
  end if;
  return jsonb_build_object('locale', v_locale);
end;
$$;

revoke all on function public.set_locale(text) from public, anon;
grant execute on function public.set_locale(text) to authenticated;

-- ── 3. The mask reads every four-digit window of a run ─────────────────────

-- What staff read of a customer's own words (a complaint, a return's reason,
-- a report's details): the customer may type their own live delivery code,
-- and staff must never read it, so each such number is shown as '••••'. The
-- customer still reads their words as they wrote them (my_cases and the
-- order's page read the rows themselves). A text that holds no live code
-- comes back exactly as written; one that does comes back in plain digits
-- (case_text_plain) with every run of digits that holds the code masked as a
-- whole: a run is digits joined by up to eight characters that are neither a
-- letter nor a digit, and it holds the code when any four consecutive digits
-- of it are the code, wherever they stand ('1628', '1 6 2 8', '88881628',
-- '16288888', '12162845', a phone written with or without its dash)
-- (decision 61; 085100 for the middle of a run and the whole run).
create or replace function private.mask_shopper_codes(p_text text, p_order_id uuid, p_user_id uuid)
returns text
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_plain text;
  v text;
  v_codes text[];
  v_run text;
begin
  if p_text is null then
    return null;
  end if;
  v_plain := private.case_text_plain(p_text);
  v := v_plain;
  v_codes := private.case_live_codes(p_order_id, p_user_id);
  -- Each run: its digits alone, or split by up to eight characters that are
  -- neither a letter nor a digit (spaces, dots, dashes, slashes,
  -- underscores, brackets, line breaks: more than the guard reads, as
  -- masking too much costs staff nothing). Its digits are read in every
  -- four-digit window, as the guard reads them; a run that holds a live
  -- code anywhere is masked whole, so nothing shows where the code stood.
  -- Longest runs first: a shorter run's text can stand inside a longer one,
  -- which is then masked whole already.
  if cardinality(v_codes) > 0 then
    for v_run in
      select r.run
      from (select distinct m[1] as run
            from regexp_matches(v_plain, '([0-9]+(?:[^[:alnum:]]{1,8}[0-9]+)*)', 'g') m) r
      order by char_length(r.run) desc, r.run
    loop
      if exists (select 1 from unnest(v_codes) c
                 where strpos(regexp_replace(v_run, '[^0-9]+', '', 'g'), c) > 0) then
        v := replace(v, v_run, '••••');
      end if;
    end loop;
  end if;
  return case when v = v_plain then p_text else v end;
end;
$$;
