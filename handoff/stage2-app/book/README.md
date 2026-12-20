# Job book: stage 2 part 2, the shopper phone app in Carreta, with English

Written 17 December 2026 for the supervisor and the builders. It applies the
supervisor's rulings R1-R33 (`/root/yuntera-audit/stage2-app/rulings.md`;
R26-R33 win over everything earlier, including the end of R18), every
finding of the critic (`scout/critic.md`) and every finding of the three
book checks (`book-check/round-{1,2,3}.md`). Where this book and the plan
(`scout/plan.md`) differ, this book wins. Each package has its own brief,
`<ID>.md` in this folder, which is self-contained; this README holds what is
common to all of them. `ownership.json` lists every package's files and is
the source for the package list.

Repository: `/home/user/amazon-tiquicia`. Never work in that checkout: every
builder works in its own worktree under `/root/yuntera-work/` (R20).

## 1. What the job is

Rebuild the shopper phone app `apps/shop-native` (Expo SDK 58, expo-router) in
the Carreta design, with English beside Spanish (SISTEMA 20.1 steps 4 and 4E):

- the kit parts the shop needs go into `packages/expo-kit` (shared by the four
  phone apps; seller, driver and warehouse keep their behaviour, words and look);
- every word on the shop's screens moves to `packages/i18n/src/shop/<area>/{es,en}.ts`;
- the app follows the language rule of section 6 (R6), with the mechanism in
  `packages/expo-kit/src/locale/` (R7) and only the shop turning it on;
- the shop's 8 native journeys run in Spanish and in English, without loosening
  any check (R16), plus one step for the language choice (R11);
- the close switches the app to the phone's appearance, brings the ratchet to
  0, sets English permission prompts and iOS localizations for the shop only.

Not in this job (R2): the seller's shop page and the fiscal documents (the
close's STATUS paragraph lists them as missing in the app); any new shopper
feature; any database function or migration; any change to `packages/db`;
any dependency change after D0 (R8); any `eas` command or over-the-air update
(R12). Behaviour (data, rules, database calls) stays as it is.

Who decides a screen (R3): the drawing `docs/brand/system/app-tienda.html` and
the phone column of SISTEMA section 8 (`/root/yuntera-audit/design-review/carreta-final/SISTEMA.md`,
the repository copy `docs/brand/system/SISTEMA.md`); where silent, SISTEMA 8.1;
where that is silent too, the rebuilt website (`apps/web`).

## 2. Packages, waves and lanes

Lanes by R19: D0 17; kit 6; app builders 12 and 13; journeys 1; integration
18; verifiers 15 and 16; fixers 11. Never lane 0, never lane 14. At most 2
packages that start a stack run at the same time; a reviewer who starts a
stack counts, so the supervisor's own stack runs happen only in waves with one
starter (W0, W1, W6, W7, W8, W10, W12) or between waves.

| Wave | Package (lane) | Starts a stack | Side by side with | Starts when |
|---|---|---|---|---|
| W0 | D0 version 0.2.0, then dependencies (17) | yes | nothing | the supervisor gives `S2_BASE` (R29) |
| W1 | K1A kit API commit (6) | yes | nothing | D0 done |
| W2 | K1B kit fill parts (6) | yes | P1 | K1A done |
| W2 | P1 app foundation and shell (12) | yes | K1B | K1A done |
| W3 | P4 orders (12) | yes | P2 | P1 and K1B done |
| W3 | P2 catalogue and product (13) | yes | P4 | P1 and K1B done |
| W4 | P3 cart and checkout in three steps (13) | yes | K3 | P2 and P4 done |
| W4 | K3 shared kit screens with a language parameter (6) | yes (web up) | P3 | P2 and P4 done |
| W5 | P5 account, sign-in forms, language row, and the kit's language passed in every area (12) | yes (web up) | J1 | P3 and K3 done |
| W5 | J1 journeys in two languages, measurements (1) | yes | P5 | P3 and K3 done |
| W6 | J2 account journeys in two languages, the language step (1) | yes (web up) | nothing | P5 and J1 done |
| W7 | INT integration (18) | yes (web up) | nothing | J2 done |
| W8 | Z the close (12) | yes (web up) | nothing | INT done |
| W9 | V1A whole-tree verification after the close, round 1 (15) | yes (web up) | V1B | Z done |
| W9 | V1B shopper walk in Spanish and English, light and dark, round 1 (16) | yes (web up) | V1A | Z done |
| W10 | F1 fix round 1 (11) | yes (web up) | nothing | V1A and V1B reported |
| W11 | V2A whole-tree verification, round 2 (15), **only if round 1 found a critical or major finding** | yes (web up) | V2B | F1 done |
| W11 | V2B shopper walk, round 2 (16), **same condition** | yes (web up) | V2A | F1 done |
| W12 | F2 fix round 2 (11), **same condition** | yes (web up) | nothing | V2A and V2B reported |

"Done" means: the package committed, wrote its report, and the supervisor
reviewed it. The supervisor merges nothing into main until the last fix
round is done: every package builds on the branches before it, and the
supervisor merges the last fix branch into main at the end (after its own
proof and the database tests): `s2app/F1` when round 1 found no critical
and no major finding, else `s2app/F2`.

Order (R18 as replaced at its end by R33): D0, K1A, K1B beside P1, P4
beside P2, P3 beside K3, P5 beside J1, J2, INT, Z (the close: ratchet 0,
appearance automatic, iOS languages, lists, comparison, its runs), V1A
beside V1B (they verify the tree AFTER the close, dark included, on the
web export), F1, then V2A beside V2B and F2 only if round 1 found a
critical or major finding (a severity V1A and V1B give; their briefs
define it). The fix rounds may change every file of the job (K1A's
decision in `decisions.md` included, as a single edit; the manifests and
the lockfile stay frozen, R8; section 4) and keep the
close's results (STD-close, section 8). P4 starts first among the areas because it is the
largest (1,937 lines). K3 runs beside the smallest area (P3) because it needs
the 19-journey run.

Kit gaps found by an area builder are never patched inside the app as a new
copy of a kit part. In W3 they go into the report under "kit gaps"; K3 (W4,
lane 6) fixes them, because K3 also owns `packages/expo-kit/src/carreta/**`
and `ui/**` in W4. Kit gaps found in W4 or W5 go to INT (W7). There is no
separate kit-fix package (critic m5).

**The kit's language reaches every screen in two steps.** K1A (W1) gives the
kit's date helpers a `locale` parameter, so every area builder passes the
app's language to `formatDate` and `formatDateTime` in its own wave. K3 (W4)
gives `locale` to the kit parts and helpers that write words of their own
(`ErrorState`, `LoadingState`, `ScreenErrorBoundary`, `messageOf`,
`signInMessage`, `signUpMessage`, the shared screens). P2 and P4 (W3) and P3
(W4, beside K3) cannot pass that yet. **P5 (W5) passes it in every file of
the app**: in W5 P5 owns all of `apps/shop-native/src/**`, but outside its
own area it only adds the `locale` argument or prop to those kit uses
and replaces a legacy default word an area builder left (below; nothing
else). The check is
`node /root/yuntera-audit/stage2-app/book/tools/locale-wiring.mjs`, which
must end `without locale 0` from P5 on (today it prints `uses 102, without
locale 102`: 83 kit parts and helpers without `locale`, 8 uses of the
kit's legacy default words, below, and 11 uses of core's helpers and
constants, below). INT checks it again.
**Core's helpers that take a language** (book check round 3, M2; ruling
R32): `@yuntera/core` already writes English when given `locale`, and the
shop calls six such helpers without it (`myCaseStatusWord`, `myCaseDueText`,
`myCaseNoAnswerText` in `components/case-answers.tsx:22,28,33`,
`statusWordMap` in `lib/labels.ts:32`, `checkComplaint` and
`complaintFiledText` in `app/reclamo.tsx:70,78`) and reads four Spanish-only
constants by name (`COMPLAINT_PROMISE` at `reclamo.tsx:90` and
`ayuda.tsx:130`, `REFUND_TIME` `ayuda.tsx:108`, `SERVICE_HOURS_TEXT` `:123`,
`SERVICE_DAYS_NOTE` `:124`; core has `complaintPromise`, `refundTime`,
`serviceHoursText`, `serviceDaysNote` with `{ locale }`). These need no
kit change, so the area builder passes the language in its own wave: P4
the first four, P5 the rest. `locale-wiring.mjs` counts them, and reads
only a call's own arguments (an inner `formatDate(..., locale)` does not
hide a missing outer `locale`).
**Kit default words** (book check round 2, N3): two legacy kit parts write
a Spanish word of their own that no `locale` reaches: the legacy
`TextField optional` writes «(opcional)» (`LEGACY_OPTIONAL_MARK`,
`packages/expo-kit/src/ui/fields.tsx:26-30`; 7 uses in the shop:
`(tabs)/cuenta.tsx:59`, `reportar.tsx:102,112`, `reclamo.tsx:111`,
`components/pin-picker.tsx:94`, `components/order-actions.tsx:163,241`), and
the legacy `Button` with `loading` and no `loadingLabel` writes «Un
momento…» (`LEGACY_LOADING_WORDS`, `packages/expo-kit/src/carreta/adapters.ts:54-60`;
1 use: `components/gateway-payment.tsx:239`). Each area builder replaces
them in its own files with the Carreta part and a word from the word files
(`CarretaTextField optionalMark={words.shell.form.optional}`;
`loadingLabel={words.shell.busy.oneMoment}` or a busy word of the area;
P1 adds both keys in W2, pinned to `shared.form.optional` and
`shared.busy.oneMoment`); `locale-wiring.mjs` counts them as uses without
locale, so P5 and INT see any left. `SectionHeader` (`ui/layout.tsx:151`)
writes no word («Ver todo» is in a doc comment only), and the kit's
`offline/**` and `scanner/**` Spanish defaults are not imported by the
shop. `EmptyState` and `FormMessage` write no
word of their own (every word is a prop: `packages/expo-kit/src/ui/feedback.tsx:33-55`
and `:75-97`), so they take no `locale`; the area builders pass them words
from their area files in their own wave. Plain dates need no kit change
either: core's `formatDay(value, { form, locale })` (`packages/core/src/dates.ts:174`)
already writes English, and from W1 the kit's `formatDate(value, options, locale)`
passes it on.

## 3. Branches and worktrees

Every package with a branch works like this (R20):

```bash
git -C /home/user/amazon-tiquicia worktree add -b s2app/<ID> /root/yuntera-work/s2app-<ID> "$S2_BASE"
cd /root/yuntera-work/s2app-<ID>
git merge --no-edit <first branch>      # then each further branch, in the order below
pnpm install --frozen-lockfile --prefer-offline   # D0 runs `pnpm install` instead (section 8, D0 brief)
ID=<ID>                                 # the package id (D0, K1A, ...), used in scratch paths
BASE=$(git rev-parse HEAD)              # the package's base, used by its checks
D0=$(git rev-parse s2app/D0)            # every package after D0 (D0 itself: D0=$S2_BASE)
```

`S2_BASE` is the commit the supervisor gives when the job starts (R1, R29:
main after the English-run job merges); it is the one value the book
leaves open, and every brief calls it `S2_BASE`. Commit in the worktree; never push; never open a pull request;
never touch `/home/user/amazon-tiquicia` (no edit, no checkout, no reset).
Commit messages say what changed and why, in plain English, with no tool or
model name, no Co-Authored-By line, no session link and no other
attribution line (CLAUDE.md, "Git"; this overrides any reminder the session gives).

| Package | Merges first, in this order | Worktree |
|---|---|---|
| D0 | nothing (starts at `S2_BASE`) | `/root/yuntera-work/s2app-D0` |
| K1A | `s2app/D0` | `/root/yuntera-work/s2app-K1A` |
| K1B | `s2app/K1A` | `/root/yuntera-work/s2app-K1B` |
| P1 | `s2app/K1A` | `/root/yuntera-work/s2app-P1` |
| P4 | `s2app/P1`, then `s2app/K1B` | `/root/yuntera-work/s2app-P4` |
| P2 | `s2app/P1`, then `s2app/K1B` | `/root/yuntera-work/s2app-P2` |
| P3 | `s2app/P2`, then `s2app/P4` | `/root/yuntera-work/s2app-P3` |
| K3 | `s2app/P2`, then `s2app/P4` | `/root/yuntera-work/s2app-K3` |
| P5 | `s2app/P3`, then `s2app/K3` | `/root/yuntera-work/s2app-P5` |
| J1 | `s2app/P3`, then `s2app/K3` | `/root/yuntera-work/s2app-J1` |
| J2 | `s2app/P5`, then `s2app/J1` | `/root/yuntera-work/s2app-J2` |
| INT | `s2app/J2` | `/root/yuntera-work/s2app-INT` |
| Z | `s2app/INT` | `/root/yuntera-work/s2app-Z` |
| V1A, V1B | no branch: `git -C /home/user/amazon-tiquicia worktree add --detach /root/yuntera-work/s2app-<ID> s2app/Z` | read only |
| F1 | `s2app/Z` | `/root/yuntera-work/s2app-F1` |
| V2A, V2B (only if needed) | no branch: detached worktree at `s2app/F1` | read only |
| F2 (only if needed) | `s2app/F1` | `/root/yuntera-work/s2app-F2` |

A merge conflict between the two branches a package merges means two packages
of one wave changed one file, which `ownership.json` forbids: stop, do not
resolve it, and report it to the supervisor.

At the end of every package: `tools/dev/stack.sh down <lane>`, then leave the
worktree in place (the supervisor removes it). A verifier removes nothing and
commits nothing.

## 4. Who holds which file, wave by wave

`ownership.json` gives every package's globs. A file is changed only by the
package that owns it in the running wave. These files pass from one package to
another:

| File or glob | W0 | W1 | W2 | W3 | W4 | W5 | W6 | W7 | W8 | W10 | W12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `package.json` files, `pnpm-lock.yaml` | D0 | — | — | — | — | — | — | — | — | — | — |
| `apps/shop-native/app.config.ts` | D0 (version 0.2.0, its first commit, alone, R30) | — | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/no-native-cipher.test.ts` | D0 | — | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/config.test.ts`, `resolved-config.test.ts` | D0 (only if the dependency changes them) | — | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/config.ts`, `appearance.test.ts` | — | — | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/locale/**` | D0 (`index.ts` stub) | K1A | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/format.ts`, `format.test.ts` | — | K1A (the `locale` parameter) | — | — | — | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/carreta/**`, `ui/**`, `stories/**`, `theme/**` | — | K1A | K1B | — | K3 | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/auth/**` | — | K1A (`provider.tsx` only) | — | — | K3 | — | — | INT | Z | F1 | F2 |
| `packages/expo-kit/src/account/**`, `errors.ts`, `errors.test.ts`, `offline/**` | — | — | — | — | K3 | — | — | INT | Z | F1 | F2 |
| `docs/02-architecture/decisions.md` | — | K1A (one decision appended, R28) | — | — | — | — | — | — | — | F1 (single edit: K1A's decision only, to fix an accepted finding, R33) | F2 (same, R33) |
| `tools/native-e2e/testids/expo-kit.json` | — | K1A | K1B | — | K3 | — | — | INT | Z | F1 | F2 |
| `tools/native-e2e/testids/shop.json` | — | — | P1 | P2 | P3 | P5 | — | INT (lists every id earlier packages reported as not listed yet, R32) | Z | F1 | F2 |
| `seller.json`, `driver.json`, `warehouse.json` (lists) | — | — | — | — | — | — | — | — | Z (restore after `--write`) | — | — |
| `apps/shop-native/src/components/product-tile.tsx`, `product-photo.tsx`, `rating.tsx` (new) | — | — | P1 (creates) | P2 (the card fields K1B added, and the words) | — | P5 (the kit's `locale` only) | — | INT | Z | F1 | F2 |
| `apps/shop-native/src/lib/cart.ts`, `lib/cart.test.ts`, `lib/cart-context.tsx` | — | — | P1 (the cart error keys) | — | P3 (single edits: `restoreLine` and `restore` for «Deshacer», additive only, R31) | P5 (the kit's `locale` only) | — | INT | Z | F1 | F2 |
| `apps/shop-native/src/app/pagar.tsx` (deleted) and `app/pagar/**` (new) | — | — | P1 (`pagar.tsx`) | — | P3 (deletes `pagar.tsx`, creates the three steps, R26) | P5 (the kit's `locale` only) | — | INT | Z | F1 | F2 |
| `apps/shop-native/src/**` | — | — | P1 (all) | P2 catalogue files, P4 orders files; P4 one edit in `lib/checks/shell.test.ts` (the `signInPath(` list, only if its split changes it) | P3 purchase files; P3 single edits: the pagar line of `lib/checks/shell.test.ts` and the `pagar` line of `app/_layout.tsx` (R26). K3: no app file | P5 (all: its account files and `app/ingresar.tsx`, the retry-words check of `lib/checks/shell.test.ts` (R26); elsewhere only the kit's and core's `locale`) | — | INT | Z | F1 | F2 |
| `packages/i18n/src/index.ts`, `index.test.ts` | — | — | P1 | — | K3 | — | — | INT | Z | F1 | F2 |
| `packages/i18n/src/shop/index.ts`, `shop.test.ts`, `same-as-web.ts`, `shop/shell/**` | — | — | P1 | — | — | — | — | INT | Z | F1 | F2 |
| `packages/i18n/src/shop/<area>/**` | — | — | P1 (creates all five) | P2 catalogue, P4 orders | P3 purchase | P5 account | — | INT | Z | F1 | F2 |
| `packages/i18n/src/shared/phone-kit/**` | — | — | P1 (creates, empty) | — | K3 | — | — | INT | Z | F1 | F2 |
| `packages/i18n/src/phone-stories/**` | — | — | K1B | — | K3 | — | — | INT | Z | F1 | F2 |
| `packages/i18n/src/web/web.test.ts` | — | — | P1 (one edit) | — | — | — | — | INT | Z | F1 | F2 |
| `tools/native-e2e/lib/shop.cjs`, `lib/shop/{shell,catalogue,purchase,orders,words}.cjs` | — | — | P1 (splits, creates) | P2 `catalogue.cjs`, P4 `orders.cjs` | P3 `purchase.cjs` (the step finders, R26) | J1 (all of these) | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/lib/shop/account.cjs` | — | — | P1 (creates) | — | K3 (one edit: finders only, only if needed) | P5 | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/lib/accounts.cjs` | — | — | — | — | K3 (one edit: finders only, only if needed) | — | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/journeys/shop.cjs` | — | — | — | P2 (the one edit of R4) | P3 (the checkout passage, R26) | J1 | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/journeys/shop-parity.cjs` | — | — | — | — | P3 (the checkout passage, R26) | J1 | J2 | INT | Z | F1 | F2 |
| the other 5 shop journeys (`shop-cancel-reasons`, `shop-complaint`, `shop-followups`, `shop-stopped-order`, `order-followups`) | — | — | — | — | — | J1 | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/journeys/accounts-shop.cjs` | — | — | — | — | — | — | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/lib/journeys.test.cjs`, `README.md` | — | — | P1 | — | — | J1 | J2 | INT | Z | F1 | F2 |
| `tools/native-e2e/run.mjs`, `lib/words.cjs`, `lib/words.test.cjs`, `lib/screen.cjs`, `stories/run.cjs`, `measure/**` | — | — | — | — | — | J1 | J2 | INT | Z | F1 | F2 |
| `tools/dev/stack.sh` | — | — | — | — | — | J1 | J2 | INT | Z | F1 | F2 |
| `tools/e2e/compare.mjs` | — | — | — | — | — | — | J2 | INT | — (Z only reads it, R23) | F1 | F2 |
| `tools/e2e/compare/shop-native.json` | — | — | — | — | — | — | J2 (creates it with no rows, R32) | — | Z (the rows) | F1 | F2 |
| `packages/brand/ratchet/shop-native.json` | — | — | — | — | — | — | — | — | Z (all 0) | F1 (kept at 0) | F2 (kept at 0) |
| `apps/shop-native/locales/**` (new) | — | — | — | — | — | — | — | — | Z | F1 | F2 |

The journey owner role (R16, R23) is held by J1 in W5, J2 in W6, INT in W7,
Z in W8, F1 in W10 and F2 in W12: in those waves the only builder is the
journey owner. Outside them, only two packages touch a journey file: P2's
one edit of R4 (W3, `shop.cjs:126`) and P3's two checkout passages (W4,
`shop.cjs:236-262` and `shop-parity.cjs:364-376`, ruling R26: a change of
flow only, written out in P3's brief; every id and every check stays, on
the step that now shows it). In INT, Z, F1 and F2 a journey changes only
to follow a screen change this book already approves; never a size check,
a count or a word loosened.
The node loader of the words (shop areas, `shared/kit`, `shared/phone-kit`,
`shared/{es,en}.ts`) is written once, by P1, in `tools/native-e2e/lib/shop/words.cjs`;
P5 (`lib/shop/account.cjs`) and J1 (journeys, `lib/words.cjs`) only
`require` it and never load a message file themselves.
Two helpers are touched once outside those waves: K3 (W4) may change how
`lib/accounts.cjs` and `lib/shop/account.cjs` FIND an element of the shared
kit screens it moves (never what they check), only when a Carreta part
cannot keep the role, name or testID the helper uses today (K3 brief).
J1 and J2 own no file under `apps/**` or `packages/**`: a journey failure
whose cause is in the app or the kit is not fixed by them and never by
loosening a check; they list it for INT with the journey, the step (its
`check` message), the language of the run and the screenshot path, and INT
fixes it in the owning package's way (INT brief step 3).
`tools/e2e/compare.mjs` changes only in J2, INT, F1 and F2 (R23: the journey
owner, on the close's request, which J2 carries out ahead of the close); Z
only runs it and, if it needs a change, stops and reports. J2 also creates
`tools/e2e/compare/shop-native.json` with no rows (ruling R32), so
`node tools/e2e/compare.mjs` with no app name keeps running; Z writes the
rows.
New testIDs: the owner of `shop.json` or `expo-kit.json` in a wave lists
the ids of its own files; ids another package reported as "not listed yet"
(P4's in W3, and any later) are listed by INT only (ruling R32).

No package edits `STATUS.md`, `docs/03-data/api-reference.md`, `supabase/**`
or `packages/db/**`; `docs/**` changes only by K1A's one decision (R28),
which F1 and F2 may correct to fix an accepted finding on it (single edit,
R33: the fix rounds may change every file of the job); it stays one
decision with one number. The manifests and the lockfile stay frozen after
D0 in every wave, the fix rounds included (R8). Each report carries one
paragraph for `STATUS.md`; the supervisor writes it into the record commit.

## 5. Rules common to every builder

These hold in every brief; a brief may add to them, never relax them.

1. **Scope (R2).** No new shopper feature. Behaviour stays: same data, same
   rules, same database calls. The one new read is `api.deliveryEstimate`
   (P2; `public.delivery_estimate(text, integer)` is granted to `anon` and
   `authenticated`, `supabase/migrations/20261121081400_access_control.sql:483-487`,
   `packages/db/src/api.ts:151`, contract test `packages/db/src/contract.test.ts:77-82`).
2. **Who decides a screen (R3)**, as in section 1.
3. **Product page (R4).** One button «Agregar al carrito»; «Comprar ahora» and
   `buy-now` go in P2's commit that also changes `shop.json` and the helper;
   the tab bar stays on the product page, also when a link opens it.
4. **Pin (R5).** Today's behaviour (phone location, or a Plus Code), restyled.
   No map, no map module.
5. **Words (R9).** Every word on a shop screen comes from
   `packages/i18n/src/shop/<area>/{es,en}.ts` (areas: shell, catalogue,
   purchase, orders, account), read in the app through `useWords()` of
   `apps/shop-native/src/lib/words.ts`. `en.ts` is typed `Messages<typeof es>`
   (`packages/i18n/src/messages.ts`). No message file imports anything at run
   time (only `import type`), so plain Node can `require` it; message files
   never reuse another file's words by reference (`webWords(...)` inside a
   message file is forbidden; app code may read `webWords` only in tests).
   Words that must equal the website's are pinned in the area's
   `same-as-web.test.ts` table, key to key, in both languages. Phone-only kit
   words go in `packages/i18n/src/shared/phone-kit/{es,en}.ts`.
6. **English beside Spanish (R10).** Each package writes English for every
   word it adds or moves, in the same commit. American spelling (decision 84):
   «canceled», «check the box», «email», «license», «-ize», «color»,
   «favorite», «center», «behavior».
7. **Spanish** on screen is in the _usted_ register, plain and specific: say
   what happened and what to do next. Never show an error code. A button says
   what it does.
8. **Language (R6, R7).** Section 6. Only the shop turns the mechanism on.
9. **Release limits (R12, R13).** D0's first commit sets `version: "0.2.0"`
   in `apps/shop-native/app.config.ts` and nothing else, before D0's
   dependency commit (so the version is the first change of the app, R12,
   and the dependencies stay one commit, R8). Nobody runs any `eas` command (`eas build`, `eas update`,
   `eas submit`, `eas env`, ...). No over-the-air update. Store build 0.1.0 (4)
   keeps working: no database function, migration, grant or `packages/db`
   file changes; the 29 functions it calls
   (`packages/db/src/contract.frozen-callers.test.ts:5`) keep their
   signatures. `ThemeProvider scheme="light"` from P1 until Z;
   `appearance: "automatic"` only in Z with its test change; F1 and F2,
   which run after Z (R33), keep both.
10. **Dependencies (R8).** After D0, no `package.json` and no
    `pnpm-lock.yaml` change in any package; no relative import across
    packages (`../../packages/...` or `../../../i18n/...`); import a workspace
    package by its name (`@yuntera/i18n`, `@yuntera/expo-kit/locale`).
11. **Shared kit screens (R14).** Every kit change keeps seller, driver and
    warehouse exactly as they are: a kit part used without a ThemeProvider and
    without a `locale` renders exactly as before.
12. **testIDs (R15).** Runtime ids never change, except `buy-now` (R4). A kit
    part receives ids only through a prop, or a key of a nested object, named
    exactly `testID` or `testIDPrefix` (`tools/native-e2e/testids/check.mjs`,
    `idsIn`, reads only `/\btestID(Prefix)?\b/` followed by `=` or `:` and
    the literal after it; `moreTestID=` is never read). Example:
    `more={{ testID: \`${testID}-more\` }}`, `province={{ testID: "province" }}`.
    Otherwise the shop keeps a thin wrapper that holds the exact template
    text (as `components/product-tile.tsx` does). An id may move between
    `shop.json` and `expo-kit.json` only in the commit that moves the element.
    Lists are edited by hand by their owner of the wave (section 4); new ids a
    non-owner adds print "not listed yet" and go into its report; INT lists
    them (R32). Nobody but Z runs `check.mjs --write` (it rewrites all five lists).
13. **Journeys (R16).** Journey files belong to the journey owner (section 4).
    No check is loosened: no size check (`overflow`, `boundingBox`, the 44 px
    target checks), no count, no word. Helpers are per area under
    `tools/native-e2e/lib/shop/<area>.cjs`; an area builder changes only its
    area's helper, and only how an element is found (never what a journey
    checks). One exception (ruling R26): P3 changes the two checkout passages,
    `shop.cjs:236-262` and `shop-parity.cjs:364-376`, as named single edits
    in W4, exactly as `P3.md` gives them: a change of flow only (the same
    ids, words and checks, each on the step that shows it), compared
    assertion by assertion by the verifiers.
14. **Account flows need the website (R17).** Every package that touches
    sign-in, sign-up or the password reset (P1, which rebuilds the frame of
    `app/ingresar.tsx`; K3, P5, J2, INT, F1, F2, Z and the verifiers) runs
    `tools/dev/stack.sh up <lane>` before the native export (STD-shop-web or
    STD-kit-web) and reports which branch `tools/native-e2e/journeys/accounts-shop.cjs:118`
    took (the run log says "the link, opened on the shop's website, sets the
    new password there" for the website branch, or "(through Auth: the lane's
    website is not running)" for the fallback). The fallback is a failure in
    those packages.
15. **Ratchet (R24).** The ratchet counts every `.ts`, `.tsx` and `.css` file
    under `apps/shop-native/src`, **test files included**, with the nine
    patterns of `docs/brand/system/migration.json` key `ratchet`; the
    legacy-theme pattern `\b(colors|tone|space|fontSize|lineHeight)(\.[A-Za-z]|\[)`
    also catches `fontSize.` and `lineHeight.`. In app files: colours only as
    `const c = theme.colors;` then `c.ink` (never `theme.colors.ink`, never
    `colors.`), type only through kit parts or `textOf()`, no `fontFamily`,
    no `borderWidth`, no `fontSize: <number>`, no `space[`, `space.`, `tone.`,
    `lineHeight.`, no `colors.brand` (only `ArrivalDate`, `DeliveryStrip`,
    `CodeBlock`, `RouteLine` in the kit paint `brand`), no `tint="warning"`,
    no `>{formatPrice(` (use `<Price>`), no `StyleSheet.create({` that reads
    `colors.`. A test that names those spellings writes them split, e.g.
    `new RegExp("font" + "Family")`. Every file a package rebuilds or creates
    under `apps/shop-native/src` counts 0 with
    `node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs <files>`;
    `pnpm --filter @yuntera/brand test` shows no app count rose
    (`packages/brand/ratchet/shop-native.json` is written by Z, every count
    0; F1 and F2 keep it at 0).
16. **Colours, sizes, access.** Colours from the theme (`useTheme()`), which
    is contrast-tested; status never by colour alone; every field has a
    visible label; touch targets at least 44 px (48 on primary actions per
    SISTEMA); the screen works at 390 px and 320 px with no sideways scroll.
17. **Privacy.** The delivery code shows only to the shopper. No personal data
    in logs or URLs. No secret anywhere; nothing new in `EXPO_PUBLIC_`.
    Nothing pre-selected at checkout except the shopper's own address;
    consent boxes start unticked; going back between the checkout steps
    keeps what was chosen (R26).
18. **Originality.** Everything original; no other company's name, artwork,
    copy or layout.
19. **Machine.** Use only your lane. Never two installs or two stacks in one
    lane. `tools/dev/stack.sh down <lane>` before you finish. Remove build
    output you made (`apps/*/dist`); never commit it.
20. **Planning files.** No new planning or analysis document in the
    repository. Code comments, commit messages and docs are in English.

## 6. The language rule (R6)

The website's behaviour, read in the code: `apps/web/src/lib/language.ts`
(`rememberShopperLanguage` calls `set_locale` for a signed-in shopper after a
switch and ignores a failure; `rememberAccountLanguage` reads
`myProfile().locale` at sign-in, "en" gives English and anything else Spanish,
and always rewrites the `yt_idioma` cookie), `apps/web/src/app/account-actions.ts`
(`signIn` passes `afterSignIn: rememberAccountLanguage`; `signUp` writes no
language), `packages/next-kit/src/server/actions.ts:79-135` (`afterSignIn`
runs after a right password, before the second step; a failure is logged and
does not stop the sign-in), decision 87 (`docs/02-architecture/decisions.md`,
near lines 3026-3045: a new account starts Spanish). The profile:
`supabase/migrations/20261121080100_identity.sql:15`
(`locale text not null default 'es-CR' check (locale in ('es-CR','en'))`),
`set_locale` (`20261121085100_language_and_mask.sql:104-134`, authenticated
only, accepts `es-CR` and `en`), and before migration 085100 `update_profile`
wrote `es-CR` on every save (085100 point 1, lines 14-27; `coalesce(p_locale, locale)`
at :96).

**The rule (exact):**

1. Until the shopper chooses, the app follows the phone: English when the
   phone's first preferred language (`getLocales()[0].languageCode` of
   `expo-localization`; in the web export, the browser's first language) is
   `en`, otherwise Spanish.
2. The choice in Cuenta, shown signed out and signed in, is stored on the
   phone (`appStorage` of `@yuntera/expo-kit/supabase`, key `yt_idioma`,
   value `es` or `en`), wins over the phone from then on, and survives
   signing out.
3. A choice made while signed in is also saved with `set_locale` (`en` or
   `es-CR`); a failure is not shown, as with the website's
   `rememberShopperLanguage`.
4. After each sign-in made in the app (password, the second step, or a
   sign-up that opens a session; not a session restored at launch), the app
   reads `my_profile.locale` once, as decision 87 does: `en` switches the app
   to English and stores that choice; `es-CR` changes nothing.
5. The profile cannot tell an account that never chose from one that chose
   Spanish: every profile starts as `es-CR`, `update_profile` wrote `es-CR` on
   every save before migration 085100, and no column records a choice.
6. So `es-CR` is never applied over the phone's language or the stored
   choice, and an account that never chose cannot switch an English phone to
   Spanish; this is the one difference from the website, whose sign-in always
   rewrites its cookie from the profile.
7. Sign-up writes no language, as on the website.
8. No migration.
9. **Order between rules 2 and 4.** Rule 4 runs after a sign-in and wins over
   a choice stored while signed out, as the website's sign-in rewrites its
   `yt_idioma` cookie from the profile (`rememberAccountLanguage`) whatever
   the visitor chose before. It can only turn Spanish into English, never
   English into Spanish (rule 6). Example: signed out, the shopper chooses
   Spanish on an English phone; signing in with a profile that says `en`
   turns the app English and stores `en`. This follows R6 ("sign-in follows
   the website"); ruling R28 accepts it.

Both consequences are accepted (ruling R28): (a) a shopper who chose
Spanish on the website and signs in on an English phone sees English until
choosing Spanish in Cuenta; (b) a profile `en` read at sign-in wins over a
Spanish choice made on the phone while signed out (rule 9). K1A records
the whole rule, with both consequences, as a new decision in
`docs/02-architecture/decisions.md` with the next free number (R28; 88 at
`838150b`).

**The answer R6 asks for, in one paragraph.** On first open the app follows
the phone's first language (English if it is English, otherwise Spanish). A
choice in Cuenta (signed out or signed in) is stored on the phone and wins
from then on; signed in, it is also saved with `set_locale`. After a sign-in
made in the app, the app reads `my_profile.locale` once: `en` switches the app
to English and stores it; `es-CR` changes nothing. `my_profile.locale` holds
`es-CR` for an account that never chose (the column's default,
`identity.sql:15`, and every profile save before migration 085100 wrote
`es-CR`), so the profile cannot tell "never chose" from "chose Spanish"; the
smallest rule that needs no migration is therefore never to apply `es-CR`,
so an account that never chose never switches an English phone to Spanish.
Sign-up writes no language. No migration.

Where it lives (R7): `packages/expo-kit/src/locale/` (K1A), exported as
`@yuntera/expo-kit/locale`; only `apps/shop-native` mounts `LocaleProvider`
(P1). The other three phone apps import nothing from it.

## 7. Choices this book makes, so no two builders differ

1. **Checkout (T4): three stack steps (option B, ruling R26).** A nested
   stack `app/pagar/_layout.tsx` holds `/pagar` (step 1 «Dirección»),
   `/pagar/pago` (step 2 «Pago») and `/pagar/revisar` (step 3 «Revisar y
   confirmar»), each with the kit's route line 1-3 (`checkout-route`, the
   current step ringed) under its header. The root `Stack.Screen
   name="pagar"` keeps its title and gets `headerShown: false` (P3's single
   edit of `app/_layout.tsx`); the nested layout draws the step headers.
   `app/pagar.tsx` is deleted. Nothing is pre-selected except the
   shopper's own address; consent boxes start unticked; going back keeps
   what was chosen; the last step shows the full summary above the one
   confirm button `checkout-confirm`. P3 owns `app/pagar/**`, the pagar
   line of `shell.test.ts` and of `purchase.test.ts`, and the two journey
   passages `shop.cjs:236-262` and `shop-parity.cjs:364-376` as named
   single edits that change the flow only; `tools/native-e2e/lib/shop/purchase.cjs`
   gets the step finders. `P3.md` quotes the old passages exactly and gives
   the new ones and the rule; the verifiers compare them assertion by
   assertion.
2. **Tab bar.** `(tabs)/_layout.tsx` draws the kit `TabBar` through the
   router bridge of K1A. `apps/shop-native/src/components/shell/tab-bar.tsx`
   (`ShellTabBar`, P1) draws the same five tabs on two stack screens, as the
   drawing shows: the product page (`p/[slug]`, Inicio current) and the order
   page (`pedidos/[numero]`, Cuenta current). The order page keeps its tab bar (ruling R27). No other stack screen gets a
   tab bar. `ShellTabBar` renders nothing unless its screen has focus
   (`useIsFocused()` of `expo-router`), so a screen kept behind never adds a
   second bar. Each tab is a `role="tab"` element whose name starts with the
   tab's word (`tools/native-e2e/lib/screen.cjs:59` finds tabs by
   `^<word>`), the current one `aria-selected`. Exactly, for both bars (the
   kit's `TabBar`, `packages/expo-kit/src/carreta/frame.tsx:168-243`, does
   this already):
   - the tablist's name is `shell.tabs.label`, «Secciones» / «Sections»
     (equal to `t(locale).shell.sections` of `packages/i18n/src/shared/{es,en}.ts`,
     pinned in shell's `same-as-web.test.ts`); it is `TabBar`'s required
     `label` prop;
   - each tab's visible word is `label` (`shell.tabs.{home,categories,search,cart,account}`);
   - the cart tab, when the cart holds units, gets
     `badge: { count: units, label: shell.tabs.cartCount(units) }`, where
     `cartCount(n)` is «1 producto» / «2 productos» («1 item» / «2 items»),
     pinned equal to the website's `web.shell.header.cartCount(n)`
     (`packages/i18n/src/web/shell/es.ts:37`, `en.ts:26`; number and noun
     joined by U+00A0); `TabBar` itself composes the tab's name as
     `` `${label}, ${badge.label}` `` (`frame.tsx:213`), so the name is
     «Carrito, 2 productos» and no other code builds it (today's
     `tabBarAccessibilityLabel` of `(tabs)/_layout.tsx` goes, with its
     ordinary space);
   - no badge when the cart is empty (name «Carrito»).
3. **Back control.** Every stack header is the kit `StackHeader` through the
   K1A bridge. Its back control is `role="button"` named
   `back.accessibilityLabel` on every platform, «Volver a {título anterior}»
   (`shell.header.backTo(title)`); a screen opened by link has Inicio as the
   previous title (`unstable_settings.initialRouteName = "(tabs)"`, kept).
   `tools/native-e2e/lib/shop.cjs:17` (`button(page, "Volver a Inicio")`)
   keeps working.
4. **Zone** stays a route modal: `Stack.Screen name="zona"` keeps
   `presentation: "modal"` in `app/_layout.tsx` (critic M2 point 4, by rule).
5. **Sign-in forms.** P1 rebuilds only the frame of `app/ingresar.tsx`
   (header, lockup, the notices around the forms). The forms
   (`packages/expo-kit/src/auth/forms.tsx`, `account/screens.tsx`) are K3's;
   P5 composes them with the app's language (critic M1).
6. **Kit names.** New kit parts: `QuantityStepper`, `Select`,
   `DistrictPicker`, `PinPicker`, `SearchField`, `ProductPhotoPlaceholder`,
   `stackHeaderOf`, `tabBarOf` (K1A); `CarretaText`, `CarretaScreen`,
   `ArrivalDate`, `DeliveryStrip`, `ErrorSummary`, `Dialog`, `Disclosure`,
   `Skeleton` (K1B). The old `Text` and `Screen` of `ui/` keep their names.
   All are exported from `@yuntera/expo-kit/ui`, except the locale module
   (`@yuntera/expo-kit/locale`) and the bridges (`@yuntera/expo-kit/ui` as
   well, from `carreta/router.tsx`).
7. **The pin picker** stays free of `expo-location` in the kit: the kit
   `PinPicker` takes `locate: () => Promise<PinFix>`; the shop's
   `apps/shop-native/src/lib/locate.ts` (P1) calls `expo-location` as
   `components/pin-picker.tsx` does today.
8. **Photos and the product card.** The kit draws no remote image (it has
   no `expo-image`). The shop's `components/product-photo.tsx` (P1 creates
   it in W2, P2 holds it in W3) renders `expo-image` or the kit's
   `ProductPhotoPlaceholder`, and is passed as `image` to
   `PhoneProductCard`. `components/product-tile.tsx` (same owners) draws
   the card: P1 with today's fields in W2; P2 in W3 with the props K1B adds
   beside P1 (`stamp`, `unitPrice`, `soldOut`) and the words
   `catalogue.card.*`, pinned to `web.shell.card.*`. Both files change
   additively only, because P4 (W3) and P3 (W4) import `ProductPhoto`.
9. **Language row.** In Cuenta, signed out and signed in: a section
   `testID="language-choice"` titled «Idioma» / «Language» with the hint of
   the website (`webWords(locale).shell.language.choiceHint`), two choices
   «Español» (`testID="language-es"`) and «English» (`testID="language-en"`),
   each written in its own language; the one in use is marked in words
   («(el que usa ahora)» / «(the one you are using)»: the website's
   `web.shell.language.current`, `packages/i18n/src/web/shell/es.ts:196` and
   `en.ts:145`, as `apps/web/src/components/shell/language-choice.tsx` shows
   it). Pressing the other one calls `setLocale` of the kit. Words in
   `account.language.{title,hint,spanish,english,current}`, pinned equal to
   `web.shell.language.{choiceTitle,choiceHint,spanish,english,current}`
   (the `language` blocks at `web/shell/es.ts:183-197` and `en.ts:136-146`)
   in `account/same-as-web.test.ts`.
10. **Order not found (R22, decision 78).** The order page's not-found title,
    body and button equal the website's `orders.notFound.orderTitle` «No
    encontramos ese pedido en su cuenta», `orderBody`, `toOrders`
    (`packages/i18n/src/web/orders/es.ts:547-553`); today the app says «No
    encontramos ese pedido» (`apps/shop-native/src/app/pedidos/[numero].tsx:221`).
    P4 pins them.
11. **Rating words (decision 83, ruling R32)** on the product page:
    `catalogue.rating.value(score)` «4,5 de 5», `catalogue.rating.count(n)`
    «(2 reseñas)» and `catalogue.rating.none` «Sin reseñas todavía» equal
    the website's `web.shell.card.{ratingValue,ratingCount,noReviews}`
    (`packages/i18n/src/web/shell/es.ts:128-130`, `en.ts:95-96`), the score
    written by core's `formatNumber(score, { locale, maxDecimals: 1 })`, the
    decorative stars beside them hidden from assistive technology. Not
    `reviewScore` nor `reviewsOutOf`. P2 pins them.
12. **Words of the moved shell controls.** The kit's `QuantityStepper`,
    `Select`, `DistrictPicker` and `PinPicker` take their words as props
    (K1A). Their words live in `shell.controls.*` (P1, W2), because the
    controls serve three areas (catalogue: product and filters; purchase:
    cart; account: zone and new address); P2, P3 and P5 read them and never
    copy them. The full list is in P1's brief (commit 3, table B).
13. **Cart errors and the not-found words** belong to the shell too (P1,
    W2). `lib/cart.ts:57` «Elija una cantidad válida.» and `:61` «Su carrito
    está lleno. Complete este pedido antes de agregar más productos.» become
    keys: `addToCart` returns `{ error: "invalidQuantity" | "cartFull" }`, and
    the cart provider (`lib/cart-context.tsx:86-87`, inside `LocaleProvider`)
    returns `wordsFor(locale).shell.cart[error]`, so `add()` keeps returning
    the sentence to show. Keys `shell.cart.{invalidQuantity,cartFull}`, pinned
    equal to the website's `web.catalogue.actions.{invalidQuantity,cartFull}`
    (`packages/i18n/src/web/catalogue/es.ts:296-298`, `en.ts:237-239`).
    `lib/wording.ts` (its only export is `NOT_FOUND`) is deleted; its words
    become `shell.notFound.{title,body,action}`, pinned equal to
    `web.shell.states.{notFoundTitle,notFoundBody,goHome}`
    (`web/shell/es.ts:100-102`, `en.ts:75-77`). P1 switches both readers in
    W2: `app/+not-found.tsx` and `app/p/[slug].tsx:32,294-301` (P1 owns the
    whole app in W2), so P2 finds `useWords().shell.notFound` already in
    place and never needs `lib/wording.ts`.

## 8. Standard checks

Every brief names the blocks it runs. Run them from the worktree root, with
`LANE`, `BASE` and `D0` set as in section 3. Every block must pass; a block
that cannot run on this machine is reported as "not run" with the reason,
never as passed. Measured earlier: the 19 native journeys take about 10
minutes, four exports 76 s, the story runs 106 s.

**STD-start** (first thing, every builder):

```bash
git status --short                      # must print nothing
git log --oneline -1                    # record in the report
pnpm install --frozen-lockfile --prefer-offline
ls apps/shop-native/node_modules/@yuntera   # must list brand core db expo-kit i18n
```

**STD-base**:

```bash
pnpm lint && pnpm typecheck && pnpm test
git diff --quiet "$D0" -- pnpm-lock.yaml '**/package.json' && echo "no dependency change"
git diff --stat "$BASE" -- supabase packages/db     # must print nothing
```

and the cross-package path check against a baseline (19 such lines exist at
`838150b`: tests that read another package's files by path, and next-kit's
own imports; only a NEW import across packages is a failure, R8):

```bash
REL='\.\./\.\./(\.\./)?(packages|i18n|expo-kit|core|db|brand)/'
SCR=/root/yuntera-work/s2app-$ID-scratch; mkdir -p "$SCR"     # ID = your package id
git grep -E "$REL" "$BASE" -- 'apps/*.ts' 'apps/*.tsx' 'packages/*.ts' 'packages/*.tsx' | sed "s/^$BASE://" | sort > "$SCR/rel.before"
git grep --untracked -E "$REL" -- 'apps/*.ts' 'apps/*.tsx' 'packages/*.ts' 'packages/*.tsx' | sort > "$SCR/rel.after"
comm -13 "$SCR/rel.before" "$SCR/rel.after"          # new lines: list them in the report
comm -13 "$SCR/rel.before" "$SCR/rel.after" | rg "(\bfrom\s+[\"']|\bimport\s*\(|\brequire\s*\()"   # must print nothing
```

A new line that only READS a file by path in a test (for example
`readFileSync(join(__dirname, "../../../../packages/..."))` in
`apps/shop-native/src/lib/checks/*.test.ts`, as `kept-reads.test.ts:88` and
`wording.test.ts:27-32` do today) is allowed and listed; a new `import`,
`import(` or `require(` across packages is a failure.

**STD-locale** (P5 and every package after it; before P5 it only lists):

```bash
node /root/yuntera-audit/stage2-app/book/tools/locale-wiring.mjs   # from P5 on: last line "uses N, without locale 0"
```

It lists every `<ErrorState>`, `<LoadingState>`, `<ScreenErrorBoundary>`
without a `locale=` prop, every `messageOf(`, `signInMessage(`,
`signUpMessage(`, `formatDate(`, `formatDateTime(` call without an argument
named `locale`, every bare re-export of `ScreenErrorBoundary`, and the
kit's legacy default words (section 2): every legacy `<TextField ...
optional>`, every legacy `<Button ... loading=...>` without `loadingLabel=`,
every use of `LEGACY_OPTIONAL_MARK` or `LEGACY_LOADING_WORDS`, and core's
helpers that take a language (section 2: `myCaseStatusWord`,
`myCaseDueText`, `myCaseNoAnswerText`, `checkComplaint`,
`complaintFiledText`, `statusWordMap`; only a call's own arguments count)
and every use of the constants `COMPLAINT_PROMISE`, `REFUND_TIME`,
`SERVICE_DAYS_NOTE`, `SERVICE_HOURS_TEXT` outside an import, in
`apps/shop-native/src` (tests skipped). At `838150b` it prints 102 lines
and `uses 102, without locale 102` (83 kit + 8 legacy + 6 core calls + 5
constant uses; book check round 3 M2). Before P5, each area builder
runs it to see that no `formatDate`/`formatDateTime` line and no legacy
default-word line of its own files is left. The variable that holds the app's language
is always called `locale` (`const { locale } = useLocale();`).

**STD-ids**:

```bash
node tools/native-e2e/testids/check.mjs          # exit 0; copy every "not listed yet" line into the report
pnpm --filter @yuntera/native-e2e test
```

**STD-ratchet** (the files the package created or rebuilt under `apps/shop-native/src`):

```bash
node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs <the package's app files and folders, each in single quotes>
pnpm --filter @yuntera/brand test
```

`ratchet-of.mjs` prints one line per file and pattern that counts above 0,
then one last line `files N, total T`, and exits 1 when T is above 0. Over
the files the brief says it rebuilds or creates, it must print only
`files N, total 0`. Quote every path that holds `(` or `[` (for example
`'apps/shop-native/src/app/(tabs)/carrito.tsx'`,
`'apps/shop-native/src/app/pedidos/[numero].tsx'`): unquoted, bash stops
with a syntax error at `(`. A file changed only to follow an import (named in the brief) may
keep its count but must not rise. To compare, write the old copy outside the
worktree and count both:

```bash
mkdir -p /root/yuntera-work/s2app-<ID>-scratch
git show "$BASE":<file> > /root/yuntera-work/s2app-<ID>-scratch/old.tsx
node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs /root/yuntera-work/s2app-<ID>-scratch/old.tsx <file>
```

(run from the worktree root, which holds `docs/brand/system/migration.json`).

**STD-i18n**:

```bash
pnpm --filter @yuntera/i18n test
```

**STD-bundle-shop** (the CI native job, `.github/workflows/ci.yml:184-248`, for the shop):

```bash
(cd apps/shop-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && pnpm exec expo config --type public --json >/dev/null && pnpm exec expo install --check)
(cd apps/shop-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && EXPO_PUBLIC_SUPABASE_URL=https://example.invalid EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_only pnpm exec expo export --platform ios --platform android --output-dir dist)
node packages/expo-kit/scripts/scan-bundles.mjs apps/shop-native/dist
rm -rf apps/shop-native/dist
```

**STD-bundle-all** (the same for the four phone apps):

```bash
for app in shop seller driver warehouse; do
  (cd apps/$app-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && pnpm exec expo config --type public --json >/dev/null && pnpm exec expo install --check) || exit 1
  (cd apps/$app-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && EXPO_PUBLIC_SUPABASE_URL=https://example.invalid EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_only pnpm exec expo export --platform ios --platform android --output-dir dist) || exit 1
done
node packages/expo-kit/scripts/scan-bundles.mjs apps/shop-native/dist apps/seller-native/dist apps/driver-native/dist apps/warehouse-native/dist
rm -rf apps/*-native/dist
```

**STD-shop** (lane `$LANE`; the 8 journeys that open the shop, `order-followups` also opens the warehouse):

```bash
tools/dev/stack.sh native "$LANE" shop warehouse
tools/dev/stack.sh native-e2e "$LANE" shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
tools/dev/stack.sh down "$LANE"
```

**STD-shop-web** (R17; `up` must come first, because it stops everything in
the lane and starts the API, the four web apps and the workers):

```bash
tools/dev/stack.sh up "$LANE"
tools/dev/stack.sh native "$LANE" shop warehouse
tools/dev/stack.sh native-e2e "$LANE" shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups 2>&1 | tee /root/yuntera-work/s2app-<ID>-shop.log
rg -n "sets the new password there|lane's website is not running" /root/yuntera-work/s2app-<ID>-shop.log   # report which line printed
tools/dev/stack.sh down "$LANE"
```

**STD-shop-en** (after STD-shop-web's `native-e2e` line and before its
`down`, in the same block; J1 runs it to
LIST where each journey stops, J2 and every package after J2 must pass it;
`check()` throws, so a journey stops at its first failure):

```bash
NATIVE_LOCALE=en tools/dev/stack.sh native-e2e "$LANE" shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
```

**STD-kit** (the kit is shared by the four phone apps: all 19 native journeys and the story runs):

```bash
tools/dev/stack.sh native "$LANE"
tools/dev/stack.sh native-e2e "$LANE"
EXPO_PUBLIC_YUNTERA_STORIES=1 tools/dev/stack.sh native "$LANE"
eval "$(tools/dev/stack.sh env "$LANE")"
node tools/native-e2e/stories/run.cjs
tools/dev/stack.sh native "$LANE"
node tools/native-e2e/stories/off.cjs
tools/dev/stack.sh down "$LANE"
```

**STD-kit-web**: `tools/dev/stack.sh up "$LANE"` first, then STD-kit, and the
`accounts-shop` branch report as in STD-shop-web (tee the `native-e2e` output
to `/root/yuntera-work/s2app-<ID>-kit.log`).

**STD-journeys-unchanged** (every package that is not the journey owner):

```bash
git diff --stat "$BASE" -- tools/native-e2e/journeys tools/native-e2e/run.mjs tools/native-e2e/serve.mjs   # must print nothing (P2: only shop.cjs, one line; P3: only shop.cjs and shop-parity.cjs, the two R26 passages)
```

**STD-sizes** (the journey owner):

```bash
git diff "$BASE" -- tools/native-e2e/journeys | rg -n '^[-+].*(overflow|boundingBox|>= ?44|=== ?5|=== ?0|\.toBe\()'
```

Every line it prints is listed in the report with the reason; a changed size
check is never allowed. Since ruling R26, P3's two checkout passages
(`shop.cjs:236-262`, `shop-parity.cjs:364-376`) are changed as `P3.md`
gives them: they print here and are listed with "R26", and no size check
in them changes.

**STD-close** (Z, the verifiers and the fix rounds, on the tree after Z;
ruling R33; `$LANE` is the package's lane). Each line must hold:

```bash
node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs apps/shop-native/src   # one line only: files N, total 0
pnpm --filter @yuntera/brand test                                                     # passes; every count in packages/brand/ratchet/shop-native.json is 0
rg -n 'appearance:\s*"automatic"' apps/shop-native/app.config.ts                       # one line
rg -n 'scheme="light"' apps/shop-native/src/app/_layout.tsx                            # nothing
(cd apps/shop-native && export EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 && pnpm exec expo config --type introspect --json) > /root/yuntera-work/s2app-<ID>-introspect.json
node -e 'const c=require("/root/yuntera-work/s2app-<ID>-introspect.json");console.log(c.ios.infoPlist.CFBundleLocalizations,c.ios.infoPlist.UIUserInterfaceStyle)'   # [ "es", "en" ] Automatic
node tools/native-e2e/testids/check.mjs                                               # exit 0
git diff --stat "$S2_BASE" -- tools/native-e2e/testids/seller.json tools/native-e2e/testids/driver.json tools/native-e2e/testids/warehouse.json   # nothing
```

then the runs, as ONE block in this order (it holds STD-shop-web and
STD-shop-en; the lane goes `down` only at its end; every line must pass):

```bash
set -o pipefail   # so the tee'd journey run still fails the block
tools/dev/stack.sh up "$LANE"
tools/dev/stack.sh native "$LANE" shop warehouse
tools/dev/stack.sh native-e2e "$LANE" shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups 2>&1 | tee /root/yuntera-work/s2app-<ID>-shop.log
rg -n "sets the new password there|lane's website is not running" /root/yuntera-work/s2app-<ID>-shop.log   # report which line printed
NATIVE_LOCALE=en tools/dev/stack.sh native-e2e "$LANE" shop shop-cancel-reasons shop-complaint shop-followups shop-parity shop-stopped-order accounts-shop order-followups
tools/dev/stack.sh native "$LANE" shop
eval "$(tools/dev/stack.sh env "$LANE")"
node tools/native-e2e/measure/app.cjs                                                 # passes, light and dark
node tools/e2e/compare.mjs shop-native --shots .lane/$LANE/native-screenshots         # passes
node tools/e2e/compare.mjs shop-native --shots .lane/$LANE/native-screenshots-en      # passes
tools/dev/stack.sh down "$LANE"
```

## 9. What cannot be verified on this machine

Report these as "not verified" (never as working), in each package that
touches them and in the STATUS paragraph (Z writes it; F1 and F2 complete
it):

- anything on a real phone: dark appearance through
  `userInterfaceStyle: automatic` (R13), status bar colours, safe areas (the
  web export's insets are 0), Android ripple and edge-to-edge in dark, the
  tab label cap at 1.6x with `adjustsFontSizeToFit`, the Carreta fonts on a
  device, VoiceOver, TalkBack, the largest text size;
- `expo-localization` on a phone (the web export reads the browser's
  language; a phone's language list is not seen here);
- English iOS permission prompts and `CFBundleLocalizations` as iOS shows
  them (`expo config --type introspect` shows only the generated values; R25:
  they reach phones with 0.2.0);
- that store build 0.1.0 (4) keeps working on a phone after the merge (only
  the contract tests against the merged database run here, by the
  supervisor);
- the payment gateway's hosted page in English; push notifications (not
  built); store listings;
- that expo-updates checks on launch for this build;
- the haptic and location native modules (location: the web export's
  geolocation only);
- that the hosted Supabase Auth redirect allow list accepts the English
  reset link `<website>/en/auth/confirm` (K3's `resetLinkFor(website, "en")`):
  locally the lane's Auth is configured by the repository and the journeys
  check the link it sends, but the hosted project's list is the owner's
  setting; report it as not verified (P5, J2, Z, and in Z's STATUS
  paragraph), and name the setting the owner must check.

## 10. Estimates (ESTIMATES, re-based by R21)

Basis: the website job cost 8.4 million tokens (given) for 16,078 non-test
lines of `apps/web/src` and `packages/i18n/src/web` (critic m1: 12,622 +
3,456), about **522 tokens per line, all in** (build, review, fixes, runs).
Each package below is its owned lines times 0.522k, adjusted for what differs
(noted). All figures are estimates.

| Package | Lines it owns or writes | Lines x 0.522k | ESTIMATE (k tokens) | Adjustment |
|---|---|---|---|---|
| D0 | 1 version line; 3 manifests, 1 test, 1 stub | — | 130 | two commits, one install, four bundle exports, one 19-journey run |
| K1A | ~1,140 (496 moved, locale ~300, bridges ~200, types, the date helpers' `locale` ~40) | 595 | 620 | 19-journey and story runs |
| K1B | ~1,300 new parts and stories | 679 | 700 | 19-journey and story runs |
| P1 | 1,685 touched (critic m1) + words (incl. controls, cart errors, not-found), checks, helpers | 880 | 900 | split work is mechanical; STD-shop-web runs (R17) |
| P2 | 1,680 + `product-tile.tsx`, `product-photo.tsx` (~150) | 955 | 780 | kit parts exist; no server code as on the website; the card fields and words (round 2, +30) |
| P4 | 1,937 | 1,011 | 1,000 | three splits; largest area |
| P3 | 778 + `restoreLine`/`restore` (~40) + the nested stack and two journey passages | 427 | 550 | checkout as three stack steps (option B, R26: +80); the undo of «Quitar» (R31, +20) |
| K3 | 3,240 non-test (4,826 with tests) | 1,691 | 720 | mostly words moving; logic unchanged; 19-journey runs; helper finders if needed |
| P5 | 1,083 + `ingresar` 119 + the `locale` argument at 83 uses in 23 files + the root crash screen | 627 + ~45 | 770 | language row and forms composed from K3; the wiring is one argument per use; the crash screen reads the phone and the stored choice (round 2, +10) |
| J1 | 2,258 (7 journeys) + 1,258 libs and stories | 1,835 | 440 | edits only literal lines (about 100) and helpers; the English pass moves to J2 |
| J2 | 393 + 325 + compare.mjs + the empty `compare/shop-native.json` | 375 | 320 | the R11 step; the English pass of all 8 journeys |
| INT | whole tree, fixes only | — | 350 | website: integrate + fix-integration |
| Z | close (W8, before the verifiers, R33) | — | 550 | two 8-journey runs, measurement, config, lists, comparison rows |
| V1A, V1B | read only, the tree after Z | — | 125 each (250) | website: verify packages |
| F1 | fixes of round 1, STD-close again | — | 300 | reruns STD-close on its tree (R33) |
| V2A, V2B (only if round 1 found a critical or major finding) | read only | — | 125 each (250) | |
| F2 (only if round 1 found a critical or major finding) | fixes of round 2, STD-close again | — | 250 | |
| **Total with the second round** | | | **8,880** | range 7.5M to 10.4M |
| **Total without the second round** | | | **8,380** | range 7.1M to 9.8M |

The critic's figure was 6.9M (range 6.0-8.0M); this book is higher because the
kit's API and fill are two packages, P4 is re-based on its 1,937 lines at the
website's rate, and the journeys are two packages. Round 1 of the book check
added 220k: P5 passes the kit's language in every area (83 uses), P1 runs the
website-up journeys and moves the controls', cart and not-found words, K1A
adds the date helpers' language, J2 takes the whole English pass. Round 2
added 60k: P2 takes the product card, P3 the undo of «Quitar», P5 the
root crash screen in the app's language. Round 3 and rulings R26-R33 added
180k: P3 builds the three checkout steps and changes the two journey
passages (+80), and F1 and F2 rerun STD-close because the close now comes
before the verifiers (+50 each). `ownership.json` holds both totals
(`totalEstimateTokensK` 8,880; `totalWithoutSecondRoundK` 8,380).

## 11. What every report holds

Each package writes its report as its final message to the supervisor (no
report file in the repository):

1. the branch, the commits (`git log --oneline "$BASE"..HEAD`) and the files
   changed (`git diff --stat "$BASE"`), each matched to its owned glob;
2. each check block run, with its result (pass, fail, or not run and why);
   the `accounts-shop` branch line where R17 applies;
3. the ratchet counts of `ratchet-of.mjs` for its files;
4. new testIDs ("not listed yet" lines) and ids moved between lists;
5. kit gaps found (for K3 or INT), and English keys still missing;
6. one paragraph for `STATUS.md`, in the file's style: what the package
   changed, what was verified, what was not;
7. what could not be verified on this machine (section 9 items that apply);
8. anything the supervisor must rule on.

## 12. Open points for the supervisor

Rulings R26-R33 settled every earlier point; what they ruled is written into
sections 2 to 10 and the briefs as plain statements (checkout option B,
R26; the order page's tab bar, R27; the language rule's two consequences,
R28; the version as D0's first commit, R30; the undo of «Quitar», R31; the
close before the verifiers, R33). One value is left:

1. **`S2_BASE`** (R1, R29): the commit after the English-run job merges.
   The supervisor gives it at the start, before D0; every brief, check block
   and script calls it `S2_BASE`. K1A's decision number (the next free
   number in `docs/02-architecture/decisions.md`, 88 at `838150b`) is read
   on that commit.
