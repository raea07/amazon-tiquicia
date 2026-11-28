/**
 * Prices and dates for display (SISTEMA.md §3 rule 5, §10.4), written by the
 * helpers of packages/core so the web, the messages and the phone apps write
 * the same characters; `format.test.ts` checks them against core.
 */

import { formatDay } from "@yuntera/core";

/** ₡12 500: core's formatPrice (U+202F between thousands, a decimal comma only with céntimos). */
export { formatPrice } from "@yuntera/core";

/** Dates as people say them in Costa Rica: "lunes 23 de noviembre" (the web's formatDate). */
export function formatDate(
  value: string,
  options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Intl.DateTimeFormat("es-CR", {
    ...options,
    timeZone: dateOnly ? "UTC" : "America/Costa_Rica",
  }).format(new Date(dateOnly ? `${value}T00:00:00Z` : value));
}

/**
 * A moment with its time, in the long form of §10.4: «viernes 27 de
 * noviembre, 6:33 p. m.» (the weekday, the day, «de» and the month, no comma
 * before the month; the time after a comma). The words and the time come
 * from core `formatDay` and `formatTime` (U+00A0 inside the time, so it never
 * breaks over two lines). Long, not short, because most screens put it after
 * «el» in a sentence («Entregado el …», «hasta el …»), where the short form's
 * «hoy» would not read; a list that wants «hoy, 6:33 p. m.» calls core
 * `formatDay` with `now` itself.
 */
export const formatDateTime = (value: string) =>
  formatDay(value, { form: "long", time: true, locale: "es" });
