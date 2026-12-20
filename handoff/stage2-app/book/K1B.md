# K1B: the kit's remaining parts for phone screens

Wave W2, lane 6, starts a stack. Side by side with P1 (lane 12). Merges
`s2app/K1A`. Branch `s2app/K1B`, worktree `/root/yuntera-work/s2app-K1B`.
Read `README.md` sections 3, 5, 7 and 8 first.

## Goal

Fill the Carreta parts the area builders (W3 onward) need, behind the types
K1A declared in `carreta/types.ts`, with stories in Spanish and English and
render tests. Every part takes its words as props (SISTEMA 19.6) and its ids
through `testID` props or keys only (R15).

Parts, smallest first:

1. Danger link-button kind on `CarretaButton` («Eliminar mi cuenta»;
   `carreta/button.tsx`, `ButtonKind` already has `"danger"` and
   `"linkButton"`: add the danger look of a link button as
   `kind="dangerLink"`).
2. `StateBlock` check icon at 40 (SISTEMA 11; `Icon` sizes are 14/20/24
   today, `carreta/icon.tsx:93`: add 40).
3. `PhoneProductCard` (`carreta/more.tsx:117-183`): the optional `stamp`
   (plain text on the photo), `unitPrice` line, and `soldOut` state, as typed
   by K1A; unchanged output when none is given. P1 builds the shop's tile
   beside you without these props; P2 (W3) passes them (README section 7
   item 8).
4. `ArrivalDate` and `DeliveryStrip` in `carreta/delivery.tsx` (the only
   places, with `CodeBlock`, `RouteLine` and `Wheel`, allowed to paint
   `brand`): `ArrivalDate` writes a date in achiote with words as props;
   `DeliveryStrip` shows the district and the promised days as given (it
   computes nothing: decision 81, the days come from the database).
5. `CarretaTextField` character count (Señas 200, SISTEMA 8.1): prop
   `maxLength` plus `countLabel(n, max)`; the count is visible and announced
   politely.
6. `ErrorSummary` (SISTEMA 5.4, 10.3): title «Revise N dato(s)…» given as a
   prop, one link per field that moves focus to it, focus moved to the
   summary when it appears, `role="alert"` exactly once (the shop's
   sign-in journey requires exactly one alert on a wrong password,
   `tools/native-e2e/journeys/shop.cjs:228`: the summary must not add a
   second alert where a form already shows one: prop `announce?: boolean`,
   default true).
7. `CarretaText` (variants = the theme's type steps, tints from
   `useTheme()`, `role="heading"` with `aria-level` for heading variants) and
   `CarretaScreen` (theme colours always, gap `spacing.loose`, a footer slot
   that pads the end for a sticky bar, keyboard offset from the real
   header). The old `Text` and `Screen` of `ui/` stay as they are.
8. `Dialog` (SISTEMA 5.19: title, body, two actions, focus kept inside,
   `role="dialog"`, `aria-modal`), `Disclosure` (SISTEMA 5.20:
   `aria-expanded` on its button), `Skeleton` (SISTEMA 11, decorative).
9. Stories of every new part (K1A's and these) on the phone story screens,
   Spanish and English, with words in `packages/i18n/src/phone-stories/{es,en}.ts`.

## Files

Owns:
- `packages/expo-kit/src/carreta/**`
- `packages/expo-kit/src/ui/**`
- `packages/expo-kit/src/theme/**`
- `packages/expo-kit/src/stories/**`
- `packages/i18n/src/phone-stories/**`
- `tools/native-e2e/testids/expo-kit.json`

Creates: `packages/expo-kit/src/carreta/{text.tsx,screen.tsx,dialog.tsx,error-summary.tsx}`
and their tests.

May read, must not change: `apps/**`, `packages/i18n/src/{index.ts,index.test.ts,shared,shop,web,stories}/**`,
`packages/expo-kit/src/{account,auth,locale,config.ts,errors.ts,format.ts,offline}/**`,
`tools/native-e2e/**` except `testids/expo-kit.json`.

Allowed single edits outside these files: none. If a story word needs a new
export or type in `packages/i18n/src/index.ts`, ask P1 (it owns that file in
W2) through the supervisor; `phoneStoryWords` exists already and returns
the whole `phone-stories` file, so new keys there need no export.

## Steps

1. STD-start, `BASE`, `D0` as README section 3.
2. Build parts 1-8 in that order, one commit per part or two, each with
   render tests for every state (`carreta/components.test.tsx` style:
   `react-native-web` render with `carreta/testing/stubs.tsx`), and an
   adapter test for any old prop kept.
3. Stories (part 9), es and en. The phone story words keep the page and
   long strings of the web story words (`packages/i18n/src/index.test.ts`
   checks `book.page === storyWords(locale).page`); add only new keys.
4. List every new id in `expo-kit.json` by hand in the commit that creates
   its element.

## Hazards

- **The other three apps.** Only additions; `PhoneProductCard` renders the
  same without the new props. STD-kit (19 journeys, four story runs).
- **One alert** (part 6) as above.
- **Words in the kit**: none as literals; props only.
- **Names**: `CarretaText`, `CarretaScreen` (never `Text`/`Screen`, which
  `ui/` already exports).
- **`index.ts` of i18n** belongs to P1 in this wave.
- **`check.mjs --write`**: never.

## Checks

```bash
cd /root/yuntera-work/s2app-K1B
LANE=6
pnpm --filter @yuntera/expo-kit test
pnpm --filter @yuntera/i18n test
```

Then STD-base, STD-ids, STD-bundle-all, STD-kit with `LANE=6`, and:

```bash
git diff --stat "$BASE" -- apps tools/native-e2e/journeys tools/native-e2e/lib packages/i18n/src/index.ts   # must print nothing
```

The story run must show: axe 0 findings, targets 48/56/64 where SISTEMA asks,
ring pixels, no word breaks, 390 and 320 wide, light and dark, 200 %, es and
en.

## Report

As README section 11, plus the props of every part (the area builders use
them). STATUS paragraph: the phone kit gained the Carreta parts for the
shop's screens, with stories in both languages. Not verifiable here: Android
ripple and edge-to-edge in dark; fonts on a device.
