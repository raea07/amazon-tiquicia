# Z: the close

Wave W8, lane 12, starts a stack with the website up (R17). Alone in its
wave. Merges `s2app/INT`. Branch `s2app/Z`, worktree
`/root/yuntera-work/s2app-Z`. You are the journey owner in W8 (only to
follow a screen change this book approves).

**Where the close stands (ruling R33).** The close comes right after the
integration and BEFORE the outside verification: V1A and V1B (W9) verify
your branch `s2app/Z` as the final tree (ratchet 0, appearance automatic,
dark on the web export, the English runs, the lists), F1 (W10) fixes what
they find on top of your branch, and a second round (V2A, V2B, F2) runs
only if round 1 found a critical or major finding. You do not run after
the fix rounds; they keep what you did (README section 8, STD-close). Read `README.md` sections 3 to
11 first.

## Goal

Finish the app so the outside verifiers see the final tree:

1. ratchet to 0: every leftover legacy line in `apps/shop-native/src`
   moved to Carreta, then `packages/brand/ratchet/shop-native.json` written
   with every count 0;
2. the phone's appearance: remove the forced light scheme and set
   `appearance: "automatic"` in `apps/shop-native/app.config.ts`, with
   `packages/expo-kit/src/appearance.test.ts` changed in the same commit
   (R13);
3. English permission prompts and `CFBundleLocalizations` as a shop-only
   option of the kit's config (R25, critic m2), reaching phones with 0.2.0;
4. the testID lists written with `check.mjs --write` and checked by hand;
5. the comparison rows `tools/e2e/compare/shop-native.json` and the
   comparison page;
6. the 10 longest strings of each language measured at 390 and 200 %;
7. your runs in Spanish and English (STD-close included) and the report
   with the closing STATUS paragraph, including what the app does not have
   (R2: the seller's shop page and the fiscal documents). F1 (and F2 when
   it runs) adds what the fix rounds changed; the supervisor puts the last
   fix round's paragraph into the record commit.

## Files

Owns in W8 (exactly the globs of `ownership.json` Z; nothing else under
`apps/shop-native/` or `tools/native-e2e/`: not `package.json`, `eas.json`,
the assets, the other apps' journeys, `serve.mjs`, `testids/check.mjs`,
`check.test.mjs`):
- `apps/shop-native/src/**`, `apps/shop-native/app.config.ts` and the new
  `apps/shop-native/locales/**`
- `packages/i18n/src/**`
- `packages/expo-kit/src/**` (as the kit's owner on the close's request:
  `config.ts`, `config.test.ts`, `appearance.test.ts`,
  `resolved-config.test.ts`, and any leftover)
- `packages/brand/ratchet/shop-native.json`
- the eight shop journeys (`tools/native-e2e/journeys/{shop,shop-cancel-reasons,shop-complaint,shop-followups,shop-parity,shop-stopped-order,order-followups,accounts-shop}.cjs`),
  `tools/native-e2e/lib/**`, `run.mjs`, `stories/**`, `measure/**`,
  `README.md`
- `tools/native-e2e/testids/*.json` (the lists: `shop.json` and
  `expo-kit.json` by hand; `seller.json`, `driver.json` and
  `warehouse.json` only restored after `--write`, step 5)
- `tools/e2e/compare/shop-native.json` (J2 created it in W6 with no rows,
  book check round 3 m10; you write its rows). Not `tools/e2e/compare.mjs`
  (R23: it changes only by the journey owner on the close's request; J2
  made the change ahead of you). You run it; if it needs a change, stop and
  report it to the supervisor.
- `tools/dev/stack.sh`

Creates: `apps/shop-native/locales/es.json`, `apps/shop-native/locales/en.json`.

Allowed single edits outside these files: none. Never: any `package.json`,
`pnpm-lock.yaml`, `supabase/**`, `packages/db/**`, other apps' ratchet
files, `STATUS.md`, `docs/**`.

## Steps

1. STD-start, `BASE`, `D0`.
2. **Ratchet first** (a leftover legacy line is unreadable in dark):
   `node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs apps/shop-native/src`;
   move each listed line to Carreta (README section 5 rule 15). Then
   `pnpm --filter @yuntera/brand exec tsx scripts/write-ratchet.ts shop-native`
   (it refuses to raise a count) and check
   `packages/brand/ratchet/shop-native.json` shows every count 0. Commit.
3. **Appearance**, one commit: remove `scheme="light"` from the
   `ThemeProvider` in `apps/shop-native/src/app/_layout.tsx`; add
   `appearance: "automatic",` to the options in `apps/shop-native/app.config.ts`
   (the kit's `appearance?: Appearance` option, `config.ts:80-89`: the light
   splash stays); change `appearance.test.ts:42-49` from "no app asks for
   automatic yet" to "only the shop asks for automatic": the shop's
   `app.config.ts` matches `appearance:\s*"automatic"`, the other three do
   not match `appearance\s*:`.
4. **Languages for iOS** (R25), one commit:
   - `packages/expo-kit/src/config.ts`: a new option
     `languages?: { en: string; es: string }` (paths of per-language
     Info.plist strings files, relative to the app). When given, the config
     gets `locales: { es: languages.es, en: languages.en }` (Expo's
     `locales` key) and `ios.infoPlist.CFBundleLocalizations: ["es", "en"]`
     beside `CFBundleDevelopmentRegion: "es"` (`config.ts:315`, which stays).
     When not given (seller, driver, warehouse), nothing changes.
   - `apps/shop-native/locales/es.json` and `en.json`: the iOS strings
     `NSLocationWhenInUseUsageDescription` (and the full-accuracy one,
     `NSLocationTemporaryUsageDescriptionDictionary` if the plugin writes
     it) in each language; Spanish equal to the texts of
     `apps/shop-native/app.config.ts:21-39`; English plain and American.
     Outside `assets/` (`config.test.ts:272-290` allows exactly 5 files
     there).
   - `apps/shop-native/app.config.ts`: `languages: { es: "./locales/es.json", en: "./locales/en.json" }`.
   - `config.test.ts` (the shop has the two localizations; the other three
     have none, `config.test.ts:58-62` style) and, if needed,
     `resolved-config.test.ts` (the resolved Info.plist of the shop lists
     both; the others unchanged).
5. **testIDs**: `node tools/native-e2e/testids/check.mjs --write`; then
   `git diff -- tools/native-e2e/testids`: restore `seller.json`,
   `driver.json`, `warehouse.json` with `git checkout -- <file>` if they
   changed (critic C1), and read every change of `shop.json` and
   `expo-kit.json`: additions and the moves of this job only; `buy-now` is
   the only id gone. Then `node tools/native-e2e/testids/check.mjs` passes.
6. **Comparison**: fill the rows of `tools/e2e/compare/shop-native.json` (J2's
   file, `"rows": []` until now), keeping
   `"app": "shop-native"` and writing rows `{ "shot", "template", "reference": "app-tienda.html", "width": 390, "scale": 2 }`
   for T1 (home), T2 (category, search), T3 (product), T4 (cart and the
   three checkout steps `native-shop-07-checkout.png`,
   `native-shop-07-checkout-payment.png`, `native-shop-07-checkout-review.png`, ruling R26),
   T5 (order), T11 (account), T13 (sign-in), naming the journeys' shots in
   `.lane/12/native-screenshots/`. There is ONE reference shot of the
   drawing: `compare.mjs` looks for `<page>-<width>.png`
   (`compare.mjs:78`), and only `app-tienda-390.png` exists, so every row
   pairs its journey shot with that same picture of the whole drawing. The
   page is for a person to look at; the script's only automatic check is
   the width (`compare.mjs:92-93`: exit code 1 when a shot's width, divided
   by the row's `scale` after J2's change, is not the row's `width`). Do
   not add reference shots (that is a docs change, not yours). Run it for
   Spanish and for English shots, and attach both pages' paths to the
   report with the width result.
7. **Long strings**: list the 10 longest strings of each language in
   `packages/i18n/src/shop/**` (`node -e` over the ten files) and check each
   on its screen at 390 px and at 200 % with the measurement script (no
   sideways scroll, no word broken); fix any that fails.
8. **Final runs** (checks below), then the report.

## Hazards

- **Dark on a phone** cannot be verified here (R13); the web export's
  `colorScheme` is the only proxy. Say so.
- **The other three apps**: the new config option and the appearance test
  leave them unchanged; their journeys pass.
- **`--write`** rewrites all five lists: restore the three other apps' lists (`seller.json`, `driver.json`, `warehouse.json`); they must end unchanged.
- **No `eas` command**, no tag (the supervisor tags), no update.

## Checks

```bash
cd /root/yuntera-work/s2app-Z
LANE=12
pnpm --filter @yuntera/shop-native test
pnpm --filter @yuntera/expo-kit test
pnpm --filter @yuntera/brand test
(cd apps/shop-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && pnpm exec expo config --type introspect --json) > /root/yuntera-work/s2app-Z-introspect.json   # CFBundleLocalizations, UIUserInterfaceStyle Automatic
```

Then STD-base, STD-i18n, STD-ids, STD-bundle-all, STD-kit-web with
`LANE=12` (report the `:118` branch), then:

```bash
tools/dev/stack.sh up 12
tools/dev/stack.sh native 12 shop warehouse
tools/dev/stack.sh native-e2e 12 shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
NATIVE_LOCALE=en tools/dev/stack.sh native-e2e 12 shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
tools/dev/stack.sh native 12 shop
eval "$(tools/dev/stack.sh env 12)"
node tools/native-e2e/measure/app.cjs          # light and dark now differ: both must pass
node tools/e2e/compare.mjs shop-native --shots .lane/12/native-screenshots
node tools/e2e/compare.mjs shop-native --shots .lane/12/native-screenshots-en
tools/dev/stack.sh down 12
node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs apps/shop-native/src   # one line only: files N, total 0
git diff --stat "$BASE" -- tools/e2e/compare.mjs   # must print nothing (R23)
git diff --stat "$S2_BASE" -- supabase packages/db apps/seller-native apps/driver-native apps/warehouse-native   # must print nothing
git diff --quiet "$D0" -- pnpm-lock.yaml '**/package.json' && echo "no dependency change after D0"
```

and STD-close (README section 8), which must pass as written: the
verifiers and the fix rounds rerun it on the tree after you.

The supervisor runs `pnpm db:local:reset && pnpm db:local:test` and
`DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/yuntera_local pnpm --filter @yuntera/db test`
(the store build's contract tests), and its own proof, once, on the branch
it merges into main: `s2app/F1`, or `s2app/F2` when the second round ran
(not on yours).

## Report

As README section 11, plus: the ratchet json; the introspect values; the
comparison pages; the long strings and their results; README section 9 in
full. What you hand over (to the supervisor, who passes it to V1A, V1B
and F1): the branch `s2app/Z` and its last commit; the STD-close results
one by one; the paths of the Spanish and English screenshot folders and
of the measurement JSONs (light and dark); anything you could not take to
0 or could not run, with the reason (the verifiers check it first); and
the closing STATUS paragraph below, which F1 completes. The closing STATUS paragraph: the shopper phone app is rebuilt in
Carreta with Spanish and English (version 0.2.0, not built or sent to the
stores yet; no over-the-air update); it follows the phone's language until
the shopper chooses in Cuenta; its appearance follows the phone; iOS lists
Spanish and English and asks for the location in either; verified on this
machine in the web export in both languages (journeys, measurements,
comparison); not verified on a phone (dark, fonts, VoiceOver, TalkBack,
safe areas, the phone's language list, the permission prompts); missing in
the app compared with the website: the seller's shop page and the fiscal
documents (R2); not verified either: that the hosted Supabase Auth
redirect allow list accepts the English reset link `<website>/en/auth/confirm`
(the owner's setting: Supabase dashboard, Authentication, URL
Configuration, Redirect URLs (?)).
