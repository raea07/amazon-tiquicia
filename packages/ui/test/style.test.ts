/**
 * The style rule of step 2 (src/carreta/style.ts): the type steps are copies
 * of @yuntera/brand `type`, and no Carreta component names a legacy-only
 * colour, a raw ramp class, a palette word or a `--color-*` name.
 */

import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type as brandType } from "@yuntera/brand";
import { describe, expect, it } from "vitest";
import { TYPE } from "../src/index";

const WEIGHT: Record<number, string> = {
  400: "font-normal",
  500: "font-medium",
  600: "font-semibold",
  700: "font-bold",
  800: "font-extrabold",
};

describe("TYPE equals the brand's type steps", () => {
  it("has exactly the brand's steps", () => {
    expect(Object.keys(TYPE).sort()).toEqual(Object.keys(brandType).sort());
  });

  for (const [name, step] of Object.entries(brandType)) {
    it(name, () => {
      const classes = TYPE[name as keyof typeof TYPE].split(" ");
      const face = step.face === "title" ? "--yt-font-title" : "--yt-font-text";
      expect(classes).toContain(`font-(family-name:${face})`);
      expect(classes).toContain(WEIGHT[step.weight]);
      expect(classes).toContain(`text-[${step.phone.size}px]/[${step.phone.line}px]`);
      const desktop = `min-[900px]:text-[${step.desktop.size}px]/[${step.desktop.line}px]`;
      if (step.desktop.size !== step.phone.size || step.desktop.line !== step.phone.line) {
        expect(classes).toContain(desktop);
      } else {
        expect(classes).not.toContain(desktop);
      }
      expect(classes).toContain(
        step.tracking === "0" ? "tracking-normal" : `tracking-[${step.tracking}]`,
      );
      if (step.face === "title") expect(classes).toContain("tabular-nums");
    });
  }
});

describe("Carreta components use only the Carreta semantic custom properties", () => {
  const dir = fileURLToPath(new URL("../src/carreta", import.meta.url));
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));
  const LEGACY = [
    // §2.5.7 raw ramp classes
    /\b(bg|text|border|ring|accent|fill|stroke|outline|from|to)-(celeste|anil|guaria|maiz|selva|achiote|arena)-\d+/,
    // §2.5.7 legacy-only semantic classes
    /\b(bg|text|border)-(bg|surface|surface-muted|border|border-strong|brand-hover|brand-soft|promo|rating)\b/,
    // a Tailwind colour by its theme name: ink, brand, warning … mean today's colours in an app that has not moved
    /\b(bg|text|border|ring|outline|accent|fill|stroke|decoration)-(ink|ink-muted|link|focus|brand|on-brand|success|danger|warning|page|band|photo|edge|rule|primary|on-primary)\b/,
    // a theme variable instead of the Carreta custom property
    /var\(--color-/,
    // a palette word of §2 (components never use palette names)
    /--yt-(noche|humo|borde|regla|cal|arena|papel|achiote|maiz|anil|selva|rojo|cacao|fondo|superficie|texto-claro|humo-claro|borde-claro|regla-oscura)\b/,
  ];

  for (const file of files) {
    it(file, () => {
      const source = readFileSync(`${dir}/${file}`, "utf8");
      for (const pattern of LEGACY) expect(source, String(pattern)).not.toMatch(pattern);
    });
  }
});

describe("Carreta components take their type from TYPE, never a hand-written size", () => {
  const dir = fileURLToPath(new URL("../src/carreta", import.meta.url));
  const files = readdirSync(dir).filter(
    (f) => (f.endsWith(".ts") || f.endsWith(".tsx")) && f !== "style.ts",
  );
  /** The lockup draws the wordmark at a size of its own (§5.22), not a text step. */
  const ALLOWED: Record<string, string[]> = { "structure.tsx": ["text-[24px]/[28px]"] };

  for (const file of files) {
    it(file, () => {
      const source = readFileSync(`${dir}/${file}`, "utf8");
      const sizes = source.match(/\btext-\[\d+px\]\/\[\d+px\]/g) ?? [];
      expect(sizes.filter((size) => !(ALLOWED[file] ?? []).includes(size))).toEqual([]);
    });
  }
});
