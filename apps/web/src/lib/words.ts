import "server-only";
import { ApiError } from "@yuntera/db";
import {
  isLocale,
  LOCALE_HEADER,
  type Locale,
  localePath,
  type WebMessages,
  webWords,
} from "@yuntera/i18n";
import { messageOf } from "@yuntera/next-kit/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";

/**
 * Where the shop's server code gets its language and its words (SISTEMA.md
 * §19.6). The language is the address's (D8): today's addresses are Spanish,
 * the same addresses with `/en` in front are English. The proxy turns a plain
 * address into `/es/…` inside the server, so every page sits under the root
 * segment `[lang]` and its prepared shell exists once per language.
 *
 * In a page, a layout, `generateMetadata` or any server component:
 *
 *   const words = await getWords();        // words.shell, words.catalogue …
 *   const locale = await getLocale();      // "es" | "en", for core's formats
 *
 * Both read the root parameter (`next/root-params`), which is part of the
 * prepared shell, not of the request: they need no <Suspense> of their own.
 *
 * In a Server Action, where root parameters cannot be read, use
 * `actionLocale()` / `actionWords()` (the proxy's header of the page that
 * posted), and `actionMessage(locale, error)` for a failure. A route handler
 * under `[lang]` reads the language from its own params instead:
 * `const { lang } = await params; const locale = isShopLocale(lang) ? lang : "es"`.
 *
 * Inside a `'use cache'` function, never call any of these: take the locale
 * as an argument and use `wordsFor(locale)`, so the cache is keyed by
 * language. Catalogue data stays language-free (it carries both names).
 * Client components never import messages: their server parent passes the
 * words they show as props.
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  // The proxy only ever sends "es" or "en" here; anything else is not a page.
  if (!isLocale(value)) notFound();
  return value;
}

/** The shop's words in the page's language. */
export async function getWords(): Promise<WebMessages> {
  return wordsFor(await getLocale());
}

/** The shop's words in a given language (for cached reads, which take the locale as an argument). */
export function wordsFor(locale: Locale): WebMessages {
  return webWords(locale);
}

/** A shop address in the page's language: `await pagePath("/carrito")` → "/en/carrito" on an English page. */
export async function pagePath(path: string): Promise<string> {
  return localePath(await getLocale(), path);
}

/**
 * The language of the page a Server Action was sent from: the proxy writes
 * it on every request (it never trusts one the browser sends). Spanish when
 * it is missing. Route handlers read their `lang` param instead.
 */
export async function actionLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return isLocale(value) ? value : "es";
}

/** The shop's words in the language of the page a Server Action was sent from. */
export async function actionWords(): Promise<WebMessages> {
  return wordsFor(await actionLocale());
}

/**
 * Text that is safe to show for any failure, in a language: the database's
 * message for one of its codes (packages/db holds both languages), or the
 * shop's general sentence for anything else (whose detail goes to the logs,
 * never to the screen).
 */
export function actionMessage(locale: Locale, error: unknown): string {
  if (error instanceof ApiError) return error.userMessage(locale === "en" ? "en" : "es-CR");
  messageOf(error);
  return wordsFor(locale).shell.actions.genericError;
}
