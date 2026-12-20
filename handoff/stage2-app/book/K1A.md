# K1A: the kit's API commit and the language mechanism

Wave W1, lane 6, starts a stack. Alone in its wave. Merges `s2app/D0`.
Branch `s2app/K1A`, worktree `/root/yuntera-work/s2app-K1A`. Read
`README.md` sections 3, 5, 6, 7 and 8 first.

## Goal

Give `packages/expo-kit` the API the shop's foundation (P1) needs to delete
its copies, in one early commit or a short series, before K1B fills the rest:

1. the focus helpers exported;
2. `StackHeader` with a back control named on every platform, and `safeTop`;
3. the status bar from the theme;
4. router bridges (`carreta/router.tsx`);
5. `QuantityStepper`, `Select`, `DistrictPicker`, `PinPicker` moved from the
   shop, in Carreta, with today's behaviour and every id through a
   `testID` prop or key;
6. `SearchField`, `ProductPhotoPlaceholder`, and `PhoneProductCard`'s photo
   API;
7. the prop types of K1B's parts (types only, no components);
7b. the kit's date helpers `formatDate` and `formatDateTime` with a
   `locale` parameter (so every area builder can pass the app's language
   from W2 on);
8. the whole language mechanism in `packages/expo-kit/src/locale/` (R6, R7),
   turned on by nobody yet.

Builds on D0 (the `./locale` export and `@yuntera/i18n` dependency exist).

## Files

Owns:
- `packages/expo-kit/src/carreta/**`
- `packages/expo-kit/src/ui/**`
- `packages/expo-kit/src/theme/**`
- `packages/expo-kit/src/stories/**`
- `packages/expo-kit/src/locale/**`
- `packages/expo-kit/src/auth/provider.tsx` (status bar only)
- `packages/expo-kit/src/format.ts`, `packages/expo-kit/src/format.test.ts`
  (the `locale` parameter only)
- `tools/native-e2e/testids/expo-kit.json`

Creates:
- `packages/expo-kit/src/carreta/router.tsx` (bridges)
- `packages/expo-kit/src/carreta/controls.tsx` (`QuantityStepper`, `Select`)
- `packages/expo-kit/src/carreta/place.tsx` (`DistrictPicker`, `PinPicker`)
- `packages/expo-kit/src/carreta/search.tsx` (`SearchField`)
- `packages/expo-kit/src/carreta/photo.tsx` (`ProductPhotoPlaceholder`)
- `packages/expo-kit/src/carreta/types.ts` (K1B's prop types)
- `packages/expo-kit/src/locale/{index.ts,provider.tsx,phone.ts,storage.ts,locale.test.tsx}`
- tests beside each new part (`*.test.tsx` under `carreta/`)

May read, must not change: `apps/**` (all four apps), `packages/i18n/**`,
`packages/expo-kit/src/{account,auth (except provider.tsx),config.ts,errors.ts,offline}/**`,
every `package.json`, `tools/native-e2e/journeys/**`, `tools/native-e2e/lib/**`,
`tools/native-e2e/testids/{shop,seller,driver,warehouse}.json`.

Allowed single edit outside these files (ruling R28): append ONE decision
to `docs/02-architecture/decisions.md`, numbered with the next free number
at your base (read the last `## <n>.` heading; it is `## 87.` at
`838150b`, so 88 unless the English-run job added one), in the file's
style: the whole language rule of README section 6 (rules 1-9), the
smallest-rule reason (the profile cannot tell "never chose" from "chose
Spanish", so `es-CR` is never applied), where it lives
(`@yuntera/expo-kit/locale`, only the shop turns it on) and the two
consequences R28 accepts: (a) a shopper who chose Spanish on the website
and signs in on an English phone sees English until choosing Spanish in
Cuenta; (b) a profile `en` read at sign-in wins over a Spanish choice made
on the phone while signed out. Nothing else in `docs/**`.

Otherwise none. If a story word needs a new
export in `packages/i18n/src/index.ts`, do not add it: give the part its
words as props and leave the story for K1B.

## Steps

1. STD-start. `BASE=$(git rev-parse HEAD)`, `D0=$(git rev-parse s2app/D0)`.
2. **Exports.** From `./ui` (`ui/index.ts`) export `focusVisible`,
   `ringStyle`, `useFocusRing`, `rippleOf`, `PRESSED_SHIFT` (defined in
   `carreta/style.ts`, not exported today).
3. **StackHeader** (`carreta/frame.tsx:60-111`). Today the back control is a
   `Pressable` with `role="link"` and `aria-label` only on Android
   (`frame.tsx:72-83`: `<Pressable` at 72, `role="link"` at 73, the
   Android-only `aria-label` at 74, `</Pressable>` at 83). Change to `role="button"` and
   `aria-label={back.accessibilityLabel}` on every platform; keep the visible
   word (`back.label`) on iOS and web and the icon only on Android. Add
   `safeTop?: boolean` as `AppBar` has (`frame.tsx:132-150`): when true, pad
   the top by `useSafeAreaInsets().top`. Only these files use StackHeader
   today (`rg -ln StackHeader packages apps`): `carreta/frame.tsx`,
   `stories/gallery.tsx`, `ui/index.ts`, and two tests,
   `carreta/components.test.tsx:400-426` (the test "StackHeader: back with
   its word on iOS, an arrow named «Volver a …» on Android") and
   `carreta/focus.test.tsx:115-116` (the focus ring case). Update the story
   and both tests for the new role and name (the role is now `button` and
   the name `back.accessibilityLabel` on every platform; keep every other
   assertion).
4. **Status bar.** `auth/provider.tsx:57` renders `<StatusBar style="dark" />`.
   Replace with a small component that reads `useTheme()` and renders
   `style="light"` on the dark theme (`themeDark`) and `style="dark"`
   otherwise. Outside a ThemeProvider `useTheme()` answers the light theme,
   so the other three apps are unchanged.
5. **Router bridges** in `carreta/router.tsx`, exported from `./ui`:
   - `stackHeaderOf({ backTo, safeTop }): (props: NativeStackHeaderProps) => ReactNode`:
     renders `StackHeader` with `title = props.options.title`, and when
     `props.back` exists, `back = { label: props.back.title, accessibilityLabel: backTo(props.back.title ?? ""), onPress: props.navigation.goBack, testID: undefined }`.
     `backTo` is a function the app passes (words are props, SISTEMA 19.6).
     Import the props type as a type only from `expo-router`:
     `import type { NativeStackHeaderProps } from "expo-router";`
     (`expo-router` 58.0.32 exports it, `build/exports.d.ts:58`).
     `@react-navigation/native-stack` is NOT resolvable from
     `packages/expo-kit`; never import from it.
   - `tabBarOf`, exactly:

     ```ts
     import type { BottomTabBarProps } from "expo-router/js-tabs";
     export interface RouterTab {
       /** The route name in `(tabs)/`, e.g. "carrito". */
       name: string;
       /** The tab's one word («Carrito»); its name starts with it. */
       label: string;
       icon: IconName;
       /** Only for an actionable count: TabBar names the tab `${label}, ${badge.label}`. */
       badge?: { count: number; label: string };
       testID?: string;
     }
     export interface TabBarOfOptions {
       items: readonly RouterTab[];
       /** The tablist's name («Secciones» / «Sections»), TabBar's required `label`. */
       label: string;
       safeBottom?: boolean;
     }
     export function tabBarOf(options: TabBarOfOptions): (props: BottomTabBarProps) => ReactNode;
     ```

     It renders the kit `TabBar` (`carreta/frame.tsx:190`, props
     `{ items: TabBarItem[]; label: string; safeBottom?; testID? }`,
     `TabBarItem` at `:168-178`): for each route of `props.state.routes`
     in order, the `RouterTab` with the same `name` (a route with no item is
     left out), mapped to `{ key: route.key, label, icon, badge, testID,
     current: index === props.state.index, onPress }`, where `onPress` emits
     `tabPress` (`props.navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true })`)
     and, unless prevented and not already current, calls
     `props.navigation.navigate(route.name)`. No `accessibilityLabel` field:
     the tab's name is composed by `TabBar` alone
     (`aria-label={item.badge ? `${item.label}, ${item.badge.label}` : item.label}`,
     `frame.tsx:213`), so the shop's cart tab reads «Carrito, 2 productos»
     when it passes `badge: { count: 2, label: "2 productos" }` (the shop's
     words; README section 7 item 2). `TabBar` already gives every tab
     `role="tab"` and `aria-selected={item.current}` and the bar
     `role="tablist"` with `aria-label={label}` (`frame.tsx:196-213`): do not
     change `TabBar`. A test renders `tabBarOf` with a fake state of five
     routes and checks the five tab names, the badge name, `aria-selected`
     and `navigate` on press.
6. **Parts moved from the shop** (read the shop files; do not change them):
   - `QuantityStepper` (from `apps/shop-native/src/components/quantity.tsx`,
     84 lines): props `value`, `onChange`, `min` (1), `max`, `size`
     (`"default"` 48, `"compact"` 44 for cart lines), words as props
     (`decreaseLabel`, `increaseLabel`, `valueLabel(n)`), `testID`; the
     internal ids keep the exact template texts of today:
     `testID={\`${testID}-more\`}` (and every other id the copy writes, same
     text). The minus is disabled at `min`.
   - `Select` (from `select-sheet.tsx`, 179 lines, on the kit `Sheet`):
     same props and behaviour as `SelectSheet` (`Option` becomes
     `SelectOption`), `testID`; internal ids with the exact template texts
     `\`${testID}-filter\`` and `\`${testID}-option-${item.value}\``.
   - `DistrictPicker` (from `district-picker.tsx`, 101 lines): same
     behaviour (province, then canton, then district, on `Select`); words as
     props; the three selects take their ids from nested objects:
     `province?: { testID?: string }`, `canton?: { testID?: string }`,
     `district?: { testID?: string }`, passed down as `testID={province?.testID}`
     and so on. The shop will write `province={{ testID: "province" }}`.
   - `PinPicker` (from `pin-picker.tsx`, 132 lines): today's behaviour (the
     phone's location, or a Plus Code typed in; `decodePlusCode`,
     `encodePlusCode`, `isInCostaRica` from `@yuntera/core`), restyled; it
     must not import `expo-location`: it takes
     `locate: () => Promise<PinFix>` where
     `type PinFix = { latitude: number; longitude: number } | "denied" | "failed"`;
     its value is today's `Pin` (`pin-picker.tsx:8-12`), exported from
     `@yuntera/expo-kit/ui` under that name and shape, exactly
     `export interface Pin { lat: number; lng: number; plusCode: string }`,
     with props `pin: Pin | null` and `onChange: (pin: Pin | null) => void`
     as today (book check round 3, m6: `app/direcciones/nueva.tsx:18`
     imports `type Pin`);
     words as props; same `testID`s as the copy writes today, by `testID`
     props or keys.
   - List every id these parts write in `tools/native-e2e/testids/expo-kit.json`
     by hand, in the same commit that creates the part, with its file, in
     the list's format (`{ "id": "...", "files": ["packages/expo-kit/src/carreta/controls.tsx"] }`).
     The shop's entries stay in `shop.json` (P1 removes them when it deletes
     the copies, R15).
7. **SearchField** (`carreta/search.tsx`): a visible label above the field
   (SISTEMA 8.1), `CarretaTextField` with an inline «Buscar» button through
   its `after` slot (`field.tsx:41-43`), props `label`, `buttonLabel`,
   `value`, `onChangeText`, `onSubmit`, `testID` (on the input; the shop
   passes `search-input`), `buttonTestID` is NOT a prop name the check reads:
   use `button?: { testID?: string }`.
8. **Photo.** `ProductPhotoPlaceholder` (`carreta/photo.tsx`): the SISTEMA
   section 13 placeholder on `c.photo`, square, decorative
   (`aria-hidden`). `PhoneProductCard` keeps `image: ReactNode` (the app
   passes its own image).
9. **K1B's prop types** in `carreta/types.ts`, exported from `./ui`:
   `CarretaTextProps`, `CarretaScreenProps`, `ArrivalDateProps`,
   `DeliveryStripProps`, `ErrorSummaryProps`, `DialogProps`,
   `DisclosureProps`, `SkeletonProps`, and the new `PhoneProductCardProps`
   fields `stamp?: string`, `unitPrice?: string`, `soldOut?: { label: string }`
   (optional). Types only: no component and no stub that renders.
9b. **Date helpers with a language** (`packages/expo-kit/src/format.ts`).
    Today `formatDate(value, options = { weekday: "long", day: "numeric", month: "long" })`
    (`format.ts:18-29`) and `formatDateTime(value, now = new Date())`
    (`format.ts:55-61`) write Spanish (`locale: "es"` to core `formatDay`,
    `"es-CR"` to `Intl` in `formatMonth`). Their second parameters are used
    by the apps (calls outside tests at `838150b`: `apps/shop-native` 25,
    `apps/seller-native` 14, `apps/driver-native` 1, `apps/warehouse-native`
    4, so 19 in the other three apps; `apps/ops` has its own helpers); do
    not change them. Add a THIRD parameter,
    exactly:

    ```ts
    export function formatDate(
      value: string,
      options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
      locale: "es" | "en" = "es",
    ): string
    export const formatDateTime = (value: string, now: Date = new Date(), locale: "es" | "en" = "es") => string
    ```

    `locale` goes to core `formatDay(..., { locale })` (core already writes
    English: `packages/core/src/dates.ts:31-37`, `formatDay` at `:174`), and
    `formatMonth` uses `"en-US"` for `"en"` and `"es-CR"` otherwise. A caller
    that wants the default options in English writes
    `formatDate(value, undefined, locale)`. Do not import the type from
    `src/locale/` (nothing outside it imports it); write `"es" | "en"`.
    Tests in `format.test.ts`: every existing assertion unchanged; the same
    values in English (for example `formatDate("2026-11-23", undefined, "en")`
    equals core `formatDay("2026-11-23", { form: "long", locale: "en" })`, and
    `formatDateTime(v, NOW, "en")` equals core with `time: true`). Without
    the third argument the output is byte for byte today's (the other three
    apps pass none).
10. **The language mechanism** (`packages/expo-kit/src/locale/`, exported
    through `index.ts` as `@yuntera/expo-kit/locale`), exactly:
    - `export type AppLocale = "es" | "en";` and
      `export const LOCALE_KEY = "yt_idioma";`
    - `phone.ts`: `phoneLocale(): AppLocale`. On web read
      `navigator.languages?.[0] ?? navigator.language`; on a phone require
      `expo-localization` lazily inside a try, as `scanner/signal.ts:83-95`
      does (`require("expo")`'s `requireOptionalNativeModule("ExpoLocalization")`
      first; then `require("expo-localization").getLocales()[0]?.languageCode`).
      `"en"` (any case, also `en-US`) gives `"en"`; anything else, a missing
      module or an error gives `"es"`.
    - `storage.ts`: `readChoice(): Promise<AppLocale | null>` and
      `writeChoice(locale)` on `appStorage` of `../supabase`; values other
      than `es`/`en` read as null; storage errors read as null and are
      swallowed on write.
    - `provider.tsx`: `LocaleProvider({ children })` and
      `useLocale(): { locale: AppLocale; ready: boolean; setLocale(next: AppLocale): Promise<void> }`.
      Outside the provider `useLocale()` answers
      `{ locale: "es", ready: true, setLocale: async () => {} }`.
      Inside: start with `phoneLocale()` and `ready: false`; read the stored
      choice; when found, use it; set `ready: true`.
      `setLocale(next)`: set it, write the choice, and when
      `useSession().status === "signedIn"` call
      `useApi().setLocale(next === "en" ? "en" : "es-CR")`, ignoring a
      failure (no message on screen).
      Sign-in sync: keep the previous session status in a ref; when the
      status changes to `"signedIn"` from `"signedOut"` or `"secondStep"`
      (never from `"loading"`: a session restored at launch), call
      `myProfile()` once; if its `locale` is `"en"`, set and store `"en"`;
      if `"es-CR"`, an error or no profile, change nothing. Statuses are
      those of `auth/session.tsx:50`
      (`"loading" | "signedOut" | "secondStep" | "signedIn"`). The provider
      must sit inside `AppProviders` (it uses the session); say so in its
      doc comment.
    - `index.ts` exports exactly: `AppLocale`, `LOCALE_KEY`, `phoneLocale`,
      `readChoice`, `writeChoice`, `LocaleProvider`, `useLocale`. The shop's
      root crash screen (P5) reads `phoneLocale()` and `readChoice()`
      directly, because it renders outside every provider (book check
      round 2, n7).
    - Nothing outside `src/locale/` imports from `src/locale/` (so the
      other three apps never bundle `expo-localization`).
    - `locale.test.tsx`: the phone read ("en-US" → en, "es-CR" → es,
      "fr" → es, missing module → es), the stored choice winning, a stored
      junk value ignored, `setLocale` calling `setLocale` of the API only
      when signed in and surviving its failure, the sign-in sync for each
      transition (signedOut→signedIn with en → en; with es-CR → unchanged;
      loading→signedIn → no read; secondStep→signedIn with en → en), and
      `useLocale()` outside the provider.
11. **Stories** for the new parts on the phone story screens
    (`stories/gallery.tsx`), with words passed as props from
    `phoneStoryWords` only where words exist; otherwise leave the story to
    K1B. Every new part gets render tests in `carreta/components.test.tsx`
    or a new `carreta/<part>.test.tsx`.
12. Commit in small steps; the first commit holds items 2-4 (exports, header,
    status bar), so P1 can start from any later one. P1 merges `s2app/K1A`
    only when K1A is done (all items, including 9b and 10).

## Hazards

- **The other three apps change.** Everything added is new or optional;
  `StackHeader`'s role changes only for the shop and the gallery (nothing
  else uses it). The status bar must stay `dark` outside a ThemeProvider.
  STD-kit proves it (19 journeys, four story runs).
- **testIDs the check cannot read** (critic C1): only props or keys named
  exactly `testID` or `testIDPrefix`. `moreTestID`, `buttonTestID`,
  `filterTestID` are never read.
- **Words in the kit.** No Spanish literal in a new part: words are props.
- **Ratchet in the kit.** The kit is not counted by the app's ratchet, but
  write Carreta style anyway (`useTheme()`, `textOf()`).
- **`check.mjs --write`** rewrites all five lists; do not run it. Edit
  `expo-kit.json` by hand.
- **Native module at load.** `expo-localization` only through the lazy
  require; never `import` it.

## Checks

```bash
cd /root/yuntera-work/s2app-K1A
LANE=6
pnpm --filter @yuntera/expo-kit test
```

Then STD-base, STD-ids (`expo-kit` must list every new id; `shop` 117/117
unchanged), STD-bundle-all, STD-kit with `LANE=6`, and:

```bash
git diff --stat "$BASE" -- apps tools/native-e2e/journeys tools/native-e2e/lib packages/i18n   # must print nothing
git diff --stat "$BASE" -- docs   # only docs/02-architecture/decisions.md, additions only (R28)
rg -n "from \"(\.\./)+locale|from \"\./locale|@yuntera/expo-kit/locale" packages/expo-kit/src --glob '!src/locale/**'   # must print nothing
```

## Report

As README section 11, plus: the number and title of the decision you
added (R28); the exact exported names and prop types (P1
and K1B build on them), including `tabBarOf`, `stackHeaderOf` and the two
date helpers' signatures; the ids added to `expo-kit.json`; how `TabBar`
names its tabs (with the badge). STATUS paragraph: the kit gained the phone parts the shop's
rebuild needs and the language mechanism (not turned on in any app). Not
verifiable here: the status bar and safe area on a phone; the phone language
read on a phone.
