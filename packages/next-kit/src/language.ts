/**
 * The language of what next-kit draws and answers by itself (decision 86).
 *
 * Every shared page, form, action and helper takes a language: "es" or
 * "en", read with `kitLocale`, which turns anything else into Spanish. With
 * no language given they draw and answer in Spanish, with today's addresses,
 * exactly as before (spanish-unchanged.test.tsx), so the seller centre, the
 * console and the field app, which never give one, are unchanged.
 *
 * Addresses in a language come from one path builder, `languagePath`: the
 * shop's own `localePath` (packages/i18n, web/paths.ts), which leaves a
 * Spanish address as it is and puts `/en` in front of an English one. A
 * language is never written into an address any other way.
 *
 * The words live in packages/i18n (`src/shared/kit`). next-kit has no
 * package dependency on @yuntera/i18n, so it reads those files by path; they
 * have no run-time import, and every app that uses next-kit depends on
 * @yuntera/i18n.
 *
 * No server-only import: client forms use this too.
 */

import type { KitMessages } from "../../i18n/src/index";
import { en } from "../../i18n/src/shared/kit/en";
import { es } from "../../i18n/src/shared/kit/es";
import { localePath } from "../../i18n/src/web/paths";

export type { KitMessages };

/** The two languages next-kit speaks. */
export type KitLocale = "es" | "en";

/** A language from anything: "en" is English, everything else (missing, "fr", "es-CR") Spanish. */
export const kitLocale = (value: unknown): KitLocale => (value === "en" ? "en" : "es");

/** next-kit's words in a language (Spanish unless `locale` is "en"). */
export const kitWords = (locale?: unknown): KitMessages => (kitLocale(locale) === "en" ? en : es);

/** Builds a same-site address in one language from its Spanish form ("/cuenta"). */
export type PathOf = (path: string) => string;

/** The path builder of a language: the shop's `localePath`; Spanish leaves addresses as they are. */
export function languagePath(locale?: unknown): PathOf {
  return kitLocale(locale) === "en" ? (path) => localePath("en", path) : (path) => path;
}

/** The language as packages/db names it, for a database code's message. */
export const dbLocale = (locale?: unknown): "es-CR" | "en" =>
  kitLocale(locale) === "en" ? "en" : "es-CR";

/**
 * What a shared page or helper is given: the language and, where it links or
 * redirects, the path builder (defaults: Spanish, and `languagePath` of the
 * language).
 */
export interface Language {
  locale?: KitLocale;
  path?: PathOf;
}

/** A `Language` with both parts filled in. */
export function language(given: Language = {}): { locale: KitLocale; path: PathOf } {
  const locale = kitLocale(given.locale);
  return {
    locale,
    path: typeof given.path === "function" ? given.path : languagePath(locale),
  };
}
