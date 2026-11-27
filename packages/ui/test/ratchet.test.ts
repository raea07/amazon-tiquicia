/**
 * The ratchet patterns of SISTEMA §2.5.7 find nothing in the Carreta
 * components. They are read from the specification's migration.json, as
 * packages/brand's ratchet reads them (lib/ratchet.ts): never copied.
 */

import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const migration = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../../docs/brand/system/migration.json", import.meta.url)),
    "utf8",
  ),
) as { ratchet: Record<string, string> };

/**
 * The patterns that apply to web components. Left out on purpose: «hand-written
 * targets and arbitrary values» (a component is where a target and a 1.5 px
 * stamp edge are set, §2.5.3), and the three phone-app patterns.
 */
const APPLY = [
  "raw ramp classes",
  "legacy-only semantic classes",
  "brand outside the delivery components",
  "warning used as text",
  "a bare formatPrice in JSX",
];

const dir = fileURLToPath(new URL("../src/carreta", import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));

describe("the ratchet patterns of §2.5.7 find nothing in the Carreta components", () => {
  it("the patterns are the specification's", () => {
    for (const name of APPLY) expect(Object.keys(migration.ratchet)).toContain(name);
  });

  for (const file of files) {
    it(file, () => {
      const source = readFileSync(`${dir}/${file}`, "utf8");
      for (const name of APPLY) {
        expect(source, name).not.toMatch(new RegExp(migration.ratchet[name] as string));
      }
    });
  }

  it("achiote (--yt-brand) only in the delivery pieces, the «Llega antes» stamp and the mark (§4.2)", () => {
    const allowed = ["delivery.tsx", "tag.tsx", "structure.tsx"];
    for (const file of files) {
      if (allowed.includes(file)) continue;
      expect(readFileSync(`${dir}/${file}`, "utf8"), file).not.toContain("--yt-brand");
    }
    const structure = readFileSync(`${dir}/structure.tsx`, "utf8");
    expect(structure.match(/--yt-brand/g)).toHaveLength(1);
    expect(structure).toContain('onBand ? "text-(--yt-on-app)" : "text-(--yt-brand)"');
    const tag = readFileSync(`${dir}/tag.tsx`, "utf8");
    expect(tag.match(/--yt-brand/g)).toHaveLength(2);
  });
});
