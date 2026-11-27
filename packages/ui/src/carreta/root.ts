import type { CoreLocale } from "@yuntera/core";
import type { AriaAttributes } from "react";

/** The two languages a component writes dates, times and status words in (= @yuntera/i18n Locale). */
export type Locale = CoreLocale;

/**
 * What every Carreta component passes through to its root element: a test id
 * for the journeys (SISTEMA §20.5), an `id` (an anchor, an error summary
 * link) and any `aria-*`. `className` places the component in a layout
 * (margins, grid cells); it never restyles it.
 */
export type RootProps = AriaAttributes & {
  id?: string;
  className?: string;
  "data-testid"?: string;
};

/** The pass-through attributes of `props`, for the root element. */
export function rootAttrs(props: RootProps): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key === "id" || key === "data-testid" || key.startsWith("aria-")) out[key] = value;
  }
  return out;
}
