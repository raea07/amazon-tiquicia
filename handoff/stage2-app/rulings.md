# Supervisor's rulings for stage 2 part 2 (the shopper phone app)

Written 17 December 2026 after the survey (`scout/app.md`, `kit.md`,
`english.md`, `tests.md`), the plan (`scout/plan.md`) and its review
(`scout/critic.md`). Where a ruling and the plan differ, the ruling wins.
Where the critic's fix and the plan differ, the critic's fix wins unless a
ruling says otherwise. Every finding of the critic is accepted.

## Scope

R1. **Base.** The job starts from the main line after the running job on the
website's English journeys is merged. The supervisor gives the commit.

R2. **No new shopper features.** The seller's shop page and the fiscal
documents are NOT built in the app in this job; the closing paragraph for
STATUS.md lists them as missing in the app. What the design requires on
screens the app already has IS in scope: the delivery strip and the achiote
date, the route line and the code block on the order page, a visible search
label, checkout as stack steps (T4), cancelling as a dialog (T14), the rating
words of decision 83, the order-not-found words equal to the website's
(decision 78). Behaviour (data, rules, database calls) stays as it is.

R3. **Who decides a screen.** The drawing `docs/brand/system/app-tienda.html`
and the phone column of SISTEMA section 8 decide. Where they are silent, the
rule of SISTEMA 8.1; where that is silent too, what the rebuilt website does.

R4. **Product page (T3).** One button, «Agregar al carrito». «Comprar ahora»
goes; its testID `buy-now` is dropped in the same commit that changes
`tools/native-e2e/testids/shop.json` and the helper (SISTEMA 20.5 rule 2).
The tab bar stays on the product page, also when a link opens it. The check
at `tools/native-e2e/journeys/shop.cjs:126` then changes from 0 tabs to the
tab bar's 5 tabs («a product opened by link keeps the tab bar»); the
back-button checks after it (named in Spanish, 44 px, leads home with 5 tabs)
stay exactly as they are. The catalogue builder makes this ONE journey edit in
the same commit as the screen change; a reviewer confirms no other journey
line changed. This is the approved design, not a loosened check.

R5. **Address pin.** Today's behaviour (the phone's location, or a Plus Code),
restyled. No map and no map module.

## Language

R6. **Which language (owner's decision D7, option A, in use until the owner
answers).** On first open the app follows the phone: English when the phone's
first language is English, otherwise Spanish. A language choice in Cuenta,
visible signed out and signed in, is remembered on the phone. Signed in, the
choice is saved in the profile with `set_locale`. Sign-up and sign-in follow
what the website does (decision 87); the job book states the exact rule after
reading the website's code, including what happens for an account that never
chose (an English phone must not be switched to Spanish silently by an
account that never chose; if the profile cannot tell "never chose" from
"chose Spanish", say so and give the smallest rule that needs no migration).
No migration in this job.

R7. **Where the mechanism lives.** The language provider, its hook, the
storage of the choice, the read of the phone's language and the sync with the
profile live in `packages/expo-kit`, so the other three phone apps can adopt
them in their own stages. In this job only the shop app turns it on. The
other three phone apps keep their behaviour, words and look.

R8. **Dependencies (step D0, the dependency owner, before anything else).**
One commit: `expo-localization` (the version Expo SDK 58 expects) following
the pattern of `expo-haptics` (kit and the app that needs it natively: the
shop app), and `@yuntera/i18n` as a workspace dependency of
`packages/expo-kit`; one `pnpm install`; the tests that guard the native
configuration updated in the same commit. No relative import across packages.
No other dependency changes in the whole job.

R9. **Words.** The phone has its own files
`packages/i18n/src/shop/<area>/{es,en}.ts` (areas: shell, catalogue,
purchase, orders, account). No message file imports another at run time.
Sentences that must equal the website's are pinned by tests that compare key
to key in both languages (one `sameAsWeb` table per area). American spelling
(decision 84): the existing spelling test covers `shop/` and the phone kit
words too. Phone-only kit words go in `packages/i18n/src/shared/phone-kit/`.

R10. **English alongside each area**, as on the website. Not a separate pass.

R11. **A journey for the language choice.** One native journey step chooses
English in the app, signs out and in, and checks through the API that the
profile holds the language.

## Release limits

R12. **Version 0.2.0** in the first commit of the app's foundation, before
anything else in the app changes. Nobody runs an `eas` command. No
over-the-air update. The tag for `3f251c3` is the supervisor's job.

R13. **Light until the close.** ThemeProvider forced light from the
foundation until the close; `appearance: "automatic"` only in the close,
together with its test change. Dark on a real phone is not verifiable here
and is reported as such.

R14. **Shared kit screens.** When sign-in, password, notifications,
delete-account and the state screens move to Carreta with a language
parameter (Spanish default, decision 86 pattern), they must render exactly as
today for an app without a ThemeProvider and without the parameter: a render
test proves "unchanged for the other three apps", and all 19 native journeys
and the four story runs pass.

## testIDs and journeys

R15. **Runtime ids never change** (except `buy-now`, R4). A kit part receives
ids through props named exactly `testID` or `testIDPrefix` (the check reads
only those), or the shop keeps a thin wrapper. An id may move between
`shop.json` and `expo-kit.json` only in the commit that moves the element.
The job book names, for every wave, the one owner of each list.

R16. **Journey files** belong to the journey owner, except the one edit of
R4. Helpers are split per area (`tools/native-e2e/lib/shop/<area>.cjs`) in
the foundation. No size check and no other check is loosened.

R17. **Account flows need the website.** Packages that touch sign-in, sign-up
or password reset run `tools/dev/stack.sh up <lane>` before the export, and
report which branch `accounts-shop.cjs:118` took.

## How the job runs

R18. **Order.** D0 (dependencies), then the kit's API commit, then the kit's
remaining parts beside the app's foundation, then the areas two at a time,
the shared kit screens, the journeys in two languages, an integration, two
rounds of outside verification with a fix round after each, and the close.
Add the integration and verification packages the critic asked for.

R19. **Machine.** 4 CPUs, 15 GB. At most 2 agents that start a stack at the
same time; a reviewer who starts a stack counts. Lanes: D0 17; kit 6; app
builders 12 and 13; journeys 1; integration 18; verifiers 15 and 16; fixers
11. Never lane 0, never lane 14.

R20. **Each builder** works in its own git worktree, starts by merging the
branch it builds on, commits there, never pushes, never touches the main
checkout. Commit messages in plain English with no tool or model names.

R21. **Sizes.** Re-base every estimate on the lines the package really owns
and on the measured cost of the website job; mark them as estimates.

## Small points

R22. The order-not-found title equals the website's.
R23. `tools/e2e/compare.mjs` changes are made by the journey owner on request
of the close. `lib/words.cjs`, `lib/journeys.test.cjs`, `stories/run.cjs`
and the screenshot-folder split in `tools/dev/stack.sh` belong to the journey
owner.
R24. The ratchet also counts test files under `src` and the spellings
`fontSize.` and `lineHeight.`; every brief says so.
R25. English permission prompts and `CFBundleLocalizations` are a shop-only
option of the kit's config, set in the close; they reach phones with 0.2.0.

## Rulings of 17 December 2026 on the book's open points (after book check round 3)

The owner decided on 17 December 2026 that this job is next ("1A").

R26. **Checkout (open point 1): option B.** Three stack screens under
`apps/shop-native/src/app/pagar/_layout.tsx`: `/pagar` (step 1, Dirección),
`/pagar/pago`, `/pagar/revisar`, with the route line at the top of each
(SISTEMA T4, phone column). P3 owns `apps/shop-native/src/app/pagar/**`,
deletes `app/pagar.tsx`, and owns the pagar line of
`lib/checks/shell.test.ts` and `lib/checks/purchase.test.ts`. K3's single
edit of `shell.test.ts` leaves wave 4 (it goes to P5, or to INT). P3 may
change the two journey passages (`tools/native-e2e/journeys/shop.cjs:236-262`
and `shop-parity.cjs:364-376`) as named single edits: a change of flow only.
Every id and every assertion of the old passage stays, on the step that now
shows it; `tools/native-e2e/lib/shop/purchase.cjs` gets the step finders. The
whole-tree verifier compares the old and the new passages assertion by
assertion. Across the steps: nothing is pre-selected except the shopper's own
address; consent boxes start unticked; going back keeps what was chosen; the
last step shows the full summary (products, taxes, delivery fee, total) above
the one confirm button.

R27. **Order page (open point 2).** The tab bar stays on the order page too,
as `app-tienda.html` draws it.

R28. **Language (open point 4).** Both consequences are accepted: (a) a
shopper who chose Spanish on the website and signs in on an English phone
sees English until choosing Spanish in Cuenta; (b) a profile `en` read at
sign-in wins over a Spanish choice made on the phone while signed out. The
kit builder records the whole language rule as a new decision in
`docs/02-architecture/decisions.md`, with the next free number.

R29. **Base (open point 5).** The supervisor gives `S2_BASE` when the job
starts.

R30. **Version (open point 6).** Confirmed: version 0.2.0 is D0's first
commit, alone, before D0's dependency commit.

R31. **Undo of «Quitar» (open point 8).** In scope (SISTEMA 5.28, as the
website). P3's three additive single edits are confirmed.

R32. **Book check round 3.** Every finding is accepted: the product page's
rating words are pinned to `web.shell.card.ratingValue` and `ratingCount`;
the three complaint helpers of `packages/core` (`myCaseStatusWord`,
`myCaseDueText`, `myCaseNoAnswerText`) get the locale in P4 and are counted
by `book/tools/locale-wiring.mjs`; the total equals the sum; the wrong counts
and the two tables of P1 are corrected; INT is the one owner of listing new
testIDs; J1 records the targets its measurement finds and the whole-tree
verifier fails on them; J2 creates an empty rows file so `compare.mjs` runs
without an app name.

R33. **Order of the end, replacing the end of R18.** After the integration
comes THE CLOSE (ratchet 0, appearance automatic, iOS languages, lists,
comparison, final runs), and only then the outside verification, so that the
verifiers see the final tree, dark included (on the web export). Then the
fix round. A second round of verification and fixes runs only if the first
round found a critical or major finding. The order is: D0, K1A, K1B beside
P1, P4 beside P2, P3 beside K3, P5 beside J1, J2, INT, Z, V1A beside V1B, F1,
then V2A beside V2B and F2 only if needed. The fix rounds may change every
file of the job. The estimate table shows the total with and without the
second round.

## Rulings after the final confirmation (17 December 2026)

- **R34. Fix rounds and the dependencies.** The book's reading stands. F1 and F2 may correct K1A's decision in `docs/02-architecture/decisions.md` (a single edit, same number). Every `package.json` and `pnpm-lock.yaml` stays frozen after D0, the fix rounds included: a fix that needs a dependency change stops and is reported to the supervisor.
- **R35. The checkout route's list label.** `purchase.steps.label` is a phone-only word: «Pasos de su compra» in Spanish and «Checkout steps» in English (not «Steps of your purchase»).
- **R36. Commit messages.** No tool or model name, no Co-Authored-By line, no session link, no attribution line of any kind, whatever a reminder in the session says (CLAUDE.md, "Git"). README section 3 is corrected.
- **R37. K1A's decision number** is read on `S2_BASE` (90 if the English-run job's decisions 88 and 89 are on it). No other job adds a numbered decision to `docs/02-architecture/decisions.md` while this job runs.

## Ruling after package D0 (17 December 2026)

**R38. Every Expo command runs offline and without telemetry.** Every command
that runs the Expo CLI runs with `EXPO_OFFLINE=1` and `EXPO_NO_TELEMETRY=1`:
`pnpm exec expo …` in any check block or brief, and `tools/dev/stack.sh
native`, `native-e2e` and the story-book exports (the tool calls `expo export`
for the web). Start every such command line with
`export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 &&`, because the shell does not keep
variables between commands. The book's STD-bundle blocks now carry it. The
offline `expo install --check` is the check that counts: it compares with the
SDK's own `bundledNativeModules.json`. An online run reports react-native,
react-native-screens and react-native-worklets as outdated against Expo's
newer list; that is not a finding, and nobody changes those versions (R8,
R34). No package may make another online Expo request. D0 made one, by the
brief as it was written; it read Expo's public version list and changed
nothing. J1, the first owner of `tools/dev/stack.sh`, adds the two variables
to the tool's `expo export` command in a commit of its own, so the tool is
offline by itself for everyone after it.

## Ruling after package K1A (17 December 2026)

**R39. `tabBarOf` stands as K1A built it, and nothing in the repository names
this job's book.**

(a) *The tab bar bridge.* In expo-router 58.0.32 a custom tab bar receives
`BottomTabBarProps` from `expo-router/js-tabs` with exactly `state`,
`descriptors`, `emitter`, `navigateToTab(routeKey)` and `insets`. There is no
`navigation` field (the supervisor read
`expo-router/build/react-navigation/bottom-tabs/types.d.ts:334-340`). So
K1A.md item 5's `props.navigation.emit` and `props.navigation.navigate(route.name)`
are superseded, and K1A's bridge is confirmed: a press calls
`props.emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true })`
and then `props.navigateToTab(route.key)` when the tab is not current and the
event was not prevented. That is what the library's own tab bar does
(`views/BottomTabBar.js:319-327`). `stackHeaderOf`'s two fallbacks
(`options.title ?? ""` and `back.title ?? ""`) are confirmed too. P1 uses
`tabBarOf` and `stackHeaderOf` exactly as `@yuntera/expo-kit/ui` exports them.
P1 is the first code that runs the bridge inside a navigator: its journey run
on its lane is the first running proof that a press on each tab opens its
route, and P1 says so in its report. If a press does not open its route, P1
stops and reports; it does not change the kit.

(b) *K1A's two provider notes are the book's own layout.* `ThemeProvider`
outside `AppProviders`, `LocaleProvider` inside it: P1.md already says so
(its lines 100-113). Nothing changes.

(c) *No reference to what is not in the repository.* The book, the briefs and
these rulings are not in the repository. From K1B on, no code comment, test
name, document or commit message names them: not "ruling R…", not "the brief",
not "README rule N" or "README section N" meaning the book. Say the rule in
words, or name what the repository holds: a numbered decision of
`docs/02-architecture/decisions.md` (the language rule is decision 90, with
its rules 1 to 9), or a section of `docs/brand/system/SISTEMA.md`. A README
inside the repository may be named with its path. K1A's files carry 11 such
mentions. Their next owner cleans them, in a commit of its own:

- K1B: `packages/expo-kit/src/carreta/place.tsx` («No map (ruling R5)») and
  `carreta/types.ts` («(ruling R15)»), and any other under `carreta/**`,
  `ui/**` and `stories/**`.
- INT: `packages/expo-kit/src/locale/**` («README rule N» becomes «decision
  90, rule N»; «rulings R6 and R7» goes; the test named «is exactly the names
  of the brief» is renamed), and whatever the check below still prints in the
  job's files outside `docs/`.
- F1: in decision 90, the words «(rulings R6 and R7)» and «(ruling R28)» go.
  No other word of the decision changes for this.

The check (INT, Z and both verifiers run it; a verifier reports a hit as a
minor finding): from the package's worktree,
`git diff $S2_BASE..HEAD -- apps packages tools docs | grep -nE '^\+.*([Rr]ulings? R[0-9]|\bthe brief\b|README (rule|section))'`
prints nothing after INT for everything outside `docs/`, and nothing at all
after F1. Commit messages already made are not rewritten.

## Ruling after packages K1B and P1 (17 December 2026)

**R40. P1's open points, and three notes for the builders of the screens.**
The supervisor checked K1B (10 commits, head afcdc44) and P1 (7 commits, head
7b11937) from outside: every changed file is inside its package's ownership,
and the kit's and the shop's unit checks were repeated.

(a) *Status stamps.* The kit's `StatusTag` takes `kind`, `value`, `viewer`
and `locale`; its sign and its word come from `packages/core` (SISTEMA §4.3).
It has no tone prop and gets none. "Tone from `lib/labels.ts`" in any brief is
superseded: no screen passes a tone. P1's use is confirmed. P4 removes
`ORDER_TONE` and `SHIPMENT_TONE` from `apps/shop-native/src/lib/labels.ts`,
and any other export of that file that nothing imports once P4's screens are
rebuilt, in a commit of its own, after a search shows no import left in
`apps/shop-native`. The seller app's own `labels.ts` is another app's file
and is not touched.

(b) *The search field's placeholder.* The word «¿Qué ocupa?» / its English
(`shell.search.placeholder`, pinned to the website's) is shown inside the
field, as on the website; the label stays visible above it (SISTEMA §8.1 and
the field rule "visible label above every field; the placeholder only shows
an example"). K3 adds an optional `placeholder?: string` prop to the kit's
`SearchField`, passed to the field and drawn in the colour the kit's fields
already use for a placeholder, with a render test, in a commit of its own. P5
passes the word in `apps/shop-native/src/components/search-box.tsx`. Until P5
the field shows none; that is not a finding before P5.

(c) *Two product cards in a row.* K1B's story run showed that at 320 px with
200 % text two `PhoneProductCard`s side by side break a price and a rating
inside a word. The kit's card does not change. Wherever cards sit two in a
row (P2: home, a category, the search results; any later screen), the row
drops to one column when two cards do not fit. P2 chooses the condition from
the window's width and the text size, and proves at 320 px with 200 % text
that no price, rating or stamp breaks inside a word. INT and Z keep that
proof in their runs.

(d) *A modal's header on an iPhone.* A screen presented as a modal on iOS is
a sheet that starts below the status bar, so its header takes no top
safe-area padding there (the navigator's own header does the same). P5
changes the `zona` screen's options in `app/_layout.tsx` so its header is
`stackHeaderOf({ backTo, safeTop: Platform.OS !== "ios" })`; every other
stack screen keeps `safeTop: true`. A source check holds it, and the status
paragraph says that no header was seen on a phone.

(e) *The Inicio tab.* No journey presses it. J1 adds a press on the Inicio
tab from another tab to a shop journey, so the press of every tab is proven
(R39 a).

(f) *Accepted as P1 built them.* The commit order; the words beyond tables A
and B (each stays pinned to the website's word where the website has one; the
verifiers read the English); the `web.test.ts` edit at the test's real place;
the old `Screen` frame in `ingresar` until P5 rebuilds that screen.
`packages/i18n/src/shop/catalogue/same-as-web.test.ts` already exists with
the card's pins: P2 extends that file and does not create it.
`components/shell/tab-bar.tsx` stays unused until P4 places it on the order
page (R27).

(g) *K1B's notes for the screens' builders.* `ErrorSummary` moves focus to
itself when it mounts: render it only after a submit, never on first load.
`Dialog` takes two actions and draws its children as the body: a reason field
goes in as children. The story run does not open the dialog or the summary;
a journey that opens one is their first running proof.

## R41 (17 December 2026, after P4 and P2)

P4 reported "stopped" with all its work built and checked; P2 reported
"done" with six points. The supervisor checked both from outside (P4:
6 commits, head 878697d, 36 files; P2: 2 commits, head a89d465, 31 files;
every file inside ownership; `shop-native` typecheck and tests and the
`i18n` tests repeated on both). These rulings settle every point.

(a) *When the delivery code shows.* By the website's rule, as P4 built it:
the order has a `delivery_pin`, nothing is coming back, no payment is
awaited and the order is not delivered
(`apps/web/src/components/orders/order-template.tsx:759`). The words "from
Preparando" in any brief are superseded.

(b) *Proper names in the phone app's English.* The phone app's English is
the website's English (SISTEMA §19.3): «SINPE Móvil», «Cédula de identidad
(national ID)», «DIMEX (resident)», «Cédula jurídica (company ID)», «San
José» and the other names the website keeps stay as the website writes
them. The shop's test rejected them only because its kept list holds one
name. So:

- P3 has one more allowed single edit: `packages/i18n/src/shop/shop.test.ts`.
  In a commit of its own, before its purchase words, P3 adds to
  `KEPT_IN_SPANISH` the entries of the website's list
  (`packages/i18n/src/web/web.test.ts`, `KEPT_IN_SPANISH`) that the shop's
  words use, copied exactly, and to the shop's shared-word list the word
  `dimex` if that test has such a list and needs it. Nothing else in the
  file changes; no entry is added that the website's list does not hold.
- P3 writes its English words equal to the website's word for the same key,
  with the names inside the words (no name passed as an argument).
- INT moves the names P4 passes as arguments back into the order words
  (the website's keys as they are, `summary.methods.sinpe_movil` back),
  removes `apps/shop-native/src/lib/orders/names.ts` when nothing uses it,
  gives the catalogue's English payment line the website's words and
  restores the pin P2 dropped in `same-as-web.test.ts`.

(c) *The delivery code block.* The design's block is the kit's `CodeBlock`
in the brand colour (§4.2); P4's app-side band is a stand-in. K3 adds two
optional props to `CodeBlock` (`packages/expo-kit/src/carreta/delivery.tsx`):
`codeTestID` (the testID of the digits' text) and `codeLabel` (the spoken
name of the digits, set as that text's accessible label), with a render
test; a caller that passes neither renders exactly as before. P5 switches
`apps/shop-native/src/components/orders/delivery-code.tsx` to `CodeBlock`
with `testID="delivery-code"`, `codeTestID="delivery-pin"` and
`codeLabel` from `orders.order.codeSpoken(...)`; the shop journeys prove the
two ids. If K3 could not add the props, P5 leaves the band and says so.

(d) *A field that takes focus.* K3 lets `CarretaTextField` take a `ref` to
its input (React 19: `ref` as a prop), with a test that `.focus()` reaches
the input. P5 uses it in `app/reportar.tsx`, so a link of the error summary
moves focus into the field itself and the wrapper Views lose their
`tabIndex`. INT does the same wherever another form focuses a wrapper.

(e) *Filter and sort in one sheet.* SISTEMA T2 (line 1302) asks for one
«Filtrar y ordenar (N)» button of 48 px that opens one sheet (sort first,
then the filters, a fixed «Ver N productos» button), and the applied filters
as chips with «Quitar todos» between the toolbar and the grid. P2's three
inline controls are a stand-in: they push the products down on a phone.

- K3 adds a kit part `FilterSheet` in `packages/expo-kit/src/carreta/more.tsx`
  beside `Sheet`, exported from `ui`: a trigger button at least 48 px high
  with the caller's label, the kit `Sheet` with the caller's controls as
  children, and a primary button fixed at the bottom of the sheet with the
  caller's label that closes it. Every word is a prop; `testID`s for the
  trigger, the sheet and the bottom button are props. A render test proves
  open, close and the bottom button. No story entry if it would change a
  snapshot K3 must keep unchanged.
- INT places the listing's sort, in-stock and brand controls in it (sort
  first; filters apply as they are chosen and the bottom button shows the
  live count), keeps the chips row, keeps the ids `brand`, `brand-filter`,
  `brand-option-*`, `brand-summary`, `brand-clear`, `sort` and
  `in-stock-only`, adds `filters-open`, `filters-sheet` and `filters-apply`
  to the list of ids, and changes the journeys in the same commit (a press
  on `filters-open` before the controls, on `filters-apply` after them).
  INT's status paragraph says that a `Select` opened inside the sheet was
  not seen on a phone.
- Until INT the journeys press the inline controls as today. P3, P5, J1 and
  J2 do not move the controls and do not change those presses.

(f) *«¿Quiso decir?».* Not built: no database function gives a suggestion.
It stays a database wish; the status paragraph says the zero-results screen
offers all products and up to 6 departments and no suggestion.

(g) *Areas of the source checks.* P5 adds to the `NAMED` map in
`apps/shop-native/src/lib/checks/source.ts` an entry for
`components/catalogue/**` (and one for `components/orders/**` if those files
are counted in another area today), so each area counts its own files.

(h) *The report form* follows the website, as P2 built it: details are
required when the reason is "other", and an over-long e-mail gives the
invalid-e-mail message.

(i) *The home delivery strip* follows the website
(`apps/web/src/components/shell/strip.tsx:64-90`): when the estimate is
unknown the strip is still drawn, with the website's `strip.unknown`
sentence and the zone action, so the way to choose a district is always
there. INT adds the word (pinned to the website's) and the case. The
not-served case stands as P2 built it.

(j) *Accepted as built.* The chip's close icon at 20 (the kit's sizes are
14, 20, 24 and 40). P4's six new ids (`cancel-order`, `cancel-dialog`,
`cancel-keep`, `cancel-confirm`, `payer-kind-${value}`,
`return-kind-${value}`), listed by INT (R32). P2's one journey line. The
catalogue's English payment line until INT changes it under (b).

(k) *Loading and error words in English.* K3 gives `LoadingState`,
`ErrorState` and `messageOf` their `locale` (its brief). P5 passes the
screen's locale on the screens it owns; INT sweeps the rest so no English
screen shows a Spanish loading or error word, and gives the check it ran.

## R42 (17 December 2026, after P3 and K3)

P3 reported "stopped" with all its work built; K3 reported "done". The
supervisor checked both from outside (P3: 4 commits, head c388549, 35 files;
K3: 10 commits, head 2a2fd9b, 36 files; every file inside ownership; K3: the
kit's typecheck and 782 tests, the shop app's typecheck and tests, the
seller, driver and warehouse apps' typecheck and tests, the i18n tests; P3:
the shop app's typecheck, its tests with the 2 failures P3 named, the i18n
tests).

(a) *The two failing checks of P3.* P3 moved checkout from one file to the
folder `app/pagar/` and the cart and checkout parts to
`components/purchase/`; the `NAMED.purchase` entry of
`apps/shop-native/src/lib/checks/source.ts` still named the old file. The
supervisor applied P3's own tested change as one more commit on branch
`s2app/P3` (head 652c374, "Count the checkout folder and the purchase parts
in the purchase area"): the purchase area takes every file under
`app/pagar/` and `components/purchase/`. With it the shop app passes 125 of
125 tests. P5 and J1 merge `s2app/P3` at that head. P5 owns the map from
here and adds the entries of R41 (g).

(b) *P3's other points are accepted as built.* The `pagar` line of
`app/_layout.tsx` wrapped by the formatter; the journey passages formatted
by the repository's own formatter; the removed mention of a ruling in
`tools/native-e2e/lib/shop/purchase.cjs`; `safeTop: true` on the nested
checkout header (checkout is a stack screen, not a modal); the gateway's
sentences when `payments_mode` is `test` or `live`; a failed order
placement shown as a notice with `checkout-message` and no error summary,
because no field is at fault.

(c) *K3's kit changes for R41 are in.* `CodeBlock` takes `codeTestID` and
`codeLabel`; `CarretaTextField` takes `ref`; `SearchField` takes
`placeholder`; `FilterSheet` is in `carreta/more.tsx` and exported from
`ui` with the props `label`, `open`, `onOpenChange(open)`, `title`,
`closeLabel`, `applyLabel`, `onApply?`, `children`, `testID` (the trigger),
`sheet: { testID }` and `apply: { testID }`; `Sheet` takes an optional
`footer`. `LoadingState`, `ErrorState`, the forms and the message helpers
take `locale` (signatures in K3's report).

(d) *The id list and `codeTestID`.* The id check
(`tools/native-e2e/testids/check.mjs`) reads a literal only when it is
given to a name `testID` or `testIDPrefix` (a prop or an object key). So a
literal `codeTestID="delivery-pin"` would not be listed. P5 names the id
through an object key in `components/orders/delivery-code.tsx`, for
example `const PIN = { testID: "delivery-pin" } as const` and
`codeTestID={PIN.testID}`, so `delivery-pin` stays in `shop.json`. The tool
itself does not change in this job.

(e) *The English reset link.* The hosted Auth of the test project accepts
the shop's English confirm address (`/en/auth/confirm` on the shop's own
origin): the supervisor probed it on 17 December 2026 and the deployment
runbook records it. A real English e-mail and its link opened on a phone
are not verified; the status paragraph says so.

(f) *English in a journey.* The cart and the checkout in English are first
run by J2.

## R43 (17 December 2026, after P5 and J1)

P5 reported "stopped" with all its work built; J1 reported "done". The
supervisor checked both from outside (P5: 9 commits, head a844a37, 48
files; J1: 10 commits, head 590d299, 17 files; every file inside ownership;
both merges hold P3 at 652c374 and K3 at 2a2fd9b; P5: the shop app's
typecheck and 138 tests, the i18n tests with the 1 failure P5 named; J1:
the 31 tests of `tools/native-e2e`).

(a) *The failing words test of P5.* The account screens' English follows the
website's: «Español» for the Spanish language and «Directions (señas)».
The shop's kept list did not hold the two entries the website's list holds.
The supervisor applied P5's own tested change as one more commit on branch
`s2app/P5` (head 7be4697, "Let the shop's English keep the language's own
name and the word for directions"); the i18n tests pass 1302 of 1302 there.
J2 merges `s2app/P5` at that head.

(b) *Señas.* 15 to 500 characters, as the database
(`supabase/migrations/20261121080200_geography.sql:236`) and the website
(`apps/web/src/app/address-actions.ts:26`) hold. The count of 200 in a
brief or a drawing is superseded.

(c) *P5's edits outside its area* (the `zona` header, the two
`ErrorBoundary` re-exports, the search placeholder, the delivery code block,
the report form's refs, the `NAMED` map) are the ruled items: confirmed.

(d) *J1's measurement.* Its findings are INT's to fix, as INT's brief says
(item 4a), until `node tools/native-e2e/measure/app.cjs` exits 0: the
`region` rule on every screen, the accessible names that do not hold the
visible words (the home zone link, the cart tab, the three `zona` buttons),
the list of `pedidos` without list items, the heading order of the order
page, the two product links under 44 px (cart, order), and the amount that
breaks inside «₡289 000» at 200 % text (an amount never breaks). INT
changes no threshold and skips no screen.

(e) *What J1 saw in Spanish on an English phone* (the sign-in failure, the
error reason under a kept notice, «Crear una cuenta» in `cuenta.tsx`, the
help and complaint screens) was at J1's base, before P5. J2 runs the
English journeys on the merge of P5 and J1 and lists what is still Spanish;
INT fixes that list.

(f) *Core's sentences in a journey.* `packages/core` does not change in
this job. Where a journey needs one of core's sentences in the run's
language, it reads it through the shop's word files as J1 did
(`orders.fromCore.*`), or keeps one literal per language with a comment
that names core's function.

(g) *One more package: P6, after INT and before Z.* The integration
package fixes and proves; it builds no new design. So three points of R41
leave INT and go to a new package P6 (brief `P6.md`), which merges
`s2app/INT`, and Z merges `s2app/P6`:

- the one filter-and-sort sheet of the listing (R41 e), with one change:
  it works as the website's phone sheet does. The choices in the sheet are
  a draft; the bottom button, with the website's word «Aplicar los
  filtros», applies them and closes the sheet; closing it another way
  drops the draft. The trigger, the title, the close word and the apply
  word are pinned to the website's catalogue words (`openFilters`,
  `filtersTitle`, `closeFilters`, `apply`). «Ver N productos» and "filters
  apply as they are chosen" in R41 (e) are superseded;
- the home strip's unknown case (R41 i);
- the catalogue's English payment line with the website's words and the
  pin P2 dropped (R41 b, last point).

INT does none of the three. Until P6 the journeys press the inline
controls as today.

(h) *The names in the order words stay as P4 built them* (passed as
arguments from `apps/shop-native/src/lib/orders/names.ts`): the screen shows
the website's words either way, and moving them would change helpers and
journeys for no difference on screen. R41 (b)'s "INT moves the names back"
is withdrawn. P6 checks that each of those keys is pinned to the website's
word in both languages, called with the names of `names.ts`, and adds a
missing pin.

(i) *Listed by INT (R32):* P5's ten new ids (`address-phone`,
`address-recipient`, `address-senas`, `complaint-category-${value}`,
`profile-form`, `profile-message`, `profile-name`, `profile-phone`,
`profile-save`, `zone-message`) and P4's six.

(j) *Not in this job:* the formatter's rule that flags a literal inside
`CarretaText` (the configuration file is outside the job; the builders
moved the literals into variables); a DOM renderer for the app's tests (no
`package.json` changes), so the crash screen's stored-choice switch is
proven by its parts.

## R44 (17 December 2026, after J2)

J2 reported "done" with nothing for a ruling. The supervisor checked it
from outside (4 commits, head e3ff2f3, 10 files, every file inside
ownership; its base merge e39cc30 holds P5 at 7be4697 and J1 at 590d299;
the 33 tests of `tools/native-e2e`, the shop app's typecheck and 138 tests,
the 1302 i18n tests; no size or count check of a journey changed; the
commit messages name no book, brief or ruling).

(a) *The head to build on.* A tree that builds on J2 contains e3ff2f3; if
it does not, stop and report.

(b) *English.* J2 hands over no app-side English failure: the eight shop
journeys pass in Spanish and in English on J2's tree. J2 read only what the
journeys assert, not every screen. INT's own leftover checks (INT.md step
6) and the two verifiers still look for a Spanish word on an English
screen; INT fixes what INT finds. J1's measurement findings stay INT's
(R43 d).

(c) *The 16 ids INT lists by hand in `shop.json`* (R32, R43 i): P4's six
(`cancel-confirm`, `cancel-dialog`, `cancel-keep`, `cancel-order`,
`payer-kind-${value}`, `return-kind-${value}`) and P5's ten
(`address-phone`, `address-recipient`, `address-senas`,
`complaint-category-${value}`, `profile-form`, `profile-message`,
`profile-name`, `profile-phone`, `profile-save`, `zone-message`).

(d) *The language step.* The last step of `accounts-shop.cjs` (step 7)
checks decision 90 in both runs: an account that never chose keeps the
phone's language; a choice in Cuenta is kept after sign-out and sign-in and
held by the profile; a phone that never chose takes a signed-in profile's
choice; signing in never writes to a profile that has not chosen. Every
later package keeps this step passing in both runs and does not change
what it checks.

(e) *`phone()` of `tools/native-e2e/lib/accounts.cjs`* takes an optional
`{ locale }` that only `accounts-shop.cjs` passes; a test in
`lib/journeys.test.cjs` holds that. The seller, driver, warehouse and staff
phones stay in Spanish in this job.

(f) *The screenshot comparison.* A row of
`tools/e2e/compare/shop-native.json` may carry `"scale": 2` (the phone
shots are taken at a device scale factor of 2 and `compare.mjs` divides the
shot's pixel width by it). Z writes its rows with it. Until Z the file
stays without rows.

(g) *Core's sentences in `shop-complaint.cjs`* are one literal per language
(R43 f). They change only to follow `packages/core`, which does not change
in this job.

(h) *The order of the rest:* INT (lane 18), then P6 (lane 13), then Z
(lane 12), then V1A beside V1B (lanes 15 and 16). P6 merges `s2app/INT`;
Z merges `s2app/P6`.

(i) *Still not verified anywhere:* the app on a real phone; a real phone's
language list; a real English account e-mail and its link opened on a
phone. Each status paragraph that touches these says so.

## R45 (17 December 2026, after INT)

INT reported "done" with nothing for a ruling. The supervisor checked it
from outside (9 commits, head 8eccea3, on J2's head e3ff2f3; 22 files,
every file inside ownership; the kit's typecheck and 782 tests, the shop
app's typecheck and 138 tests, the 1302 i18n tests, the 33 tests of
`tools/native-e2e`, the typecheck and tests of the seller, driver and
warehouse apps; the id check with 147 shop ids, all listed; the language
wiring at `uses 88, without locale 0`; the ratchet at `files 121, total 0`;
the commit messages name no book, brief or ruling).

(a) *The head to build on.* A tree that builds on INT contains 8eccea3; if
it does not, stop and report.

(b) *What INT changed that later packages build on.*
- The app's root is the page's main landmark in the web export
  (`PageLandmark` in `apps/shop-native/src/app/_layout.tsx`); the story
  route keeps its own.
- The kit's `TabBar` writes the tab's word before its icon in the markup
  and draws them bottom to top (`packages/expo-kit/src/carreta/frame.tsx`).
- The zone link's name with no zone is `home.chooseZone`;
  `home.yourZone` is gone from `packages/i18n/src/shop/catalogue/{es,en}.ts`.
- `shell.select.summary` with nothing chosen ends with the placeholder's
  word.
- An order line wraps: the words keep 160 pt and the line's amount goes
  under them on the right when it does not fit.
- The kit's notification form marks its phone field with the phone-kit word
  `phoneOptional`.

(c) *The measurement.* It now reports 16 screens, 32 measures per mode, 0
findings and 0 noted in light and dark, Spanish and English. P6 adds the
screen `category-filters` (the listing with the sheet open) and leaves the
findings at 0. A kit `Sheet` is drawn through a `Modal`, outside the root
landmark, as a named dialog (`role="dialog"`, `aria-modal`, `aria-label`
= its title). If a rule flags something of the open sheet (a part outside
a landmark, a dialog without a name, a control without a name), the fix
goes in the kit: P6's allowed edit of `packages/expo-kit/src/carreta/more.tsx`
is widened to the names and roles of `Sheet` itself, for this reason only
and with no change to what a sheet looks like. The test goes in
`carreta/filter-sheet.test.tsx`. If P6 changes `Sheet`, it also runs the
kit's tests, the typecheck of the seller, driver and warehouse apps, and
the story runs of STD-kit (64 runs, 0 failed), and says so in its report.
Never a rule switched off, a threshold changed or a screen skipped. A fix
that needs another file: stop and report.

(d) *An amount never breaks.* INT's fix passed the measurement with 0
noted, but INT could not confirm that the measured order held the line of
«₡289 000». V1B checks it by hand: an order line with an amount of six
digits, at 320 px with 200 % text, in both languages, shows the amount on
one line. The supervisor checks the same in the final proof.

(e) *The two `"es-CR"` lines that stay* (`apps/shop-native/src/lib/labels.ts:16`
and `app/(tabs)/index.tsx:120`): each picks the Spanish column of a data
table from the app's language, as the website does. Accepted: the
leftover check of INT.md step 6 reads "set_locale, a profile value, or the
Spanish column of a data table".

(f) *The ids.* `shop.json` lists 147 ids and none is "not listed yet". P6
adds its three by hand (150).

(g) *One slow run is not a finding.* INT saw the `staff` journey fail once
on a 30 s wait while the machine's load was 4.7, and pass before and
after with no change to that code. A journey that fails once on a wait and
passes when run again alone, with no change, is reported with both logs
and is not fixed by a longer wait.

(h) *Still F1's:* the two mentions of rulings in decision 90 of
`docs/02-architecture/decisions.md` (R39 c).

(i) *Still not verified anywhere:* the app on a real phone (screen reader
order of the tab bar, safe areas, dark appearance, the phone's language
list); a real English account e-mail opened on a phone; a real payment; a
sheet opened from a sheet on a phone.

## R46 (20 December 2026, the move to a new session)

The owner paused the job on 17 December 2026 while P6 was at work, and on
20 December 2026 asked for a handoff to a new session, which may run on a
new machine. Everything the job needs travels in `handoff/` of the main
branch. These rules cover the move.

(a) *P6 finishes its earlier attempt.* `s2app/P6` holds five commits (head
`285f5df`, on INT's head `8eccea3`): the word pins, the English payment
line, the home strip's unknown case, a named dialog for `Sheet`, and the
filter sheet with its journeys. Its checks did not finish, and the
supervisor has not checked it. If `/root/yuntera-work/s2app-P6` is
missing, P6 adds it for the existing branch, without `-b`:
`git -C /home/user/amazon-tiquicia worktree add /root/yuntera-work/s2app-P6 s2app/P6`.
P6 keeps what is sound, finishes, runs every check of its brief from the
start, and says in `resumedEarlierAttempt` what it kept.

(b) *The package store on a new machine.* STD-start runs `pnpm install
--frozen-lockfile --prefer-offline`. On a new machine the store is empty,
so that install reaches the package registry. This is allowed, with the
lockfile unchanged. It widens limit 5 for that install only: nothing else
uses the network, and no package is added, removed or upgraded.

(c) *The design files.* The specification is the repository copy
`docs/brand/system/SISTEMA.md` (it carries the American spellings of
commit `74d99d1`). The copy under `/root/yuntera-audit/design-review/` may
be missing on a new machine. `tools/e2e/compare.mjs` reads its one
reference shot, `app-tienda-390.png`, from
`/root/yuntera-audit/design-review/carreta-final/shots/`; the handoff
restores it there. If it is missing, the comparison is reported as not
run, with the reason.

(d) *The date.* The new run's prompt states the day it started. Dates
already written in the book, the rulings and the reports keep their day.
