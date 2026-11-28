/**
 * How a Carreta component gets its look (SISTEMA.md §2.1, §2.3, §3), in one
 * place. The rule, for packages/ui and packages/next-kit alike:
 *
 *   - Styles are Tailwind utilities written in the component's own source,
 *     as literal strings (Tailwind finds them through next-kit base.css's
 *     `@source "../../ui/src"` and `@source "../src"`).
 *   - Colours, radii and the ring are read from the Carreta custom properties
 *     directly: `bg-(--yt-primary)`, `text-(--yt-ink)`, `border-(--yt-edge)`,
 *     `rounded-(--yt-radius-control)`, `outline-(--yt-ring)`. Never a
 *     Tailwind theme colour name (in an app that has not moved, "ink" is
 *     today's añil, and "brand" and "warning" mean something else), never a
 *     ramp class, never a palette word. Both sheets define every `--yt-*` name
 *     (`@yuntera/brand/tokens.css`, which is tokens.legacy.css, and
 *     `@yuntera/brand/carreta/tokens.css`), so the same class is right before
 *     and after an app moves, and the Carreta sheet's dark block re-declares
 *     them under `:root[data-theme="dark"]`.
 *   - Type steps come from `TYPE` below, never hand-written sizes.
 *   - Spacing uses Tailwind's 4 px scale, which equals the Carreta steps:
 *     1 = 4, 2 = 8, 3 = 12, 4 = 16, 6 = 24, 8 = 32, 12 = 48, 16 = 64.
 */

/** Joins class names, skipping the empty ones. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/**
 * The type steps of §2 (Type) as utilities: face, weight, size/line under
 * 900 px and from 900 px, tracking. Titles, prices and codes add tabular
 * lining figures. `style.test.ts` checks every string against
 * `@yuntera/brand` `type`, so a token change fails here until it is copied.
 */
export const TYPE = {
  display:
    "font-(family-name:--yt-font-title) font-extrabold text-[30px]/[34px] tracking-[-0.01em] min-[900px]:text-[40px]/[44px] tabular-nums lining-nums",
  title:
    "font-(family-name:--yt-font-title) font-bold text-[26px]/[30px] tracking-[-0.01em] min-[900px]:text-[30px]/[34px] tabular-nums lining-nums",
  section:
    "font-(family-name:--yt-font-title) font-bold text-[21px]/[26px] tracking-[-0.03em] min-[900px]:text-[24px]/[28px] tabular-nums lining-nums",
  priceXl:
    "font-(family-name:--yt-font-title) font-extrabold text-[32px]/[36px] tracking-normal min-[900px]:text-[36px]/[40px] tabular-nums lining-nums",
  price:
    "font-(family-name:--yt-font-title) font-bold text-[20px]/[23px] tracking-normal min-[900px]:text-[22px]/[25px] tabular-nums lining-nums",
  code: "font-(family-name:--yt-font-title) font-extrabold text-[60px]/[69px] tracking-[0.18em] min-[900px]:text-[72px]/[83px] tabular-nums lining-nums",
  h3: "font-(family-name:--yt-font-text) font-semibold text-[18px]/[24px] tracking-normal",
  body: "font-(family-name:--yt-font-text) font-normal text-[16px]/[24px] tracking-normal",
  bodyApp: "font-(family-name:--yt-font-text) font-normal text-[17px]/[24px] tracking-normal",
  label: "font-(family-name:--yt-font-text) font-semibold text-[15px]/[20px] tracking-normal",
  small: "font-(family-name:--yt-font-text) font-normal text-[14px]/[20px] tracking-normal",
  table:
    "font-(family-name:--yt-font-text) font-normal text-[15px]/[20px] tracking-normal min-[900px]:text-[14px]/[20px]",
  fine: "font-(family-name:--yt-font-text) font-normal text-[13px]/[18px] tracking-normal",
  button: "font-(family-name:--yt-font-text) font-semibold text-[16px]/[20px] tracking-normal",
  buttonApp: "font-(family-name:--yt-font-text) font-semibold text-[17px]/[22px] tracking-normal",
  buttonXl: "font-(family-name:--yt-font-text) font-semibold text-[20px]/[24px] tracking-normal",
  fieldLg: "font-(family-name:--yt-font-text) font-medium text-[22px]/[30px] tracking-normal",
  loc: "font-(family-name:--yt-font-text) font-bold text-[44px]/[48px] tracking-[0.02em]",
  count:
    "font-(family-name:--yt-font-title) font-extrabold text-[34px]/[34px] tracking-normal tabular-nums lining-nums",
  codeEntry: "font-(family-name:--yt-font-text) font-bold text-[32px]/[40px] tracking-[0.3em]",
} as const;

export type TypeStepName = keyof typeof TYPE;

/** The Fira and Epilogue weights the type steps use (§2 Type). */
export type WeightClass =
  | "font-normal"
  | "font-medium"
  | "font-semibold"
  | "font-bold"
  | "font-extrabold";

const WEIGHT_CLASS = /\bfont-(normal|medium|semibold|bold|extrabold)\b/;

/**
 * A type step at another weight (a stamp is `fine` at 600, §5.3): the step's
 * weight class is replaced, not overridden, so the two never compete in the
 * built CSS. Write the weight as a literal at the call site so Tailwind sees it.
 */
export function stepWithWeight(step: TypeStepName, weight: WeightClass): string {
  return TYPE[step].replace(WEIGHT_CLASS, weight);
}

/**
 * The one focus ring (§2.3): 3 px in `--yt-ring`, 2 px off the control. On a
 * coloured band, set the band's ring with `BAND_RING` on the band itself.
 */
export const FOCUS_RING =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-(--yt-ring)";

/** The ring drawn inside the control (§2.3 inset ring): in bars, frames and rows. */
export const FOCUS_RING_INSET =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-6 focus-visible:outline-(--yt-ring)";

/** Put on a coloured band so every ring inside takes the band's text colour (§2.3). */
export const BAND_RING = {
  /** noche console bar, cacao vende bar, añil ruta bar, bulk bar. */
  app: "[--yt-ring:var(--yt-on-app)]",
  /** delivery strip, code block. */
  brand: "[--yt-ring:var(--yt-on-brand)]",
  /** refused scan. */
  danger: "[--yt-ring:var(--yt-on-danger)]",
  /** the maíz cash line and the warning notice. */
  warning: "[--yt-ring:var(--yt-on-warning)]",
} as const;

/**
 * §3 rules 6–8. Stamps, buttons and tab labels wrap between words only;
 * `display`, `title`, product names, card prices and the code may break
 * inside a word only when it is longer than the line; h2, h3 and bar titles
 * break long words only.
 */
export const KEEP = {
  /** Wraps between words only (stamps, buttons, tab labels). */
  words: "[overflow-wrap:normal] break-normal hyphens-manual",
  /** May break inside a word longer than the line (display, title, names, card prices, code). */
  anywhere: "[overflow-wrap:anywhere]",
  /** h2, h3, bar titles. */
  breakWord: "[overflow-wrap:break-word]",
  /** Never wraps: a time, an amount or a quantity written by the core helpers. */
  nowrap: "whitespace-nowrap",
} as const;

/** Minimum heights of a target (§2 Targets, §5.1). `coarse` applies on touch screens. */
export const TARGET = {
  /** 44 px everywhere on the web, also with a mouse. */
  web: "min-h-11 min-w-11",
  /** 48 px: the default web button and field. */
  control: "min-h-12",
} as const;
