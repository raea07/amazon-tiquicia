/**
 * The proof that step 2a changed no screen (see legacy-fixtures.tsx): every
 * existing export renders, for a fixed set of today's props, exactly the
 * HTML (or returns exactly the value) it did on main at b3b9347.
 *
 * `UPDATE_LEGACY_HTML=1` rewrites legacy-html.json from the current code: only
 * for the commit that switches an adapter on, so the diff shows what changed.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cases } from "./legacy-fixtures";

const FILE = fileURLToPath(new URL("./legacy-html.json", import.meta.url));

function render(name: string): string {
  const value = (cases[name] as () => unknown)();
  if (isValidElement(value)) return renderToStaticMarkup(value);
  return JSON.stringify(value);
}

const names = Object.keys(cases).sort();

if (process.env.UPDATE_LEGACY_HTML === "1") {
  const out: Record<string, string> = {};
  for (const name of names) out[name] = render(name);
  writeFileSync(FILE, `${JSON.stringify(out, null, 2)}\n`);
}

const expected = JSON.parse(readFileSync(FILE, "utf8")) as Record<string, string>;

describe("today's exports render today's HTML (no screen changed)", () => {
  it("has an expectation for every case and a case for every expectation", () => {
    expect(names).toEqual(Object.keys(expected).sort());
  });

  for (const name of names) {
    it(name, () => {
      expect(render(name)).toBe(expected[name]);
    });
  }
});
