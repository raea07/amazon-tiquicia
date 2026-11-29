/**
 * The shop's addresses in two languages (owner decision D8): Spanish keeps
 * today's addresses (`/pedidos/YT-100018`), English is the same address with
 * `/en` in front (`/en/pedidos/YT-100018`). The path segments stay Spanish in
 * both languages.
 *
 * Pure functions with no run-time import, so the shop's proxy, its server
 * code, its client components and the browser journeys (tools/e2e, which
 * load this file with plain Node) share them. Pages never write `/en` by
 * hand: a link goes through the shop's `Link` (apps/web
 * components/shell/link.tsx), and a redirect or an address written in a
 * string goes through `localePath`.
 */

/** The two languages ("es" | "en"), as packages/i18n names them. */
export type ShopLocale = "es" | "en";

/** The request header the proxy sets on every page and action request: the language of the address. */
export const LOCALE_HEADER = "x-yuntera-locale";

/**
 * The cookie that remembers a language the visitor chose (D7 A). It holds
 * only "es" or "en". The proxy reads it for the bare home page alone: a
 * visitor who chose English and types the shop's address gets the English
 * home page. Every other address shows the language it carries.
 */
export const LOCALE_COOKIE = "yt_idioma";

/** The address of the language switch (app/idioma/route.ts). */
export const SWITCH_PATH = "/idioma";

/** The language whose address carries no prefix. */
const PLAIN: ShopLocale = "es";

/** True for a value that names one of the two languages. */
export const isShopLocale = (value: unknown): value is ShopLocale =>
  value === "es" || value === "en";

/** The other language: what the one-line offer proposes. */
export const otherLocale = (locale: ShopLocale): ShopLocale => (locale === "en" ? "es" : "en");

/** The `lang` attribute and `hreflang` of a language: Costa Rican Spanish, or English. */
export const htmlLang = (locale: ShopLocale): string => (locale === "en" ? "en" : "es-CR");

/**
 * Reads the language of an address and the address without it:
 * "/en/carrito" → { locale: "en", path: "/carrito" }, "/en" → "/",
 * "/carrito" → Spanish. `explicit` is true when the address names Spanish
 * itself ("/es/…"), which the proxy sends to the plain address.
 */
export function splitLocale(pathname: string): {
  locale: ShopLocale;
  path: string;
  explicit: boolean;
} {
  for (const locale of ["en", "es"] as const) {
    const prefix = `/${locale}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return { locale, path: pathname.slice(prefix.length) || "/", explicit: locale === PLAIN };
    }
  }
  return { locale: PLAIN, path: pathname, explicit: false };
}

/** True for an address inside the shop ("/…"), not another site ("//…", "https:…") nor a fragment. */
const isShopAddress = (href: string) => href.startsWith("/") && !href.startsWith("//");

/**
 * The address of a shop page in a language: `localePath("en", "/carrito")` →
 * "/en/carrito", `localePath("en", "/")` → "/en", `localePath("en",
 * "/buscar?q=cafe")` → "/en/buscar?q=cafe", `localePath("es", "/carrito")` →
 * "/carrito". An address that already names a language keeps it, so a return
 * address read from a request is never prefixed twice. Anything that is not
 * a shop address (another site, "#…", "mailto:") comes back as it was.
 */
export function localePath(locale: ShopLocale, href: string): string {
  if (!isShopAddress(href)) return href;
  const end = href.search(/[?#]/);
  const pathname = end === -1 ? href : href.slice(0, end);
  const rest = end === -1 ? "" : href.slice(end);
  const split = splitLocale(pathname);
  if (split.locale !== PLAIN || split.explicit) return href;
  if (locale === PLAIN) return href;
  return `/${locale}${pathname === "/" ? "" : pathname}${rest}`;
}

/**
 * The same page in another language: `switchedPath("/en/p/cafe?x=1", "es")` →
 * "/p/cafe?x=1". What the one-line offer links to.
 */
export function switchedPath(href: string, to: ShopLocale): string {
  if (!isShopAddress(href)) return localePath(to, "/");
  const end = href.search(/[?#]/);
  const pathname = end === -1 ? href : href.slice(0, end);
  const rest = end === -1 ? "" : href.slice(end);
  return localePath(to, `${splitLocale(pathname).path}${rest}`);
}

/**
 * The address of the language switch that remembers the choice and then
 * opens `back` in that language: "/idioma?a=en&volver=%2Fcarrito".
 */
export const switchHref = (to: ShopLocale, back: string): string =>
  `${SWITCH_PATH}?a=${to}&volver=${encodeURIComponent(switchedPath(back, to))}`;
