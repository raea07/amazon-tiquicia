/**
 * `formatPrice` of packages/ui is now core's (§3 rule 5). It must write the
 * same characters as today's `format(money(n))` for every integer, so no
 * price on any screen changes.
 */

import { formatPrice as coreFormatPrice, format, money } from "@yuntera/core";
import { describe, expect, it } from "vitest";
import { formatPrice } from "../src/index";

const today = (amountMinor: number) => format(money(amountMinor));

const SPREAD = [
  0,
  1,
  5,
  9,
  10,
  50,
  99,
  100,
  101,
  150,
  999,
  1000,
  9999,
  10000,
  12345,
  99999,
  100000,
  150050,
  999999,
  1000000,
  1725664,
  1950000,
  10000000,
  99999999,
  123456789,
  1000000000,
  2147483647,
  Number.MAX_SAFE_INTEGER,
];

describe("formatPrice (ui) = core formatPrice = today's format(money(n))", () => {
  it("is the very function of packages/core", () => {
    expect(formatPrice).toBe(coreFormatPrice);
  });

  for (const n of [...SPREAD, ...SPREAD.map((x) => -x)]) {
    it(`${n}`, () => {
      expect(formatPrice(n)).toBe(today(n));
    });
  }

  it("a pseudo-random spread of 2 000 integers", () => {
    let seed = 20261127;
    for (let i = 0; i < 2000; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const n = (seed % 2000000000) - 1000000000;
      expect(formatPrice(n)).toBe(today(n));
    }
  });

  it("refuses a float, as today's money() does", () => {
    expect(() => formatPrice(1.5)).toThrow(RangeError);
    expect(() => today(1.5)).toThrow(RangeError);
  });
});
