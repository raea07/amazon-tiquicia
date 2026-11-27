/**
 * §10.4 step 1: today's formatDate and formatDateTime are wrappers of core
 * formatDay (long form), so every date the web apps write takes the form of
 * the design system: weekday and month in full, no comma before the day, the
 * time after a comma with U+00A0 inside it (§3 rule 8).
 */

import { formatDay } from "@yuntera/core";
import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime } from "../src/index";

const NBSP = " ";

describe("formatDate (§10.4 long form)", () => {
  it.each([
    // [value, options, today's form (before step 2), the new form]
    ["2026-11-27", undefined, "viernes, 27 de noviembre", "viernes 27 de noviembre"],
    ["2026-12-02T03:05:00Z", undefined, "martes, 1 de diciembre", "martes 1 de diciembre"],
    [
      "2026-11-27T16:31:00Z",
      { day: "numeric", month: "long", year: "numeric" },
      "27 de noviembre de 2026",
      "viernes 27 de noviembre de 2026",
    ],
    [
      "2026-12-02",
      { weekday: "short", day: "numeric", month: "short" },
      "mié, 2 dic",
      "miércoles 2 de diciembre",
    ],
    [
      "2026-11-27T16:31:00Z",
      { day: "numeric", month: "short" },
      "27 nov",
      "viernes 27 de noviembre",
    ],
    ["2026-11-27", { day: "numeric", month: "long" }, "27 de noviembre", "viernes 27 de noviembre"],
    [
      "2026-01-05T15:00:00Z",
      { day: "numeric", month: "short", year: "numeric" },
      "5 ene 2026",
      "lunes 5 de enero de 2026",
    ],
  ] as const)("%s %j: «%s» becomes «%s»", (value, options, _before, after) => {
    expect(formatDate(value, options)).toBe(after);
    expect(formatDate(value, options)).toBe(
      formatDay(value, { form: "long", year: options ? "year" in options : false }),
    );
  });

  it("a month without a day is not a day: written as before («marzo de 2025»)", () => {
    expect(formatDate("2025-03-14T15:00:00Z", { month: "long", year: "numeric" })).toBe(
      "marzo de 2025",
    );
  });

  it("never abbreviates a weekday or a month", () => {
    const out = formatDate("2026-12-02", { weekday: "short", day: "numeric", month: "short" });
    expect(out).not.toMatch(/(^|\s)(mié|dic)(,|\s|$)/);
  });

  it("a calendar date never shifts with the time zone", () => {
    expect(formatDate("2026-11-01")).toBe("domingo 1 de noviembre");
  });

  it("a wrong date throws, as Intl did", () => {
    expect(() => formatDate("")).toThrow(RangeError);
  });
});

describe("formatDateTime (§10.4 long form with the time)", () => {
  it("«27 nov, 10:31 a. m.» becomes «viernes 27 de noviembre, 10:31 a. m.», U+00A0 inside the time", () => {
    expect(formatDateTime("2026-11-27T16:31:00Z")).toBe(
      `viernes 27 de noviembre, 10:31${NBSP}a.${NBSP}m.`,
    );
  });

  it("evening on the Costa Rica clock: «1 dic, 9:05 p. m.» becomes «martes 1 de diciembre, 9:05 p. m.»", () => {
    expect(formatDateTime("2026-12-02T03:05:00Z")).toBe(
      `martes 1 de diciembre, 9:05${NBSP}p.${NBSP}m.`,
    );
  });

  it("a calendar date has no time (today wrote «27 nov, 12:00 a. m.»)", () => {
    expect(formatDateTime("2026-11-27")).toBe("viernes 27 de noviembre");
  });

  it("no ordinary space inside a time", () => {
    const time = formatDateTime("2026-11-27T20:00:00Z").split(", ")[1] ?? "";
    expect(time).toBe(`2${NBSP}p.${NBSP}m.`);
    expect(time).not.toContain(" ");
  });
});
