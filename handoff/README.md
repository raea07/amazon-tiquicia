# Handoff: where the work stands and how to go on

Written on 20 December 2026 by the Claude session that supervised the work
until then, for the Claude session that takes over. Read all of it before you
act. `CLAUDE.md` still binds you; this file adds what the repository does not
say on its own: the job in progress, the owner's standing rules, and the queue.

## 0. In short

- **You are the supervisor.** The owner wants you to plan, brief, review,
  verify from outside, merge and push. Hands-on work goes to Opus subagents
  (`Agent` with `model: "opus"`, or `agent(..., { model: 'opus' })` in a
  workflow script). Do small checks yourself; never hand a check you could run
  in a few commands to an agent.
- **Nothing is running.** The owner paused the work on 17 December 2026
  (15:39 UTC): "Let's stop the tasks for now please". **Do not restart the
  build until the owner says to continue.**
- **The job in progress** is stage 2 part 2 of the Carreta rebuild: the
  shopper phone app (`apps/shop-native`) in the new design, with English.
  12 of its 20 packages are built and checked; the 13th (P6) stopped part way.
  The code lives on 13 local branches `s2app/*`, carried here in
  `handoff/stage2-app/branches.bundle`. None of it is on the main branch.
  Ruling R46 (20 December 2026) already covers the move to a new session.
- **The main branch** is `claude/vigilant-edison-lh64v2` (the only branch you
  push to). The handoff is pushed there; before it the head was `73680fb`.

**First actions**, in this order:

1. Run `handoff/restore.sh <the absolute path of your scratchpad>` from the
   main checkout (section 2).
2. Check the machine (section 2, "What a new machine needs").
3. Read `STATUS.md`.
4. Send the owner the first message below, in the last message of your turn.
5. Wait for the answer. Change nothing else.

**The first message to the owner** (adapt the facts if a check failed; follow
"Talking to the owner" in `CLAUDE.md`):

> The phone app build is restored on this machine and still paused.
> 12 of its 20 packages are done; the 13th is part done. Nothing runs until
> you say so. The shop's test website is https://yuntera-web.vercel.app.
> Left: package 13, the close, 2 checkers and 1 fix round. Size: 1.35 million
> tokens by the plan; about 0.53 million at the rate measured so far
> (estimated). Risk: the weekly usage limit stopped work on 24 and 29
> November.
>
> 1. Continue the phone app build? A. Continue, and use a workflow for it
>    (recommended). B. Wait.

If the answer does not itself allow a workflow ("1A" does), ask once more
before you launch one.

## 1. Where everything stands (20 December 2026)

**Test websites.** The shop's test website is https://yuntera-web.vercel.app
(Spanish, and English under `/en`). It runs stage 2 part 1, the rebuilt shop,
from commit `a56b28a`, since 17 December 2026 06:28 UTC. The seller, staff and
field test websites still run the code of `e7e8cd1` (28 November 2026); each
gets its rebuilt code only when its own stage is finished (owner decision
D59). Deploy only from a clean detached checkout of the commit.

**Test database** (hosted Supabase project `lfulotisyeyooxecwnox`): all 48
migrations up to `20261121085100_language_and_mask` are applied. Never edit
any of them; a change is a new migration. Never run the seed there again.
`payments_mode` stays `sandbox`.

**The English account e-mail link (closed).** The hosted Auth already accepts
the shop's English confirm address (`/en/auth/confirm`): it accepts any path
on the Site URL's exact origin and elsewhere only exact entries of the allow
list. Probed on 17 December 2026; no hosted setting was changed. Recorded in
`docs/07-deployment/runbook-first-deploy.md`.

**Store builds.** The shopper app 0.1.0 (build 4, from commit `3f251c3`) is in
TestFlight and in Play internal testing. Installing it on the owner's phones
is on hold by the owner's choice. The rebuilt app goes to the stores as
version 0.2.0, only after the build below is merged and only with the owner's
go.

**Owner decisions.** Every decision, open or taken, is in
`docs/00-strategy/owner-decisions.md`. The latest are D59 to D63. D62 records
that the rebuilt phone app follows the approved drawings, with D7 option A in
use until the owner answers D7. D63 (open, A recommended) asks whether the app
gets a seller's shop page and the fiscal documents. The owner's steps page is
the private artifact "Yuntera Owner Steps" (last updated 20 December 2026).
Find it with the Artifact tool's `list` action by its title, read it before
you change it, and update it in place.

## 2. Restore the machine

The earlier session kept the job outside the repository: the book and rulings
in `/root/yuntera-audit/stage2-app`, the worktrees in `/root/yuntera-work`, the
workflow scripts in its scratchpad. `handoff/` holds all of it that the job
needs. On a new machine:

```bash
cd /home/user/amazon-tiquicia && handoff/restore.sh /tmp/claude-0/<project>/<session>/scratchpad
```

Pass your own scratchpad directory, as an absolute path. The script checks
everything first; if a branch or a file already exists and differs from the
handoff, it stops and changes nothing. Then it restores the 13 branches at
the heads in `handoff/stage2-app/heads.txt`, copies the book, the rulings and
the reports to `/root/yuntera-audit/stage2-app`, puts the comparison's
reference shot in `/root/yuntera-audit/design-review/carreta-final/shots/`,
makes `/root/yuntera-work`, and copies the scripts to `<scratchpad>/wf`. A
second run only confirms. `YUNTERA_AUDIT` and `YUNTERA_WORK` move its targets
for tests only: on the real machine leave them unset, because the prompts
name `/root/yuntera-audit` and `/root/yuntera-work`.

If it stops with "commit a56b28a is missing", the clone is too shallow:
run the command it prints, then run it again.

**What a new machine needs.** Check each; if one is missing or the machine is
smaller, tell the owner before you resume.

- The repository at `/home/user/amazon-tiquicia`: the book, the prompts and
  the scripts name that path.
- Node 22 and pnpm 10.28 (`node --version`, `pnpm --version`), python3 (for
  `own.py` and `make-continue.py`) and node (for `dry.cjs`).
- PostgreSQL 16 (`ls /usr/lib/postgresql` prints `16`); the lanes start it
  through `supabase/scripts/local-db.sh`.
- The browsers the journeys use, through `PLAYWRIGHT_BROWSERS_PATH`
  (`/opt/pw-browsers` on the old machine).
- 4 CPUs and 15 GB (`nproc`, `free -g`): at most 2 heavy runs at once.
- Before any check of your own, `pnpm install --frozen-lockfile` in the main
  checkout. Each package installs in its own worktree; on a new machine that
  install reaches the package registry, which ruling R46 (b) allows.

Two secret files of the old machine are NOT in the handoff and must never be
committed: the auth guard key and the demo accounts' password of the test
websites. The phone app build does not need them; only hosted walks do. If a
later task needs them, ask the owner to add them to the environment's
secrets. Never ask for a password, key or token in chat.

**Expected heads after the restore** (in `heads.txt`, checked by
`restore.sh`): D0 `e9dca8c`, K1A `4ad0b6a`, K1B `afcdc44`, P1 `7b11937`,
P4 `878697d`, P2 `a89d465`, P3 `652c374`, K3 `2a2fd9b`, P5 `7be4697`,
J1 `590d299`, J2 `e3ff2f3`, INT `8eccea3`, P6 `285f5df`. The rulings name 11
of them (P6's in R46); only the scripts' late texts name D0's and K1A's. P3
and P5 each hold one commit of the supervisor on top of the agent's (R42 a,
R43 a). Each later branch holds the earlier ones (P6 holds INT, which holds
J2, and so on).

If the old machine is still yours (the same container), these already exist:
`/root/yuntera-work/s2app-<ID>` worktrees with their installs, and the job
folder; the restore script then only confirms them.

## 3. Continue the phone app build (only after the owner says so)

### 3.1 The job

The job book (`handoff/stage2-app/book/`, restored to
`/root/yuntera-audit/stage2-app/book/`) is the plan, checked four times
against the repository: `README.md` (common rules, sections 1 to 12),
one brief per package, `ownership.json` (who may change which file in which
wave) and `tools/` (`locale-wiring.mjs`, `ratchet-of.mjs`). The rulings file
(`rulings.md`, R1 to R46) holds the supervisor's decisions; a ruling wins over
the book and a later ruling over an earlier one. Agents never edit either.

The 20 packages, in waves (index in the script's `WAVES`, with the book's
wave number in brackets; lane after each package):

| Index (book wave) | Packages | State |
| --- | --- | --- |
| 0-7 (W0-W7) | D0 (17), K1A (6), K1B (6) + P1 (12), P4 (12) + P2 (13), P3 (13) + K3 (6), P5 (12) + J1 (1), J2 (1), INT (18) | done, checked from outside |
| 8 (W7.5) | P6 (13): the listing's filter sheet, the home strip's unknown case, the English payment line | stopped part way: 5 commits on `s2app/P6`, not checked |
| 9 (W8) | Z (12): the close (ratchet, automatic appearance, lists, comparison rows) | to do |
| 10 (W9) | V1A (15) + V1B (16): independent read-only verifiers | to do |
| after (W10) | F1 (11): fix round 1, launched by the supervisor | to do |
| after (W11, W12) | V2A (15) + V2B (16), F2 (11): only after a critical or major finding | conditional |

Never use lane 0 (a plain `pnpm db:local:reset` resets it) or lane 14 (the
supervisor's proof lane). At most 2 heavy runs at once.

P6's partial work: its 5 commits (word pins, the English payment line, the
home strip, a named dialog for `Sheet`, the filter sheet with the journeys)
were made before the stop; its checks did not finish. When P6 runs again,
R46 (a) tells it to add a worktree for the existing branch if it is missing,
keep what is sound, finish, and run every check from the start.

### 3.2 Start a new run in a new session

A workflow run can be resumed only in the session that started it, so the
old run (`wf_6703583f-bcc`) is gone for you. `s2app-continue.js` is the build
script with the 12 finished reports inside it and `START_WAVE = 8`; it stops
after wave 8 (`STOP_AFTER_WAVE = 8`). P6, Z, V1A and V1B get the prompts the
build script gives them, with R46 added; `dry.cjs` shows them SAME between the
two scripts. Each prompt also holds the line "Today is …", from `args.today`.
Before R46 was added, P6's prompt from the continue script was compared with
the prompt the old run really gave P6: identical, with today "17 December
2026".

1. Launch: `Workflow({ scriptPath: "<scratchpad>/wf/s2app-continue.js",
   args: { base: "a56b28a124499b9ee10e0465e36e381ceeabdff3", today: "<the
   launch date, like 21 December 2026>" } })`. The Workflow tool needs the
   owner's opt-in in your session: ultracode on, or the owner's own words
   allowing a workflow. An opt-in given to the earlier session does not carry
   over.
2. When it stops, settle the wave (section 3.3), raise `STOP_AFTER_WAVE`
   and resume that run with `resumeFromRunId` and the same args. A different
   `today` changes every prompt and runs every finished package again.
3. If your session ends in the middle, the next one regenerates the script
   with `python3 make-continue.py <the latest s2app-continue.js>
   /root/yuntera-audit/stage2-app/build-results <first wave to run> <out>`,
   then checks it with `dry.cjs`. `make-continue.py` takes the build script
   or a continue script with every edit made to it; it changes only the start
   and the saved reports.

### 3.3 The routine at every stop (the earlier supervisor did this each wave)

1. Save each new report from the run's `journal.jsonl` (rows of type
   `result` whose `result.id` is the package) to
   `/root/yuntera-audit/stage2-app/build-results/<ID>.json`. If an id has two
   result rows, the last one is the report the run used.
2. Outside check, all by yourself. Run git from the main checkout with
   `git -C`. Run every `pnpm`, `node` and Biome check in a subshell that
   enters the package's worktree, for example `(cd
   /root/yuntera-work/s2app-<ID> && node
   /root/yuntera-audit/stage2-app/book/tools/locale-wiring.mjs)`: from the
   main checkout these tools check the main branch's old app. Never `cd`
   into a worktree outside a subshell.
   - the commit list from the package's base; its merges hold the right
     heads (`git merge-base --is-ancestor`);
   - the commit messages, from the package's own base: `git log --format=%B
     <base>..<head> | grep -inE
     'co-authored|claude|anthropic|opus|sonnet|gpt|copilot|openai|session_|ruling|\bthe brief\b|README (rule|section)|\bR[0-9]{1,2}\b'`
     prints nothing. Over the whole job range it prints one known line,
     from `4ad0b6a` (K1A, "accepted by ruling R28"): R39 (c) keeps it;
   - `python3 <scratchpad>/wf/own.py <ID> /root/yuntera-work/s2app-<ID> <base>`
     prints `outside []`;
   - the worktree is clean; no program is left (`pgrep -fa
     "expo|next|dev-api|playwright|chrom|serve.mjs"`);
   - repeat the unit checks in the worktree: `pnpm --filter
     @yuntera/shop-native typecheck` and `test`, `@yuntera/expo-kit
     typecheck` and `test`, `@yuntera/i18n test`, `@yuntera/native-e2e
     test`; after a kit change also the seller, driver and warehouse apps'
     typecheck and tests; `node tools/native-e2e/testids/check.mjs`; `node
     /root/yuntera-audit/stage2-app/book/tools/locale-wiring.mjs` (last line
     `without locale 0`); `node
     /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs
     apps/shop-native/src` (`files N, total 0`); Biome on the changed
     folders (0 errors);
   - read the code diff, and for journeys read every removed line: no check
     gets looser, no size or count check changes.
3. Write the ruling the reports need (`needsRuling`, a stop, anything you
   found) in `rulings.md`. A package that stops for a reason outside its
   files and whose work is complete can be accepted: add it to `RULED` in
   the script.
4. Copy the script you run, then edit it: a new `WAVEn` set (all finished
   ids) and `LATEn` text for the packages after it, appended to the end of
   the prompt template; raise `STOP_AFTER_WAVE` by one. Add the new ruling's
   opening words to `FLAGS` in `dry.cjs`. Then `TODAY='<the run's today>'
   node <scratchpad>/wf/dry.cjs <the copy> <the edited script>`: every
   finished package `SAME`, the next one `NEW`.
5. Resume, then update the steps page and tell the owner the result in the
   "how to talk" form, with sizes measured and estimated.
6. Keep the handoff current, so a new machine can take over at any stop:
   copy the new reports, `rulings.md`, the edited script (as
   `s2app-continue.js`) and `dry.cjs` into `handoff/stage2-app/`; rebuild
   the bundle with `git bundle create handoff/stage2-app/branches.bundle
   --branches='s2app/*' ^a56b28a124499b9ee10e0465e36e381ceeabdff3`; write
   the heads with `git for-each-ref --format='%(refname:short)
   %(objectname:short=7)' refs/heads/s2app > handoff/stage2-app/heads.txt`;
   update the heads and the state in this README; commit and push.

### 3.4 After the verifiers

Decide each verifier finding; launch F1 (its brief is in the book). Only a
critical or major finding brings V2A, V2B and F2. Then the supervisor's own
proof on the merged result in lane 14 (all checks, all 19 phone journeys,
the 8 shop journeys in both languages, the stories, the measurement, the
database tests), including R45 (d): an order line with a six-digit amount at
320 px with 200 % text shows the amount on one line, in Spanish and in
English. One commit message already names a ruling, `4ad0b6a` (K1A); R39
keeps it, so the whole-range grep finds it: it is known, not new. Then merge
into the main branch, push, write `STATUS.md` from the packages' status
paragraphs, and delete `handoff/stage2-app/` in the same change. Keep this
README until the queue below is done or the owner says otherwise; in the same
change, rewrite the `CLAUDE.md` paragraph "A handoff is in progress" so it
points only to the queue. When this README goes, remove that paragraph and
`!handoff` from `biome.json`. The store build 0.2.0 needs the owner's go;
nobody runs an `eas` command without it.

## 4. How the build script works (and what never to change)

- The script is plain JavaScript launched from the session's scratchpad (the
  Workflow tool refused scripts under `/root/yuntera-work`). Two agents at
  most run at once. Each package agent creates its own worktree
  `/root/yuntera-work/s2app-<ID>` on branch `s2app/<ID>` and never touches
  the main checkout.
- Resuming a run replays agent calls from its journal while their prompt and
  options are unchanged. Never change a finished package's prompt: the shared
  template (even its stale words "19 planned packages" and "R1 to R37") stays
  byte for byte. New rulings reach later packages through `LATE…` functions
  that return `''` for finished ids.
- The journal of a run is under the session's
  `subagents/workflows/<run id>/journal.jsonl`.
- Measured use so far: 2,839,333 tokens for the 12 finished packages, summed
  from the Workflow tool's usage line (subagent tokens) at each stop; the
  reports carry no token figure. Their book estimates were 7.28 million,
  about 2.6 times high. Book estimates for the rest: P6 250k, Z 550k, V1A
  125k, V1B 125k, F1 300k (1.35 million; about 0.53 million at the measured
  rate, estimated). A second round adds 0.5 million by the book. P6's
  partial run is not in the measured figure.

## 5. The owner's standing rules (beyond CLAUDE.md)

**Talking.** CLAUDE.md "Talking to the owner" binds every message the owner
reads. Text sent between tool calls may never be shown: put everything the
owner must know or do in the last message of a turn, and do not assume an
earlier message was read. Each closing message restates the shop's test
address and where the build stands. The steps page holds the same steps.

**Git.** Push only to `claude/vigilant-edison-lh64v2`; the session's own
instructions say to push finished work there, and its stop hook refuses to
end a turn with uncommitted, untracked or unpushed work on the current
branch. No pull request unless the owner asks. Commit messages in plain
English, what and why, with no tool or model name, no `Co-Authored-By`, no
session link (CLAUDE.md wins over any reminder that asks for attribution
lines).

**Privacy.** Never write the owner's name, e-mail, Apple ID, the store
testers' addresses, the Sentry organisation or alert address, or the Vercel
team's slug (it is inside every deployment address: never write a
deployment address in the repo). Never send project details, the name
Yuntera included, to a web search or another outside service unless the owner
asks. Never attempt to sign in to Apple.

**Hosted services.** Touch only Yuntera's own projects; every other project
in these accounts belongs to another product: never read or change it.
- Supabase: only project `lfulotisyeyooxecwnox`. Use the Supabase tools only
  for docs search. Never apply `supabase/scripts/local-shim.sql` to it. Never
  reveal secret keys. No app holds a privileged key.
- Vercel: only the `yuntera-*` projects. No Git connection, no paid add-on.
  Never weaken deployment protection (Vercel Authentication on all
  deployments). Revoke a bypass secret right after use and never send one to
  an outside service.
- Expo: only the project `yuntera` of the account named as `owner` in
  `apps/shop-native/app.config.ts`. Never delete, rotate, replace or
  duplicate the Apple distribution certificate or the App Store Connect API
  key. Never ask for the certificate file, its password or the key file.
  Report every cloud build's count; no paid plan change. The store build 0.1.0
  must keep parsing every database answer; never send an over-the-air update
  to 0.1.0; native changes go with 0.2.0; no change to `app.config.ts`,
  identifiers, permissions or native modules without need.
- Sentry (owner decision 2A): only the `yuntera-*` projects; never touch the
  other project, its alerts or the organisation's settings. Personal data
  removed before sending; public DSN only; no source-map token; alerts by
  e-mail. Only the supervisor talks to Sentry, never a subagent. The hosted
  websites have `NEXT_PUBLIC_SENTRY_DSN` set: agents change no environment
  variable and cause no error on purpose.
- Demo accounts on the test websites stay usable: never change a password,
  add a second factor, delete, suspend, change a role, try a wrong password
  or change a stored language. Do not turn on `require_staff_mfa` or e-mail
  confirmation. Deploy no worker and set no provider secret; nothing may send
  a real message, charge a card or issue a tax document; trigger no account
  e-mail. Change no hosted Auth setting unless asked. The code guard locks a
  staff writer out after 3 refusals in 1 hour: never cause refusals as the
  staff account `central`.

**Permissions.** If the permission system refuses an action, do not work
around it, and never through a subagent. Briefs say: "if a command is
refused, stop and report".

**Usage.** The owner's plan has a weekly limit (reached on 24 and 29 November
2026). Never more than 2 large workflows at once. Tell the owner sizes,
measured and estimated, and say plainly when an estimate was wrong (the
phone app's estimates ran about 2.6 times high).

## 6. The queue after the phone app

1. **Shop polish and 2 low holes** (estimated 0.6 million tokens): English
   dates in American order (`packages/core/src/dates.ts`); the order list and
   order page «Arrives on»; the pager's singular; the address bar after a
   sign-in of decision 87; a double full stop in the address details; «the
   GAM»; the Help page's name; `Cache-Control: private, no-store` on
   signed-in pages; `/idioma` writes the profile only on same-site requests;
   `tools/e2e/check-words.cjs` in CI; the CI native job run offline
   (`EXPO_OFFLINE=1`); the 7 older language-branch journey files; the
   dev-api redirect rule (scheme, exact host and port, with a test, in
   `tools/dev-api/src/auth/redirect.ts`; fix the comments at
   `tools/dev-api/src/routes/auth.ts:10-11` and
   `packages/next-kit/src/server/account.ts:20`); Biome's
   `noReactNativeRawText` to accept `CarretaText`; maybe teach
   `tools/native-e2e/testids/check.mjs` names ending in `TestID`. Then
   redeploy the shop and check it from outside.
2. **Stage 2 part 3**: the e-mails and messages in the new look and English,
   with English Auth templates (estimated 1 million).
3. **Stages 3 and 4**: the seller website and app; the staff console, field,
   driver and warehouse apps. Each goes to its test website when finished.
4. Then: clean-up; brand book version 2; designed flyers, pitch deck and
   store art (the strategy pack's texts are in `docs/00-strategy/`).
5. Database wishes noted along the way: the zone's cut-off hour, the active
   shops list, a seller's id and an offer's size in `search_products`, note
   codes in the order timeline, English zone names, a payment's language, a
   search suggestion for «¿Quiso decir?».
6. Small leftovers: the seed's dates disagree with each other; a bare
   throwaway account that the outside attack of 17 December 2026 left on the
   test database (its address starts `prueba-atk-sess-`); on the old
   machine, lane 9 was left aged and lane 15's database was left in place.

The owner alone: decisions D4, D6, D7, D9, D45, D61, D63 and the others still
open in `owner-decisions.md`; the trademark search and the `yuntera.cr`
domain; a lawyer and an accountant; accounts with the payment gateway
(ONVO), Hacienda and the messaging provider (Bird); installing the test
builds on phones (on hold).

## 7. Not verified anywhere yet

The phone app on a real phone (screen reader order of the tab bar, safe
areas, dark appearance, the phone's language list, the location prompt, a
sheet opened from a sheet); a real card payment; a real English account
e-mail and its link opened on a phone; large system text on a device. Each
status paragraph that touches these says so.

## 8. Files in this folder

- `restore.sh`: section 2.
- `stage2-app/branches.bundle`: the 13 branches `s2app/*` (needs commit
  `a56b28a`, which the main branch holds); `stage2-app/heads.txt`: their
  heads.
- `stage2-app/book/`, `stage2-app/rulings.md`: the job book and the rulings
  (R1 to R46).
- `stage2-app/build-results/<ID>.json`: the 12 finished packages' reports,
  as the agents returned them.
- `stage2-app/reference/app-tienda-390.png`: the reference shot that
  `tools/e2e/compare.mjs` reads (R46 c).
- `stage2-app/scripts/s2app-build.js`: the build script with R46 (stops
  after wave 8).
- `stage2-app/scripts/s2app-continue.js`: the same, starting at P6 with the
  12 reports inside, for a new session.
- `stage2-app/scripts/make-continue.py`, `dry.cjs`, `own.py`: section 3.
