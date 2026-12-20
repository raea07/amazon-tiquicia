export const meta = {
  name: 'yuntera-stage2-app-build',
  description: 'Stage 2 part 2 of the rebuild: the shopper phone app rebuilt in the Carreta design with English, package by package from the checked job book (D0, kit, app areas, journeys, integration, the close), then two independent Opus verifiers. Every agent is Opus and works in its own worktree; nothing is pushed. The fix rounds are launched by the supervisor afterwards.',
  phases: [
    { title: 'W0 dependencies', detail: 'D0: version 0.2.0, then the one dependency commit', model: 'opus' },
    { title: 'W1 kit API', detail: 'K1A: kit header, bridges, language mechanism', model: 'opus' },
    { title: 'W2 kit parts and app shell', detail: 'K1B beside P1', model: 'opus' },
    { title: 'W3 orders and catalogue', detail: 'P4 beside P2', model: 'opus' },
    { title: 'W4 checkout and shared screens', detail: 'P3 beside K3', model: 'opus' },
    { title: 'W5 account and journeys', detail: 'P5 beside J1', model: 'opus' },
    { title: 'W6 journeys in English', detail: 'J2', model: 'opus' },
    { title: 'W7 integration', detail: 'INT', model: 'opus' },
    { title: 'W8 the close', detail: 'Z: ratchet 0, automatic appearance, lists, comparison', model: 'opus' },
    { title: 'W9 verification', detail: 'V1A beside V1B, independent, read only', model: 'opus' },
  ],
}

const MODEL = 'opus'
const BASE = args && args.base
const TODAY = (args && args.today) || '17 December 2026'
// The supervisor raises this between checkpoints and resumes the run: finished packages come back from the cache.
const STOP_AFTER_WAVE = 8
// Packages whose "stopped" report the supervisor settled with a ruling: the chain goes on.
const RULED = { D0: 'R38', K1A: 'R39', P1: 'R40', P4: 'R41', P3: 'R42', P5: 'R43' }
// R46, for every package not finished when the job moved to a new session.
const LATE9 = pkg => WAVE7[pkg.id] ? '' : `\n\nR46 (made on 20 December 2026 for the move to a new session; the rulings file now holds R1 to R46: read R46 there in full). In short: (a) The owner paused the job on 17 December 2026 while P6 was at work. s2app/P6 holds five commits (head 285f5df on INT's head 8eccea3); its checks did not finish and the supervisor has not checked it. If /root/yuntera-work/s2app-P6 is missing, P6 adds it for the existing branch, without -b: git -C /home/user/amazon-tiquicia worktree add /root/yuntera-work/s2app-P6 s2app/P6. P6 keeps what is sound, finishes, runs every check of its brief from the start and says in resumedEarlierAttempt what it kept. (b) On a new machine the package store is empty. The install of STD-start (pnpm install --frozen-lockfile --prefer-offline) may then fetch from the package registry, with the lockfile unchanged. This widens limit 5 for that install only: nothing else uses the network, and no package is added, removed or upgraded. (c) The specification is the repository copy docs/brand/system/SISTEMA.md; the copy under /root/yuntera-audit/design-review/ may be missing on a new machine. tools/e2e/compare.mjs reads its one reference shot, app-tienda-390.png, from /root/yuntera-audit/design-review/carreta-final/shots/ (the handoff restores it there). If it is missing, report the comparison as not run, with the reason.`

// Added to the prompt of every package after wave 5 (the prompts of D0, K1A, K1B, P1, P4, P2, P3, K3, P5 and J1 stay as they ran).
const WAVE7 = { D0: 1, K1A: 1, K1B: 1, P1: 1, P4: 1, P2: 1, P3: 1, K3: 1, P5: 1, J1: 1, J2: 1, INT: 1 }
const LATE8 = pkg => WAVE7[pkg.id] ? '' : `\n\nR45 (made after INT; the rulings file now holds R1 to R45: read R45 there in full). In short: (a) INT reported "done" at head 8eccea3 (9 commits on J2's head e3ff2f3): a tree that builds on INT contains 8eccea3, otherwise stop and report. (b) What INT changed that you build on: the app's root is the page's main landmark in the web export (PageLandmark in apps/shop-native/src/app/_layout.tsx; the story route keeps its own); the kit's TabBar writes the tab's word before its icon in the markup and draws them bottom to top; the zone link's name with no zone is home.chooseZone and home.yourZone is gone from the shop's catalogue words; shell.select.summary with nothing chosen ends with the placeholder's word; an order line wraps so that its amount stays whole; the kit's notification form marks its phone field with the phone-kit word phoneOptional. (c) The measurement reports 16 screens, 32 measures per mode, 0 findings and 0 noted in light and dark, Spanish and English. P6 adds the screen category-filters and leaves the findings at 0. A kit Sheet is drawn through a Modal, outside the root landmark, as a named dialog. If a rule flags something of the open sheet, the fix goes in the kit: P6's allowed edit of packages/expo-kit/src/carreta/more.tsx is widened to the names and roles of Sheet itself, for this reason only, with no change to what a sheet looks like and with the test in carreta/filter-sheet.test.tsx; then P6 also runs the kit's tests, the typecheck of the seller, driver and warehouse apps and the story runs of STD-kit (64 runs, 0 failed). Never a rule switched off, a threshold changed or a screen skipped; a fix that needs another file: stop and report. (d) An amount never breaks: INT's fix passed the measurement, but INT could not confirm the measured order held the line of «₡289 000». V1B checks by hand that an order line with an amount of six digits, at 320 px with 200 % text, in both languages, shows the amount on one line. (e) The two "es-CR" lines that stay (apps/shop-native/src/lib/labels.ts:16 and app/(tabs)/index.tsx:120) pick the Spanish column of a data table from the app's language, as the website does: accepted, not a finding. (f) shop.json lists 147 ids and none is "not listed yet"; P6 adds its three by hand. (g) A journey that fails once on a wait and passes when run again alone, with no change, is reported with both logs and is not fixed by a longer wait (INT saw the staff journey do this once under load). (h) The two mentions of rulings in decision 90 of docs/02-architecture/decisions.md stay F1's. The supervisor checked INT from outside (22 files, every one inside ownership; the kit's typecheck and 782 tests, the shop app's typecheck and 138 tests, the 1302 i18n tests, the 33 tests of tools/native-e2e, the typecheck and tests of the seller, driver and warehouse apps, the id check, the language wiring at "without locale 0", the ratchet at total 0).`
// R44, for the packages after wave 6.
const WAVE6 = { D0: 1, K1A: 1, K1B: 1, P1: 1, P4: 1, P2: 1, P3: 1, K3: 1, P5: 1, J1: 1, J2: 1 }
const LATE7 = pkg => WAVE6[pkg.id] ? '' : `\n\nR44 (made after J2; the rulings file now holds R1 to R44: read R44 there in full). In short: (a) J2 reported "done" at head e3ff2f3 (4 commits; its base e39cc30 holds P5 at 7be4697 and J1 at 590d299): a tree that builds on J2 contains e3ff2f3, otherwise stop and report. (b) J2 hands over NO app-side English failure: the eight shop journeys pass in Spanish and in English on J2's tree. J2 read only what the journeys assert, not every screen, so INT's own leftover checks (INT.md step 6) and the verifiers still look for a Spanish word on an English screen; INT fixes what INT finds. J1's measurement findings stay INT's (R43 d). (c) The 16 ids INT lists by hand in shop.json are P4's six and P5's ten; R44 (c) names each one, and J2's report lists them under testIds. (d) The last step of accounts-shop.cjs (step 7) checks the language rule (decision 90) in both runs: every later package keeps it passing and does not change what it checks. (e) phone() of tools/native-e2e/lib/accounts.cjs takes an optional { locale } that only accounts-shop.cjs passes; a test in lib/journeys.test.cjs holds that; the other apps' phones stay in Spanish in this job. (f) A row of tools/e2e/compare/shop-native.json may carry "scale": 2 (the phone shots are taken at a device scale factor of 2 and compare.mjs divides the shot's pixel width by it): Z writes its rows with it; until Z the file stays without rows. (g) shop-complaint.cjs keeps core's sentences as one literal per language (R43 f); they change only to follow packages/core, which does not change in this job. (h) The rest of the job runs INT (lane 18), then P6 (lane 13, brief ${BOOK}/P6.md), then Z (lane 12), then V1A beside V1B: P6 merges s2app/INT and Z merges s2app/P6. The supervisor checked J2 from outside (10 files, every one inside ownership; the 33 tests of tools/native-e2e, the shop app's typecheck and 138 tests, the 1302 i18n tests; no size or count check of a journey changed).`
// R43, for the packages after wave 5.
const WAVE5 = { D0: 1, K1A: 1, K1B: 1, P1: 1, P4: 1, P2: 1, P3: 1, K3: 1, P5: 1, J1: 1 }
const LATE6 = pkg => WAVE5[pkg.id] ? '' : `\n\nR43 (made after P5 and J1; the rulings file now holds R1 to R43: read R43 there in full). In short: (a) P5's report says "stopped" at head a844a37 with 1 failing i18n test: the shop's kept list (packages/i18n/src/shop/shop.test.ts) did not hold «Español» and «(señas)», which the website's list holds. The supervisor applied P5's own tested change as one more commit on branch s2app/P5: its head is now 7be4697 and the i18n tests pass 1302 of 1302 there. Merge s2app/P5 at 7be4697, not at a844a37; if your tree does not contain 7be4697, stop and report. (b) Señas takes 15 to 500 characters, as the database and the website hold; "200" in a brief or drawing is superseded. (c) P5's edits outside its area are the ruled items: confirmed. (d) J1's measurement findings are INT's to fix (INT.md item 4a) until node tools/native-e2e/measure/app.cjs exits 0, with no threshold changed and no screen skipped: the region rule on every screen, accessible names that do not hold the visible words (home zone link, cart tab, the three zona buttons), the pedidos list without list items, the order page's heading order, two product links under 44 px (cart, order), and the amount that breaks inside «₡289 000» at 200 % text (an amount never breaks). (e) The Spanish words J1 saw on an English phone were at J1's base, before P5: J2 runs the English journeys on the merge of P5 and J1 and lists what is still Spanish; INT fixes that list. (f) packages/core does not change in this job: a journey that needs one of core's sentences in the run's language reads it through the shop's word files as J1 did (orders.fromCore.*) or keeps one literal per language with a comment naming core's function. (g) ONE MORE PACKAGE: P6 runs after INT and before Z (brief ${BOOK}/P6.md; it merges s2app/INT, and Z merges s2app/P6, which holds INT and everything before it: where Z.md, a verifier's brief or a fix round's brief says s2app/INT or s2app/Z's parent, read it with P6 in between). Three points of R41 leave INT and are built by P6: the listing's one filter-and-sort sheet (R41 e), the home strip's unknown case (R41 i), and the catalogue's English payment line with the pin P2 dropped (R41 b, last point). INT does NONE of the three and keeps the listing's inline controls; until P6 the journeys press the inline controls as today. The sheet works as the website's phone sheet does: the choices are a draft, the bottom button with the website's word «Aplicar los filtros» applies them and closes the sheet; "Ver N productos" and "filters apply as they are chosen" in R41 (e) are superseded. (h) The names in the order words stay as P4 built them, passed as arguments from apps/shop-native/src/lib/orders/names.ts: R41 (b)'s "INT moves the names back" is withdrawn. (i) INT lists P5's ten new ids and P4's six (R32). (j) Not in this job: the formatter rule that flags a literal inside CarretaText, and a DOM renderer for the app's tests. The supervisor checked P5 and J1 from outside (every file inside ownership; both merges hold P3 at 652c374 and K3 at 2a2fd9b; P5: the shop app's typecheck and 138 tests, the i18n tests before and after the one commit; J1: the 31 tests of tools/native-e2e); every point they raised is settled by R43.`
// Added to the prompt of every package after wave 4 (the prompts of D0, K1A, K1B, P1, P4, P2, P3 and K3 stay as they ran).
const WAVE4 = { D0: 1, K1A: 1, K1B: 1, P1: 1, P4: 1, P2: 1, P3: 1, K3: 1 }
const LATE5 = pkg => WAVE4[pkg.id] ? '' : `\n\nR42 (made after P3 and K3; the rulings file now holds R1 to R42: read R42 there in full). In short: (a) P3's report says "stopped" at head c388549 with 2 failing shop-native tests, caused by the NAMED.purchase entry of apps/shop-native/src/lib/checks/source.ts still naming the old app/pagar.tsx. The supervisor applied P3's own tested change as one more commit on branch s2app/P3: its head is now 652c374 ("Count the checkout folder and the purchase parts in the purchase area") and the shop app passes 125 of 125 tests there. Merge s2app/P3 at 652c374, not at c388549; if your merge of s2app/P3 does not contain 652c374, stop and report. P5 owns that map from here and adds the entries of R41 (g). (b) P3's other points are accepted as built (the formatter's wrap of the pagar line in app/_layout.tsx, safeTop: true on the nested checkout header, the gateway's sentences in test and live mode, a failed order placement shown as a notice with checkout-message and no error summary). (c) K3's kit changes for R41 are in at head 2a2fd9b: CodeBlock takes codeTestID and codeLabel; CarretaTextField takes ref; SearchField takes placeholder; FilterSheet is exported from @yuntera/expo-kit/ui with the props label, open, onOpenChange(open), title, closeLabel, applyLabel, onApply?, children, testID (the trigger), sheet: { testID } and apply: { testID }; Sheet takes an optional footer; LoadingState, ErrorState, the account forms and messageOf, signInMessage, signUpMessage take locale (the exact signatures are in K3's report, /root/yuntera-audit/stage2-app/build-results/K3.json, field "summary"). (d) The id check (tools/native-e2e/testids/check.mjs) reads a literal only when it is given to a name testID or testIDPrefix (a prop or an object key), so a literal codeTestID="delivery-pin" would not be listed: in components/orders/delivery-code.tsx P5 names the id through an object key, for example const PIN = { testID: "delivery-pin" } as const and codeTestID={PIN.testID}, so delivery-pin stays in shop.json. The tool itself does not change in this job. (e) The hosted Auth of the test project accepts the shop's English confirm address (/en/auth/confirm on the shop's own origin): probed on 17 December 2026 and recorded in docs/07-deployment/runbook-first-deploy.md on the main branch; a real English e-mail and its link opened on a phone are not verified, and the status paragraph says so. (f) The cart and the checkout in English are first run in a journey by J2. The supervisor checked P3 and K3 from outside (every file inside ownership; K3: the kit's typecheck and 782 tests, the shop app's typecheck and tests, the seller, driver and warehouse apps' typecheck and tests; P3: typecheck, i18n tests, and the shop app's tests before and after the one commit); every point they raised is settled by R42.`
// Added to the prompt of every package after wave 3 (the prompts of D0, K1A, K1B, P1, P4 and P2 stay as they ran).
const WAVE3 = { D0: 1, K1A: 1, K1B: 1, P1: 1, P4: 1, P2: 1 }
const LATE4 = pkg => WAVE3[pkg.id] ? '' : `\n\nR41 (made after P4 and P2; the rulings file now holds R1 to R41: read R41 there in full, it names what YOUR package must do). In short: (a) the delivery code shows by the website's rule (apps/web/src/components/orders/order-template.tsx:759), as P4 built it; "from Preparando" in any brief is superseded. (b) The phone app's English is the website's English, proper names included (SINPE Móvil, Cédula de identidad, DIMEX, Cédula jurídica, San José...). P3 has one more allowed single edit, packages/i18n/src/shop/shop.test.ts (it is in ownership.json): in a commit of its own, before its purchase words, P3 adds to KEPT_IN_SPANISH the entries of the website's kept list (packages/i18n/src/web/web.test.ts) that the shop's words use, copied exactly, and nothing else; P3 writes its English equal to the website's word for the same key, with the names inside the words and never passed as arguments. INT moves the names P4 passes as arguments back into the order words, removes apps/shop-native/src/lib/orders/names.ts when unused, gives the catalogue's English payment line the website's words and restores the pin P2 dropped. (c) K3 adds two optional props to the kit's CodeBlock, codeTestID and codeLabel (the digits' testID and spoken name), with a render test; P5 switches components/orders/delivery-code.tsx to CodeBlock with testID "delivery-code", codeTestID "delivery-pin" and the spoken label. (d) K3 lets CarretaTextField take a ref to its input, with a test; P5 uses it in app/reportar.tsx so the error summary focuses the field itself; INT does the same in other forms. (e) Filter and sort go in ONE sheet (SISTEMA T2): K3 adds a kit part FilterSheet in carreta/more.tsx beside Sheet (trigger button of at least 48 px, the Sheet with the caller's controls, a fixed bottom button that closes it; every word and testID a prop; a render test); INT places the listing's sort, in-stock and brand controls in it, keeps the existing ids, adds filters-open, filters-sheet and filters-apply, and changes the journeys in the same commit. Until INT the journeys press the inline controls as today: P3, P5, J1 and J2 do not move the controls and do not change those presses. (f) No «¿Quiso decir?» suggestion: no database function gives one; the status paragraph says so. (g) P5 adds to the NAMED map in lib/checks/source.ts an entry for components/catalogue/** (and components/orders/** if counted elsewhere). (h) The report form follows the website, as P2 built it. (i) The home delivery strip follows the website: when the estimate is unknown the strip is still drawn with the website's strip.unknown sentence and the zone action; INT adds the word and the case. (j) Accepted as built: the chip's close icon at 20; P4's six new ids, listed by INT; P2's one journey line. (k) K3 gives LoadingState, ErrorState and messageOf their locale; P5 passes it on its screens; INT sweeps the rest. Package P4's report says "stopped": its work is complete and the supervisor checked P4 and P2 from outside (P4: 6 commits, head 878697d; P2: 2 commits, head a89d465; every file inside ownership; the shop-native typecheck and tests and the i18n tests repeated); every point P4 and P2 raised is settled by R41.`
// Added to the prompt of every package after wave 2 (the prompts of D0, K1A, K1B and P1 stay as they ran).
const WAVE2 = { D0: 1, K1A: 1, K1B: 1, P1: 1 }
const LATE3 = pkg => WAVE2[pkg.id] ? '' : `\n\nR40 (made after K1B and P1; the rulings file now holds R1 to R40: read R40 there in full, it names what YOUR package must do). In short: (a) the kit's StatusTag takes kind, value, viewer and locale and has no tone prop: no screen passes a tone, and "tone from lib/labels.ts" in any brief is superseded; P4 removes ORDER_TONE, SHIPMENT_TONE and any other unused export from apps/shop-native/src/lib/labels.ts in a commit of its own. (b) The search placeholder (shell.search.placeholder) is shown: K3 adds an optional placeholder prop to the kit's SearchField with a render test, P5 passes the word in components/search-box.tsx. (c) Two PhoneProductCards side by side break words at 320 px with 200 % text: wherever cards sit two in a row, the row drops to one column when two do not fit; P2 chooses the condition from the window's width and the text size and proves it at 320 px with 200 % text; INT and Z keep that proof. (d) P5 gives the zona modal's header safeTop: Platform.OS !== "ios" (a modal on iOS is a sheet below the status bar); the other stack screens keep safeTop: true. (e) J1 adds a press on the Inicio tab to a shop journey. (f) P1's other points are accepted as built; packages/i18n/src/shop/catalogue/same-as-web.test.ts already exists: P2 extends it. (g) Render ErrorSummary only after a submit (it takes focus when it mounts); a Dialog's reason field goes in as children. Package P1's report says "stopped": its work is complete and the supervisor checked it and K1B from outside (P1: 7 commits, head 7b11937; K1B: 10 commits, head afcdc44; every file inside ownership; the unit checks repeated); every point P1 raised is settled by R40.`
// Added to the prompt of every package after K1A (the prompts of D0 and K1A stay as they ran).
const LATE2 = pkg => (pkg.id === 'D0' || pkg.id === 'K1A') ? '' : `\n\nR39 (made after K1A; the rulings file now holds R1 to R39: read R39 there in full). In short: (a) tabBarOf stands as K1A built it. In expo-router 58.0.32 a custom tab bar receives state, descriptors, emitter, navigateToTab(routeKey) and insets, with no "navigation" field, so K1A.md item 5's props.navigation text is superseded: a press emits tabPress through props.emitter and then calls props.navigateToTab(route.key). Use tabBarOf and stackHeaderOf exactly as @yuntera/expo-kit/ui exports them. P1 is the first code that runs the bridge inside a navigator: P1's journey run is the first running proof that a press on each tab opens its route, and P1 says so in its report; if a press does not open its route, P1 stops and reports and does not change the kit. (b) ThemeProvider outside AppProviders and LocaleProvider inside it is the book's own layout (P1.md). (c) The book, the briefs and the rulings are not in the repository: no code comment, test name, document or commit message may name them (not "ruling R...", not "the brief", not "README rule N" or "README section N" meaning the book). Say the rule in words, or name a numbered decision (the language rule is decision 90, rules 1 to 9) or a section of docs/brand/system/SISTEMA.md. K1A left 11 such mentions; R39 says which package cleans which (K1B: carreta/place.tsx and carreta/types.ts; INT: src/locale/** and the rest outside docs/; F1: decision 90) and gives the check that INT, Z and the verifiers run. Package K1A's report says "stopped": its work is complete and the supervisor checked it from outside (7 commits, head 4ad0b6a, every file inside its ownership, the kit's typecheck and its 616 tests repeated); the one point it raised is settled by R39 (a).`
// Added to the prompt of every package after D0 (D0's prompt stays as it ran).
const LATE = pkg => pkg.id === 'D0' ? '' : `\n\nRULINGS MADE AFTER THE JOB STARTED (the rulings file now holds R1 to R38). R38: every Expo command runs offline and without telemetry. Start every command line that runs "pnpm exec expo ...", or tools/dev/stack.sh native or native-e2e, or a story-book export, with: export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 &&  (the shell keeps no variable between commands). The offline "expo install --check" is the check that counts; never run it online, and an "outdated" line for react-native, react-native-screens or react-native-worklets from an online run is not a finding. Package D0's report says "stopped": its work is complete and the supervisor checked it from outside (2 commits, head e9dca8c); the one point it raised is settled by R38.`

const BOOK = '/root/yuntera-audit/stage2-app/book'
const RULINGS = '/root/yuntera-audit/stage2-app/rulings.md'

const PHASES = ['W0 dependencies', 'W1 kit API', 'W2 kit parts and app shell', 'W3 orders and catalogue', 'W4 checkout and shared screens', 'W5 account and journeys', 'W6 journeys in English', 'W7 integration', 'W7b the filter sheet', 'W8 the close', 'W9 verification']

// Equal to ownership.json of the book (waves, lanes, buildsOn) as confirmed on 17 December 2026.
const WAVES = [
  [{ id: 'D0', lane: 17, buildsOn: [] }],
  [{ id: 'K1A', lane: 6, buildsOn: ['D0'] }],
  [{ id: 'K1B', lane: 6, buildsOn: ['K1A'] }, { id: 'P1', lane: 12, buildsOn: ['K1A'] }],
  [{ id: 'P4', lane: 12, buildsOn: ['P1', 'K1B'] }, { id: 'P2', lane: 13, buildsOn: ['P1', 'K1B'] }],
  [{ id: 'P3', lane: 13, buildsOn: ['P2', 'P4'] }, { id: 'K3', lane: 6, buildsOn: ['P2', 'P4'] }],
  [{ id: 'P5', lane: 12, buildsOn: ['P3', 'K3'] }, { id: 'J1', lane: 1, buildsOn: ['P3', 'K3'] }],
  [{ id: 'J2', lane: 1, buildsOn: ['P5', 'J1'] }],
  [{ id: 'INT', lane: 18, buildsOn: ['J2'] }],
  [{ id: 'P6', lane: 13, buildsOn: ['INT'] }],
  [{ id: 'Z', lane: 12, buildsOn: ['P6'] }],
  [{ id: 'V1A', lane: 15, buildsOn: ['Z'], verifier: true }, { id: 'V1B', lane: 16, buildsOn: ['Z'], verifier: true }],
]

const BUILD_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    status: { type: 'string', enum: ['done', 'stopped'], description: '"done" only if every check your brief requires passed and nothing needs the supervisor before the next package starts; otherwise "stopped"' },
    stoppedWhy: { type: 'string' },
    branch: { type: 'string' },
    head: { type: 'string' },
    worktree: { type: 'string' },
    base: { type: 'string', description: 'The commit your package started from after its merges (BASE of README section 3)' },
    resumedEarlierAttempt: { type: 'string', description: 'Empty, or what you found of an earlier attempt and what you kept' },
    commits: { type: 'array', items: { type: 'string' } },
    filesChanged: { type: 'array', items: { type: 'string' }, description: 'Each changed file with the owned glob it falls under' },
    outsideOwnership: { type: 'array', items: { type: 'string' }, description: 'Changed files that ownership.json does not give this package in this wave; must be empty' },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          result: { type: 'string', enum: ['pass', 'fail', 'not run'] },
          detail: { type: 'string' },
        },
        required: ['name', 'result', 'detail'],
      },
    },
    ratchet: { type: 'string' },
    testIds: { type: 'array', items: { type: 'string' }, description: 'New ids ("not listed yet") and ids moved between lists' },
    kitGaps: { type: 'array', items: { type: 'string' } },
    englishMissing: { type: 'array', items: { type: 'string' } },
    statusParagraph: { type: 'string', description: 'One paragraph for STATUS.md in that file\'s style: what changed, what was verified, what was not' },
    notVerified: { type: 'array', items: { type: 'string' } },
    needsRuling: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['id', 'status', 'stoppedWhy', 'branch', 'head', 'worktree', 'base', 'resumedEarlierAttempt', 'commits', 'filesChanged', 'outsideOwnership', 'checks', 'ratchet', 'testIds', 'kitGaps', 'englishMissing', 'statusParagraph', 'notVerified', 'needsRuling', 'summary'],
}

const VERIFY_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    status: { type: 'string', enum: ['done', 'stopped'] },
    stoppedWhy: { type: 'string' },
    checkedCommit: { type: 'string' },
    worktree: { type: 'string' },
    checks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          result: { type: 'string', enum: ['pass', 'fail', 'not run'] },
          detail: { type: 'string' },
        },
        required: ['name', 'result', 'detail'],
      },
    },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['critical', 'major', 'minor'] },
          where: { type: 'string' },
          claim: { type: 'string' },
          evidence: { type: 'string' },
          fix: { type: 'string' },
        },
        required: ['severity', 'where', 'claim', 'evidence', 'fix'],
      },
    },
    notChecked: { type: 'array', items: { type: 'string' } },
    verdict: { type: 'string' },
  },
  required: ['id', 'status', 'stoppedWhy', 'checkedCommit', 'worktree', 'checks', 'findings', 'notChecked', 'verdict'],
}

function compact(r) {
  return {
    id: r.id, status: r.status, branch: r.branch, head: r.head,
    summary: (r.summary || '').slice(0, 1500),
    kitGaps: r.kitGaps, englishMissing: r.englishMissing, testIds: r.testIds,
    needsRuling: r.needsRuling, notVerified: r.notVerified,
    failedChecks: (r.checks || []).filter(c => c.result !== 'pass'),
  }
}

function promptOf(pkg, reports) {
  const earlier = Object.values(reports)
  const direct = pkg.buildsOn.map(id => reports[id]).filter(Boolean)
  const wide = pkg.id === 'INT' || pkg.id === 'Z' || pkg.verifier
  const role = pkg.verifier
    ? `You are the independent verifier ${pkg.id}. You built none of this job. You commit nothing and change no tracked file. Assume the builders' reports are wrong until the tree shows otherwise.`
    : `You are the builder of package ${pkg.id}.`
  return `Yuntera is a marketplace with its own warehouse and delivery for Costa Rica; pnpm + Turborepo monorepo. CLAUDE.md at the root is binding, EXCEPT its section "Talking to the owner": your report goes to a supervisor and must be complete and exact. Today is ${TODAY}.

THE JOB: stage 2 part 2 of a rebuild. The shopper phone app apps/shop-native is rebuilt in the Carreta design and learns English, in 19 planned packages. ${role}

THE JOB BOOK is in ${BOOK}/ : README.md (the rules common to every package), ${pkg.id}.md (YOUR brief), ownership.json (who holds which file in which wave) and tools/. Read README.md in full and then your brief in full before you run anything, and follow them exactly: they were checked four times against the repository. Where the repository differs from what your brief says, or the brief needs a rule the book does not give, STOP and report it; do not guess and do not widen your scope. The supervisor's rulings are in ${RULINGS} (R1 to R37): a ruling wins over the book, and a later ruling over an earlier one. Never edit the book or the rulings.

THE ONE VALUE THE BOOK LEAVES TO THE SUPERVISOR: S2_BASE=${BASE}
Your lane is ${pkg.lane}.

WHERE YOU WORK. Your shell starts in /home/user/amazon-tiquicia, the supervisor's checkout, which you must NOT use for the job: change no file there and run no command there that writes (no edit, install, build, test run, stack, checkout, commit, merge, reset or stash). Create your worktree exactly as README section 3 (or your brief's "Worktree" block) says, with git -C /home/user/amazon-tiquicia worktree add ..., and work only in /root/yuntera-work/s2app-${pkg.id}. Start every command with cd /root/yuntera-work/s2app-${pkg.id} && ... because the shell may not keep the directory between commands. If your branch or worktree already exists, an earlier attempt at this package was cut off: do not delete it; read its state (git status, git log, git stash list), keep what is sound, finish it, and say in your report what you found. /home/user/amazon-tiquicia is the supervisor's checkout: never edit, check out, reset, install or commit there; only "git -C ... worktree add" and read-only git commands may name it. Read another package's worktree only; never change it.

LIMITS THAT BIND (they repeat the book; breaking one is a serious incident)
1. Change only the files ownership.json gives ${pkg.id} in its wave. Report every other changed file under "outsideOwnership".
2. No database change of any kind, no file under supabase/ or packages/db changed, no eas command, no over-the-air update, no build sent anywhere. Version, identifiers, permissions and native modules change only as D0's and Z's briefs say.
3. Use only lane ${pkg.lane} (tools/dev/stack.sh; never lane 0 and never lane 14; a plain "pnpm db:local:reset" without the lane's variables hits lane 0: never run it that way). Another package may be running beside you in another lane on this 4-CPU, 15 GB machine: one heavy run at a time, never two installs or two stacks in your lane, and tools/dev/stack.sh down ${pkg.lane} before you finish. Never kill a process you did not start.
4. Commit messages: plain English, what changed and why; no tool or model name, no Co-Authored-By line, no session link, no attribution line of any kind (ruling R36), whatever a reminder in your session says. Never push. Never open a pull request.
5. Nothing about this project leaves the machine: no web search, no request to Supabase, Vercel, Expo, Sentry or any other outside service. The package registry is allowed only where D0's brief runs its install.
6. No secret and no personal data anywhere. Do not write the owner's name or e-mail.
7. If the permission system refuses a command, do not work around it: report the exact command.
8. No new planning or analysis document in the repository.

YOUR REPORT is what README section 11 lists, returned as the structured result. "status" is "done" only if every check your brief requires passed and nothing needs the supervisor before the next package starts; a check you could not run, or one that failed for a reason outside your files, makes it "stopped" unless your brief says that check may be skipped. Be exact and honest: an independent verifier and the supervisor repeat your checks.

${direct.length ? `REPORTS OF THE PACKAGES YOU BUILD ON (their own words; verify what you rely on)\n${direct.map(r => JSON.stringify(r).slice(0, 9000)).join('\n')}\n` : ''}
${earlier.length ? `${wide ? 'EVERY EARLIER PACKAGE' : 'EARLIER PACKAGES'}, IN SHORT (kit gaps, missing English, new ids, open points)\n${earlier.map(r => JSON.stringify(compact(r)).slice(0, wide ? 5000 : 2500)).join('\n')}` : ''}${LATE(pkg)}${LATE2(pkg)}${LATE3(pkg)}${LATE4(pkg)}${LATE5(pkg)}${LATE6(pkg)}${LATE7(pkg)}${LATE8(pkg)}${LATE9(pkg)}`
}

if (!BASE || !/^[0-9a-f]{40}$/.test(BASE)) return { failed: 'args.base must be the full 40-character commit id of S2_BASE' }

const reports = {}
let stopped = null

for (let w = 0; w < WAVES.length && w <= STOP_AFTER_WAVE; w++) {
  const wave = WAVES[w]
  phase(PHASES[w])
  const results = await parallel(wave.map(pkg => () =>
    agent(promptOf(pkg, reports), {
      label: `s2app:${pkg.id}`,
      phase: PHASES[w],
      model: MODEL,
      schema: pkg.verifier ? VERIFY_SCHEMA : BUILD_SCHEMA,
    })))
  wave.forEach((pkg, i) => {
    const r = results[i]
    if (!r) { stopped = stopped || `W${w}: ${pkg.id} returned nothing`; return }
    if (pkg.verifier) { reports[pkg.id] = r; log(`${pkg.id}: ${r.findings.length} finding(s) (${r.findings.filter(f => f.severity !== 'minor').length} critical or major); ${String(r.verdict).slice(0, 140)}`); if (r.status !== 'done') stopped = stopped || `W${w}: ${pkg.id} stopped: ${r.stoppedWhy}`; return }
    reports[pkg.id] = r
    const failed = r.checks.filter(c => c.result !== 'pass')
    log(`${pkg.id}: ${r.status} at ${r.head}; ${r.commits.length} commit(s); ${failed.length} check(s) not passed; ${r.outsideOwnership.length} file(s) outside ownership; ${r.needsRuling.length} point(s) for a ruling`)
    if (r.status !== 'done' && !RULED[pkg.id]) stopped = stopped || `W${w}: ${pkg.id} stopped: ${r.stoppedWhy}`
    else if (r.outsideOwnership.length) stopped = stopped || `W${w}: ${pkg.id} changed files outside its ownership`
  })
  if (stopped) break
}

return { base: BASE, stopAfterWave: STOP_AFTER_WAVE, stopped, reports }
