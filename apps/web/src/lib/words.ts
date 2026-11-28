import "server-only";
import { DEFAULT_LOCALE, type Locale, type WebMessages, webWords } from "@yuntera/i18n";

/**
 * Where a server component gets the shop's words (SISTEMA.md §19.6).
 *
 *   const words = await getWords();        // words.shell, words.catalogue …
 *   const locale = await getLocale();      // "es" | "en", for core's formats
 *
 * `getLocale` is the one place that decides the language of a request. Until
 * the language routing exists (English at /en + today's address, D8) it
 * answers Spanish. When it reads the request, a component that calls it reads
 * per-request data and sits inside <Suspense>, like any per-user read.
 *
 * Inside a `'use cache'` function, never call these: take the locale as an
 * argument and use `wordsFor(locale)`, so the cache is keyed by language.
 * Client components never import messages: their server parent passes the
 * words they show as props.
 */
export async function getLocale(): Promise<Locale> {
  return DEFAULT_LOCALE;
}

/** The shop's words in the request's language. */
export async function getWords(): Promise<WebMessages> {
  return wordsFor(await getLocale());
}

/** The shop's words in a given language (for cached reads, which take the locale as an argument). */
export function wordsFor(locale: Locale): WebMessages {
  return webWords(locale);
}
