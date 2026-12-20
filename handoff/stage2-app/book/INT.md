# INT: integration of the merged tree

Wave W7, lane 18, starts a stack with the website up (R17). Alone in its
wave. Merges `s2app/J2` (which holds every earlier branch). Branch
`s2app/INT`, worktree `/root/yuntera-work/s2app-INT`. You are the journey
owner in W7. Read `README.md` sections 3 to 9 first.

## Goal

Prove the whole job works together, before the close (Z, W8), which the
outer verifiers then check (ruling R33):

1. every check of this book passes on the merged tree, in Spanish and
   English, for the four phone apps;
2. what the area packages could not list is listed: every testID reported
   as "not listed yet" by any earlier package (P4's and any later), by hand.
   You are the one owner of listing them (ruling R32); no earlier package
   lists another package's ids;
3. the kit gaps reported in W4 and W5 are fixed in the kit (no copy in the
   app);
4. English keys still missing are written, and the app-side journey
   failures J1 and J2 listed (journey, step, language, screenshot; README
   section 4) are fixed in the app or the kit, never by changing what a
   journey checks;
4a. every finding J1's measurement recorded (targets under 44 px, axe,
   sideways scroll; book check round 3 m9, ruling R32) is fixed in the
   app or the kit, and `node tools/native-e2e/measure/app.cjs` exits 0;
4b. the kit's language reaches every use: `locale-wiring.mjs` ends
   `without locale 0` (P5 wired it; you check nothing new slipped in). It
   also counts core's helpers that take a language (`myCaseStatusWord`,
   `myCaseDueText`, `myCaseNoAnswerText`, `checkComplaint`,
   `complaintFiledText`, `statusWordMap`) and core's Spanish-only constants
   (`COMPLAINT_PROMISE`, `REFUND_TIME`, `SERVICE_DAYS_NOTE`,
   `SERVICE_HOURS_TEXT`), book check round 3 M2. The
   tool also counts the kit's legacy DEFAULT WORDS, which take no locale:
   a legacy `<TextField optional>` («(opcional)», `packages/expo-kit/src/ui/fields.tsx:26-30`),
   a legacy `<Button loading=...>` without `loadingLabel=` («Un momento…»,
   `packages/expo-kit/src/carreta/adapters.ts:54-60`) and any use of
   `LEGACY_OPTIONAL_MARK` / `LEGACY_LOADING_WORDS` by name (book check
   round 2, N3); the fix is the Carreta part with the word from the area's
   file (`optionalMark={words.shell.form.optional}`,
   `loadingLabel={words.shell.busy.oneMoment}` or a busy word of the area);
5. every file the job rebuilt reaches ratchet 0, except what Z owns (the
   ratchet json itself);
6. nothing outside the job changed.

Fix only what breaks or is missing; no new design, no new feature.

## Files

Owns in W7 (fixes only):
(exactly the globs of `ownership.json` INT; nothing else under
`apps/shop-native/` or `tools/native-e2e/`: not `package.json`, `eas.json`,
the assets, the other apps' journeys, `serve.mjs`, `testids/check.mjs`,
`check.test.mjs`, `seller.json`, `driver.json`, `warehouse.json`)
- `apps/shop-native/src/**`, `apps/shop-native/app.config.ts`
- `packages/expo-kit/src/**`
- `packages/i18n/src/**`
- the eight shop journeys (`tools/native-e2e/journeys/{shop,shop-cancel-reasons,shop-complaint,shop-followups,shop-parity,shop-stopped-order,order-followups,accounts-shop}.cjs`)
- `tools/native-e2e/lib/**`, `run.mjs`, `stories/**`, `measure/**`,
  `README.md`
- `tools/native-e2e/testids/shop.json` and `expo-kit.json` (by hand; never
  `check.mjs --write`)
- `tools/e2e/compare.mjs`
- `tools/dev/stack.sh`

Creates: nothing required.

Allowed single edits outside these files: none. Never: any `package.json`,
`pnpm-lock.yaml`, `supabase/**`, `packages/db/**`,
`packages/brand/ratchet/*.json`, `tools/e2e/compare/*.json` (J2's
`shop-native.json` stays `{ "app": "shop-native", "rows": [] }`; Z writes
its rows), `STATUS.md`,
`docs/**`. Journey changes only to follow a screen change this book
approves; never a looser check (R16).

## Steps

1. STD-start, `BASE`, `D0`.
2. Run every check below once before changing anything; keep the logs.
3. For each failure: find the package whose brief owns the cause, fix it
   in the smallest way that follows that brief, and commit with a message
   naming the cause. A failure that needs a rule this book does not give:
   stop and report it.
4. Add the "not listed yet" ids to `shop.json` / `expo-kit.json` by hand,
   with their files.
5. Check the language rule on the merged tree against README section 6,
   point by point, by reading `packages/expo-kit/src/locale/**` and the
   journey step of J2.
6. Check for leftovers:
   - `rg -n '"es-CR"' apps/shop-native/src` prints only lines that call
     `set_locale` or compare a profile value;
   - `rg -n '[áéíóúñ¿¡]' apps/shop-native/src --glob '!**/*.test.ts'`
     prints no word shown on screen (all words in `packages/i18n`);
   - `rg -n 'buy-now|Comprar ahora' apps tools/native-e2e` prints nothing;
   - **kit default words** (N3): list every Spanish default a kit part or
     helper writes when the caller gives no word,
     `rg -n '= "([^"]*[áéíóúñ¿¡…][^"]*|\([a-z]+\)|[A-ZÁÉÍÓÚ¿¡][a-záéíóúñ]+ [^"]*)"' packages/expo-kit/src/carreta packages/expo-kit/src/ui packages/expo-kit/src/auth packages/expo-kit/src/account --glob '!*.test.*' --glob '!**/stories/**'`
     (at `838150b` it prints 7 lines: `ui/fields.tsx:26` «(opcional)»,
     `carreta/adapters.ts:60` «Un momento…», `ui/feedback.tsx:66`
     «Cargando…» and `:105` «No pudimos cargar esta información» (both
     given `locale` by K3), `auth/second-step.ts:83` `CODE_REQUIRED`,
     `auth/forms.tsx:190` `SignOutButton`'s «Cerrar sesión», and
     `account/rules.ts:78` `CURRENT_PASSWORD_WRONG` (the last three are
     K3's shared screens, which take `locale` since K3; the shop renders
     its own sign-out button, `(tabs)/cuenta.tsx:299`)),
     and for each one that is still Spanish-only, show with `rg` over
     `apps/shop-native/src` that no shop use reaches it without a word
     (name the uses in the report). `SectionHeader`'s «Ver todo»
     (`ui/layout.tsx:151`) is only a doc comment, no word on screen;
     `packages/expo-kit/src/offline/**` (Spanish defaults at
     `offline/queue.ts:175-176`, `offline/react.ts:11`) and `scanner/**`
     («Un momento…» at `scanner/barcode-scanner.tsx:92`) are not imported by
     the shop (`rg -n "offline|scanner" apps/shop-native/src` prints
     nothing at `838150b`): check that this is still true;
   - with `NATIVE_LOCALE=en`, the English journey run's screenshots of the
     account, report, complaint and order-action forms show «(optional)»,
     never «(opcional)»;
   - `node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs apps/shop-native/src`
     lists only files the job did not rebuild (name them in the report;
     Z takes them to 0).

## Checks

```bash
cd /root/yuntera-work/s2app-INT
LANE=18
pnpm --filter @yuntera/shop-native test
pnpm --filter @yuntera/expo-kit test
```

Then STD-base, STD-i18n, STD-ids, STD-locale (`uses N, without locale 0`),
STD-bundle-all, STD-kit-web with
`LANE=18` (all 19 journeys, four story runs; report the `:118` branch),
then:

```bash
tools/dev/stack.sh up 18
tools/dev/stack.sh native 18 shop warehouse
tools/dev/stack.sh native-e2e 18 shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
NATIVE_LOCALE=en tools/dev/stack.sh native-e2e 18 shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
tools/dev/stack.sh native 18 shop
eval "$(tools/dev/stack.sh env 18)"
node tools/native-e2e/measure/app.cjs
tools/dev/stack.sh down 18
git diff --stat "$S2_BASE" -- supabase packages/db packages/brand/ratchet   # must print nothing
git diff --stat "$S2_BASE" -- tools/e2e/compare ':!tools/e2e/compare/shop-native.json'   # must print nothing (other apps' rows)
node -e 'const j=require("./tools/e2e/compare/shop-native.json"); if (j.app !== "shop-native" || !Array.isArray(j.rows) || j.rows.length !== 0) process.exit(1)' && echo "shop-native.json as J2 created it: no rows"
git diff --quiet "$D0" -- pnpm-lock.yaml '**/package.json' && echo "no dependency change after D0"
```

(the measurement must exit 0), and STD-sizes against `S2_BASE` (only
R4's line, R26's two checkout passages written in P3's brief, and
language-dependent words may differ).

## Report

As README section 11, plus: each failure J1 and J2 listed for you and its
fix; every failure found and its fix (commit), the
ids added, the kit gaps fixed, the ratchet leftovers by file. STATUS
paragraph: the merged phone app passes every check in Spanish and English
on this machine; list what remains for the close.
