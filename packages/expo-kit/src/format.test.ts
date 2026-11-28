import * as core from "@yuntera/core";
import { describe, expect, it } from "vitest";
// The web's formatting, read from its source so the two cannot drift.
import * as web from "../../ui/src/commerce";
import { formatDate, formatDateTime, formatPrice } from "./format";

const NBSP = " ";

describe("prices, as core writes them", () => {
  it("is core's formatPrice itself, not a copy", () => {
    expect(formatPrice).toBe(core.formatPrice);
  });

  it.each([0, 100, 1_250_000, 238_740, 28_900_000])("price %i reads as on the web", (minor) => {
    expect(formatPrice(minor)).toBe(web.formatPrice(minor));
  });

  it("writes colones with a narrow no-break space and no céntimos when there are none", () => {
    expect(formatPrice(1_250_000)).toBe("₡12 500");
    expect(formatPrice(238_740)).toBe("₡2 387,40");
  });
});

describe("dates, as §10.4 writes them", () => {
  // The moment that decides the current year: 28 November 2026 in Costa Rica.
  const NOW = new Date("2026-11-28T18:00:00Z");

  it.each(["2026-11-23", "2026-12-31"])("a calendar date %s reads as on the web", (value) => {
    expect(formatDate(value)).toBe(web.formatDate(value));
  });

  it.each([
    ["2026-11-23", { day: "numeric", month: "long" }],
    ["2026-11-23", { day: "numeric", month: "long", year: "numeric" }],
    ["2026-01-05T15:00:00Z", { day: "numeric", month: "short", year: "numeric" }],
    ["2025-03-10", { month: "long", year: "numeric" }],
  ] as const)("with options, %s reads as on the web", (value, options) => {
    expect(formatDate(value, options)).toBe(web.formatDate(value, options));
  });

  it("writes the long form of §10.4: no comma after the weekday, the year when asked", () => {
    expect(formatDate("2026-11-23")).toBe("lunes 23 de noviembre");
    expect(formatDate("2026-11-23", { day: "numeric", month: "long", year: "numeric" })).toBe(
      "lunes 23 de noviembre de 2026",
    );
    expect(formatDate("2025-03-10", { month: "long", year: "numeric" })).toBe("marzo de 2025");
  });

  it("never shifts a calendar date with the time zone", () => {
    expect(formatDate("2026-11-23")).toMatch(/lunes.*23.*noviembre/);
  });

  it("a moment with its time: the long form of core, the time after a comma", () => {
    // 21 November 2026, 20:42 UTC = 2:42 p. m. in Costa Rica.
    expect(formatDateTime("2026-11-21T20:42:00Z", NOW)).toBe(
      `sábado 21 de noviembre, 2:42${NBSP}p.${NBSP}m.`,
    );
    expect(formatDateTime("2026-11-27T06:00:00Z", NOW)).toBe(
      `viernes 27 de noviembre, 12${NBSP}a.${NBSP}m.`,
    );
  });

  it("is core's formatDay, character for character", () => {
    for (const value of ["2026-11-21T20:42:00Z", "2026-01-01T12:00:00Z", "2026-12-02T23:59:00Z"]) {
      expect(formatDateTime(value, NOW)).toBe(
        core.formatDay(value, { form: "long", time: true, locale: "es" }),
      );
    }
  });

  it("adds the year to a moment of another year, never to one of this year", () => {
    // 31 December 2025, 23:30 UTC = 5:30 p. m. in Costa Rica, still 2025.
    expect(formatDateTime("2025-12-31T23:30:00Z", NOW)).toBe(
      `miércoles 31 de diciembre de 2025, 5:30${NBSP}p.${NBSP}m.`,
    );
    // 2 January 2027, 06:00 UTC = midnight in Costa Rica, already 2027.
    expect(formatDateTime("2027-01-02T06:00:00Z", NOW)).toBe(
      `sábado 2 de enero de 2027, 12${NBSP}a.${NBSP}m.`,
    );
    // 1 January 2027, 05:30 UTC is still 31 December 2026 in Costa Rica: no year.
    expect(formatDateTime("2027-01-01T05:30:00Z", NOW)).toBe(
      `jueves 31 de diciembre, 11:30${NBSP}p.${NBSP}m.`,
    );
    // The year is that of Costa Rica at `now`, not of UTC.
    expect(formatDateTime("2026-06-01T18:00:00Z", new Date("2027-01-01T05:30:00Z"))).not.toMatch(
      /2026/,
    );
  });

  it("never abbreviates a month or a weekday", () => {
    const tokens = formatDateTime("2026-12-02T18:00:00Z", NOW).split(/[\s,\u00a0]+/);
    expect(tokens).toContain("miércoles");
    expect(tokens).toContain("diciembre");
    for (const short of ["dic", "dic.", "mié", "mié.", "nov", "nov."])
      expect(tokens).not.toContain(short);
  });
});
