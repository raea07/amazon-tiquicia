/**
 * The words on screen, in Spanish and English (SISTEMA.md §19.6).
 *
 * Each app gets `src/<app>/es.ts` and `en.ts` (apps: web, seller, ops, field,
 * shop, sellerApp, driver, warehouse) and the words more than one app shows
 * live in `shared`. Every `es` object is written `as const`; its `en` twin is
 * typed `Messages<typeof es>`, so a missing or extra key fails typecheck.
 * Status words are not here: they stay in packages/core (§4.3), because the
 * database, the e-mails and the journeys share them.
 *
 * Shaped like packages/core: the source is consumed directly by Next.js and
 * Metro, with no build step, and the module has no run-time import.
 */

/** The two languages of the apps. Spanish is the default everywhere. */
export type Locale = "es" | "en";

export const LOCALES: readonly Locale[] = ["es", "en"];

export const DEFAULT_LOCALE: Locale = "es";

/** True for a value that names one of the two languages ("es", "en"). */
export function isLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

/**
 * The type of a language's words, made from the Spanish object: the same
 * keys at every level; a string stays a string, and a function that builds a
 * sentence keeps its parameters («(n: number) => string»).
 */
export type Messages<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends (...args: infer A) => string
      ? (...args: A) => string
      : Messages<T[K]>;
};

/**
 * Words several apps show (the shells' «Saltar al contenido», «Secciones»,
 * «Cargando…»). Empty until the next-kit owner fills it in step 2b; the
 * owner may move each language into `src/shared/es.ts` and `en.ts`.
 */
const sharedEs = {} as const;

const sharedEn: Messages<typeof sharedEs> = {};

/** The shared words in one language. */
export type SharedMessages = Messages<typeof sharedEs>;

const shared: Readonly<Record<Locale, SharedMessages>> = { es: sharedEs, en: sharedEn };

/** The shared words of a language: `t("es")`. */
export function t(locale: Locale): SharedMessages {
  return shared[locale];
}
