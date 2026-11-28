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
        // The two exceptions, both a type step inside a container query (a
        // TYPE string cannot be scoped to a container): the card layout's
        // money cell in the `price` step's phone size, and the card cell's
        // column name (::before) in the `small` step.
        for (const size of sizes) {
          const allowed =
            size === "text-[20px]/[23px]" ||
            (size === "text-[14px]/[20px]" && line.includes("cards:before:text-[14px]/[20px]"));
          expect(allowed, `${file}: ${size}`).toBe(true);
        }
      }
    }
  });
});

describe("base.css: a filled stamp inside a dimmed row (§4.3, WCAG 1.4.3)", () => {
  const css = readFileSync(new URL("../styles/base.css", import.meta.url), "utf8");
  it("draws it hollow (page fill, ink word) outside every layer, so it wins over the utilities", () => {
    const rule = css.match(/:is\(([^)]*)\)\s*\[data-stamp-fill\]\s*\{([^}]*)\}/);
    expect(rule, "the rule").not.toBeNull();
    for (const dim of ["50", "60", "70", "75", "80", "90"]) {
      expect(rule?.[1]).toContain(`.opacity-${dim}`);
    }
    expect(rule?.[2]).toContain("background-color: var(--yt-page)");
    expect(rule?.[2]).toContain("color: var(--yt-ink)");
    // Not inside an @layer block: the index of the rule is outside every layer's braces.
    const at = css.indexOf("[data-stamp-fill]");
    let depth = 0;
    for (const ch of css.slice(0, at)) depth += ch === "{" ? 1 : ch === "}" ? -1 : 0;
    expect(depth).toBe(0);
  });
});
