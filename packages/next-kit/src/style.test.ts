/**
 * The style rule of the Carreta pieces in next-kit (packages/ui/src/carreta/
 * style.ts, SISTEMA.md §2.1, §2.5): colours only through the `--yt-*` custom
 * properties, never a Tailwind theme colour (in an app that has not moved,
 * `text-ink` is today's añil and `brand` and `warning` mean something else),
 * never a ramp class, never a palette word; type through `TYPE`.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const CARRETA_FILES = [
  "table.tsx",
  "heads.tsx",
  "fiscal-document.tsx",
  "client/bulk-bar.tsx",
  "client/fields.tsx",
  "client/measure.tsx",
  "client/overlays.tsx",
  "client/side-nav.tsx",
  "client/tool-frame.tsx",
  "stories/book.tsx",
];

const source = (file: string) => readFileSync(new URL(`./${file}`, import.meta.url), "utf8");

const FORBIDDEN: [string, RegExp][] = [
  ["a Tailwind --color-* name", /--color-/],
  [
    "a ramp class (§2.5.7)",
    /\b(bg|text|border|ring|accent|fill|stroke|outline|from|to)-(celeste|anil|guaria|maiz|selva|achiote|arena)-\d+/,
  ],
  [
    "a theme colour class instead of a custom property",
    /(?<![\w(-])(bg|text|border|outline|accent|fill|stroke|ring|decoration)-(bg|surface|surface-muted|border|border-strong|brand|brand-hover|brand-soft|promo|rating|ink|ink-muted|link|focus|danger|success|warning|primary|page|band|edge|rule|photo)\b(?!-)/,
  ],
  [
    "a palette word",
    /--yt-(noche|humo|borde|regla|cal|arena|papel|achiote|maiz|anil|selva|rojo|cacao)\b/,
  ],
  ["a shadow that is not the overlay elevation", /\bshadow-(sm|md|lg|xl)\b/],
  ["a pill", /\brounded-full\b/],
];

describe("Carreta style rule in next-kit", () => {
  it.each(CARRETA_FILES)("%s uses only Carreta custom properties", (file) => {
    const text = source(file);
    for (const [what, pattern] of FORBIDDEN) {
      const hit = text.split("\n").find((line) => pattern.test(line));
      expect(hit, `${file}: ${what}`).toBeUndefined();
    }
  });

  it("the new pieces write no hand-made font size outside the type steps", () => {
    for (const file of CARRETA_FILES) {
      for (const line of source(file).split("\n")) {
        const sizes = line.match(/text-\[(\d+)px\]\/\[(\d+)px\]/g) ?? [];
        // The one exception: the card layout's money cell takes the `price`
        // step's phone size inside a container query (TYPE.price cannot be
        // scoped to a container).
        for (const size of sizes) expect(`${file}: ${size}`).toMatch(/text-\[20px\]\/\[23px\]$/);
      }
    }
  });
});
