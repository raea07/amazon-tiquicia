# V2B: the shopper walk in Spanish and English, round 2

Wave W11, lane 16, starts a stack with the website up. Side by side with
V2A (lane 15). Owns no file and commits nothing. Read `README.md`
sections 1, 5, 6, 7 and 9 first.

**Runs only if round 1 found a critical or major finding** (ruling R33).
Otherwise this package does not run.

## Goal

Walk the shopper app as a shopper would, at `s2app/F1` (the tree AFTER the
close, ruling R33: the app follows the browser's colour scheme now), in
Spanish and in English, in light and dark, at 390 px and 320 px, and judge
it against the drawing `docs/brand/system/app-tienda.html`, the phone
column of SISTEMA section 8 (`docs/brand/system/SISTEMA.md`), SISTEMA 8.1,
and the rebuilt website. Also re-check every finding of round 1 (V1B's report, from the supervisor) and say for each: fixed, not fixed, or made worse.

## Worktree

```bash
git -C /home/user/amazon-tiquicia worktree add --detach /root/yuntera-work/s2app-V2B s2app/F1
cd /root/yuntera-work/s2app-V2B
pnpm install --frozen-lockfile --prefer-offline
LANE=16
tools/dev/stack.sh up 16
tools/dev/stack.sh native 16 shop warehouse
eval "$(tools/dev/stack.sh env 16)"
```

Never commit or edit a tracked file. Write a throwaway Playwright script
under `/root/yuntera-work/s2app-V2B-notes/` (it may `require` the
repository's `tools/native-e2e/lib/*.cjs`), save screenshots there, and run
`tools/dev/stack.sh down 16` at the end.

## Files

Owns: nothing. Creates: nothing in the repository. Allowed single edits:
none.

## Steps

1. Walk, in a browser context with `locale: "es-CR"` and then `"en-US"`
   (the app follows the browser's language, README section 6 rule 1), at
   390 x 844 and 320 x 700, device scale 2, with `colorScheme: "light"`;
   then the whole walk again at 390 x 844 with `colorScheme: "dark"` in
   both languages (dark on the web export is the only dark check this
   machine allows, R13):
   home, the zone modal, categorías, a category with a filter and a sort,
   search with a query and with no result, a product opened in the app and
   one opened by link (tab bar present, back «Volver a Inicio» / its
   English; the rating words «4,5 de 5» «(2 reseñas)» / «4.5 out of 5»
   «(2 reviews)»), add to cart, the cart (change a quantity, remove with
   undo «Deshacer», ruling R31), sign in as the seeded shopper
   (`SEED_PASSWORD`), checkout in three steps (ruling R26: `/pagar`
   «Dirección», `/pagar/pago`, `/pagar/revisar`; the route line on each;
   only the own address pre-selected; continuing with no payment shows the
   error summary and the message; go back from step 3 to step 1 and
   forward again: the address and the payment are still chosen; the full
   summary with products, taxes, delivery fee and total above the one
   confirm button; then SINPE Móvil and confirm), the order page (route
   line, code block, the tab bar with Cuenta current, ruling R27, cancel
   dialog on a cancellable order, payment notice), «Sus pedidos», «Sus
   consultas» (the status words, due dates and no-answer lines in the
   screen's language), Cuenta (the language row: switch to the other
   language and back), a new address (district picker, pin by Plus Code,
   Señas count), help (the hours, days and promise in the screen's
   language), complaint form, notifications, password, delete account
   (stop at the dialog), sign out, a wrong password (one alert), the
   not-found pages (an unknown product, an unknown order).
2. For each screen, note: does it match the drawing and SISTEMA 8 (layout,
   parts, the achiote date, the tab bar where drawn); is every word in the
   screen's language (no Spanish on an English screen, no English on a
   Spanish one, except names); Spanish in usted, plain, saying what
   happened and what to do; English American and natural; no error code;
   buttons say what they do; every field has a visible label; targets at
   least 44 px; nothing scrolls sideways; status not by colour alone;
   nothing pre-selected at checkout except the own address; in dark, every
   word readable and no part left light.
3. The language rule, by hand: a fresh context in `en-US` opens English; in
   `es-CR` Spanish; the choice in Cuenta survives a reload and a sign-out;
   signing in with the seeded shopper (profile `es-CR`) on an English
   context keeps English.
4. Findings, most severe first, each with the screen, both languages (and
   scheme) where it differs, a screenshot path, what the drawing or rule
   says, and a severity: **critical**, **major** or **minor**, as V2A's
   brief defines them. The supervisor runs the second round only if you
   or V2A report a critical or major finding (ruling R33).

## Report

The findings and the screenshot folder; what you could not walk and why;
README section 9 items you could not check. No STATUS paragraph.
