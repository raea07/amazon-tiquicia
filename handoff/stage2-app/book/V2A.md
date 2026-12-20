# V2A: whole-tree verification, round 2

Wave W11, lane 15, starts a stack with the website up. Side by side with
V2B (lane 16). Owns no file and commits nothing. Read `README.md`
sections 1 to 9 first: you check the tree against them.

**Runs only if round 1 found a critical or major finding** (ruling R33:
the supervisor decides from V1A's and V1B's reports). Otherwise this
package does not run and the supervisor merges `s2app/F1`.

## Goal

An outside check of the FINAL tree at `s2app/F1`, done by someone who built
none of it: does the tree, AFTER the close (ruling R33: Z ran before you),
do what this book and the rulings R1-R33 say, and do all checks pass,
including the close's own results (ratchet 0, appearance automatic, dark
on the web export, the English runs, the lists, iOS languages, the
comparison)? Also re-check every finding of round 1 (V1A's report, from the supervisor) and say for each: fixed, not fixed, or made worse.

## Worktree

```bash
git -C /home/user/amazon-tiquicia worktree add --detach /root/yuntera-work/s2app-V2A s2app/F1
cd /root/yuntera-work/s2app-V2A
pnpm install --frozen-lockfile --prefer-offline
LANE=15
S2_BASE=<the commit the supervisor gave the job (R29)>
D0=$(git rev-parse s2app/D0)
BASE=$S2_BASE
```

Never commit, never edit a tracked file, never push. Logs and notes go
under `/root/yuntera-work/s2app-V2A-notes/`.

## Files

Owns: nothing. Creates: nothing in the repository. Allowed single edits:
none. May read everything.

## Steps

1. Run, and record each result: STD-base, STD-i18n, STD-ids,
   STD-locale (`without locale 0`), STD-bundle-all, STD-kit-web with
   `LANE=15`, then STD-close with `LANE=15` (README section 8: the eight
   shop journeys in Spanish and English, the measurement in light and
   dark, the comparison in both languages, the ratchet, the appearance,
   the introspect values, the lists). Any failure of STD-close is a
   critical finding (step 3: an STD block that fails), the measurement
   included: anything `measure/app.cjs` still prints (a target under 44 px,
   an axe finding, a sideways scroll; J1 recorded them, INT had to fix
   them, book check round 3 m9, ruling R32) makes STD-close fail, so it is
   critical.
2. Read `git diff "$S2_BASE"..s2app/F1` against the book:
   - ownership: every changed file is in `ownership.json` for the package
     that changed it. Every later branch contains every earlier commit, so
     `git branch --contains` cannot tell which package made a commit (book
     check round 2, n9). List each package's OWN commits as the commits of
     its branch that are not in the branches it merged first (README
     section 3), and check each file against that package's globs and
     single edits for its wave:

     ```bash
     own() { echo "== $1"; git log --no-merges --format='--- %h %s' --name-only "s2app/$1" --not "${@:2}"; }
     own D0 "$S2_BASE"
     own K1A s2app/D0
     own K1B s2app/K1A
     own P1 s2app/K1A
     own P4 s2app/P1 s2app/K1B
     own P2 s2app/P1 s2app/K1B
     own P3 s2app/P2 s2app/P4
     own K3 s2app/P2 s2app/P4
     own P5 s2app/P3 s2app/K3
     own J1 s2app/P3 s2app/K3
     own J2 s2app/P5 s2app/J1
     own INT s2app/J2
     own Z s2app/INT
     own F1 s2app/Z
     ```

     and check that no merge commit carries a change of its own: for each
     `git log --merges --format=%h "$S2_BASE"..s2app/F1`,
     `git show --cc --format= <merge>` prints nothing (a conflict resolved
     in a merge breaks README section 3);
   - limits: no change under `supabase/`, `packages/db/`; no
     `package.json`/lockfile change after D0; no `eas` reference added;
     version `0.2.0` in `apps/shop-native/app.config.ts`, set in D0's first
     commit, alone (README section 5 rule 9, ruling R30): the first commit
     of `git log --reverse --format=%h "$S2_BASE"..s2app/D0` changes only
     `apps/shop-native/app.config.ts`, one line (`git show --stat`), and no
     other commit of the job touches that line; `docs/**` changed only by
     K1A's one decision (ruling R28: `git diff "$S2_BASE"..s2app/F1 -- docs`
     adds one `## <n>.` decision to `docs/02-architecture/decisions.md`
     with the language rule of README section 6 and its two consequences;
     F1 may have corrected that decision, and only it, as its single edit,
     ruling R33);
   - the close (ruling R33): `ThemeProvider` without `scheme="light"` in
     `apps/shop-native/src/app/_layout.tsx`; `appearance: "automatic"` in
     the shop's `app.config.ts` only, with `appearance.test.ts` saying so;
     the `languages` option of the kit's `config.ts` used by the shop only;
     `packages/brand/ratchet/shop-native.json` all 0;
   - testIDs: `git diff "$S2_BASE"..s2app/F1 -- tools/native-e2e/testids`:
     only `buy-now` removed (R4), the three kit templates moved to
     `expo-kit.json` (R15), additions (among them `checkout-next`,
     `checkout-route`, R26); `seller.json`, `driver.json`, `warehouse.json`
     unchanged; every runtime id of `S2_BASE` still produced (compare
     `node tools/native-e2e/testids/check.mjs` output);
   - journeys: `git diff "$S2_BASE"..s2app/F1 -- tools/native-e2e/journeys`:
     no size check, count or word loosened; the one R4 line; language
     changes only make a check language-dependent; the R11 step present;
   - **the checkout passages (ruling R26), assertion by assertion.** Put
     the old passages (`git show "$S2_BASE":tools/native-e2e/journeys/shop.cjs | sed -n 236,262p`
     and `git show "$S2_BASE":tools/native-e2e/journeys/shop-parity.cjs | sed -n 364,376p`)
     beside the new ones in the tree, and list each old `check(...)`,
     `waitForURL`, `waitFor` and `shot` with where it now is. Every old
     check is present with the same message and the same condition (only
     its words made language-dependent by J1/J2), on the step that shows
     its element: `/pagar` reached after sign-in; one own address
     pre-selected (step 1); no payment pre-selected (step 2, after the one
     check P3 adds, «the payment step shows the payment choices»; the step
     finder `checkoutStep` waits for the step's own mark,
     `CHECKOUT_MARKS` in `lib/shop/purchase.cjs`); no sideways
     scrolling (each step); the summary logged (step 3); continuing with no
     payment shows the choose-payment message (step 2, pressing
     `checkout-next`); SINPE Móvil then confirm reaches `/pedidos/YT-…`;
     parity: the summary shows TecnoCasa and its price and no Tienda
     Sendero (step 3). Also check the screens against P3's Goal: the route
     line on each step, going back keeps what was chosen, the full summary
     (products, taxes, delivery fee, total) above the one confirm button,
     one `signInPath(` call in `app/pagar/_layout.tsx`. A missing or
     weakened check is a critical finding;
   - words: no Spanish shown on screen outside `packages/i18n`; English in
     American spelling; usted register in Spanish; no message file with a
     run-time import; `same-as-web` tables exist for each area (the rating
     words pinned to `web.shell.card.ratingValue` and `ratingCount`, ruling
     R32);
   - the language rule: read `packages/expo-kit/src/locale/**` and say,
     rule by rule (README section 6), whether the code does it;
   - ratchet: `node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs apps/shop-native/src`
     prints one line only, `files N, total 0`;
   - the other three phone apps: `git diff "$S2_BASE"..s2app/F1 -- apps/seller-native apps/driver-native apps/warehouse-native`
     prints nothing; their journeys pass.
3. Write findings, most severe first, each with: file and line, what the
   book or ruling says, what the tree does, how to see it (a command),
   and a severity: **critical** (a check loosened, a privacy or money
   rule broken, the other apps changed, a ruling not followed, a journey
   or STD block that fails), **major** (a screen or word that breaks the
   book's rules: Spanish on an English screen, a target under 44 px where
   the measurement does not reach it, a wrong pinned word, a close result
   missing that no STD block catches) or **minor** (anything else). The supervisor runs the second round only if you or V2B
   report a critical or major finding (ruling R33).

## Report

As README section 11 points 2, 7 and 8, plus the findings list and the
assertion-by-assertion table of the checkout passages. No STATUS paragraph
(the fix round writes it). Say what you could not run and why.
