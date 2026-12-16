import { DEFAULT_LOCALE, type Locale, type WebMessages, webWords } from "@yuntera/i18n";

/**
 * The shop's words for the few client components that have no server parent
 * to pass them in: the error pages (error.tsx, global-error.tsx). Everything
 * else gets its words as props from a server component (lib/words.ts).
 *
 * The language is the one the root layout wrote on `<html lang>`; on the
 * server, before there is a document, it is Spanish. When the language
 * routing exists it may give the locale here instead.
 */
export function clientWords(): WebMessages {
  return webWords(documentLocale());
}

function documentLocale(): Locale {
  if (typeof document === "undefined") return DEFAULT_LOCALE;
  return document.documentElement.lang.startsWith("en") ? "en" : DEFAULT_LOCALE;
}
