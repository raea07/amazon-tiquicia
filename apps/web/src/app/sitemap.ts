import { LOCALES, localePath } from "@yuntera/i18n";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getCategories, searchCatalog } from "@/lib/data";
import { absoluteUrl, languageVersions } from "@/lib/seo";

/** How many products one search page lists here, and how many pages at most (a sitemap holds 50 000 addresses). */
const PAGE = 100;
const MAX_PAGES = 100;

/**
 * The shop's public pages for search engines (/sitemap.xml), each in both
 * languages: the Spanish and the English address are each an entry, and
 * each lists both versions (D8; the same versions as each page's head). Only
 * pages that are open to everyone and meant to be found: the home page,
 * Ayuda, the departments with products, and every product on sale. Carts,
 * checkout, orders, the account and search results are not listed (they are
 * marked `noindex`).
 *
 * Read when asked, never while the site is built: it reads the catalogue
 * (cached for a minute, like every catalogue read).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const paths = ["/", "/ayuda"];
  const categories = await getCategories().catch(() => []);
  for (const category of categories) {
    if (category.product_count > 0) paths.push(`/c/${category.slug}`);
  }
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const products = await searchCatalog({ limit: PAGE, offset: page * PAGE }).catch(() => []);
    for (const product of products) paths.push(`/p/${product.slug}`);
    if (products.length < PAGE) break;
  }
  return [...new Set(paths)].flatMap((path) =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      alternates: { languages: languageVersions(path) },
    })),
  );
}
