import { htmlLang, LOCALES, type Locale, localePath } from "@yuntera/i18n";
import type { Metadata } from "next";

/** The shop's own address, for absolute links in the head and the sitemap. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

/** An absolute address of the shop: `absoluteUrl("/en/carrito")`. */
export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;

/**
 * Every language version of a page, as search engines want them: each
 * version lists itself and the other, with absolute addresses, and the
 * Spanish one is also the version for any other language (`x-default`).
 * `{ "es-CR": "https://…/p/x", en: "https://…/en/p/x", "x-default": … }`.
 */
export function languageVersions(path: string): Record<string, string> {
  const versions: Record<string, string> = {};
  for (const locale of LOCALES) versions[htmlLang(locale)] = absoluteUrl(localePath(locale, path));
  versions["x-default"] = absoluteUrl(localePath("es", path));
  return versions;
}

/**
 * The canonical and alternate-language links of a public page, for its
 * metadata: `alternates: languageAlternates(locale, `/p/${slug}`)`. `path`
 * is the page's Spanish address (without /en); the canonical is the page's
 * own language version.
 */
export function languageAlternates(
  locale: Locale,
  path: string,
): NonNullable<Metadata["alternates"]> {
  return {
    canonical: absoluteUrl(localePath(locale, path)),
    languages: languageVersions(path),
  };
}
