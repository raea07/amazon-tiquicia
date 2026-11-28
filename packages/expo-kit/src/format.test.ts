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
  it.each(["2026-11-23", "2026-12-31"])("a calendar date %s reads as on the web", (value) => {
    expect(formatDate(value)).toBe(web.formatDate(value));
  });

  it("never shifts a calendar date with the time zone", () => {
    expect(formatDate("2026-11-23")).toMatch(/lunes.*23.*noviembre/);
  });

  it("a moment with its time: the long form of core, the time after a comma", () => {
    // 21 November 2026, 20:42 UTC = 2:42 p. m. in Costa Rica.
    expect(formatDateTime("2026-11-21T20:42:00Z")).toBe(
      `sábado 21 de noviembre, 2:42${NBSP}p.${NBSP}m.`,
    );
    expect(formatDateTime("2026-11-27T06:00:00Z")).toBe(
      `viernes 27 de noviembre, 12${NBSP}a.${NBSP}m.`,
    );
  });

  it("is core's formatDay, character for character", () => {
    for (const value of ["2026-11-21T20:42:00Z", "2026-01-01T12:00:00Z", "2026-12-02T23:59:00Z"]) {
      expect(formatDateTime(value)).toBe(
        core.formatDay(value, { form: "long", time: true, locale: "es" }),
      );
    }
  });

  it("never abbreviates a month or a weekday", () => {
    const tokens = formatDateTime("2026-12-02T18:00:00Z").split(/[\s,\u00a0]+/);
    expect(tokens).toContain("miércoles");
    expect(tokens).toContain("diciembre");
    for (const short of ["dic", "dic.", "mié", "mié.", "nov", "nov."])
      expect(tokens).not.toContain(short);
  });
});
