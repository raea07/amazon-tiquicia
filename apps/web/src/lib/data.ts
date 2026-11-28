import "server-only";
import type { CatalogSearchInput } from "@yuntera/db";
import {
  CATALOG_TAG,
  CATEGORIES_TAG,
  CATEGORY_MENU_TAG,
  DISTRICTS_TAG,
  productPageTags,
  shopPageTags,
  suggestionTags,
} from "@yuntera/next-kit/cache-tags";
import { cacheLife, cacheTag } from "next/cache";
import { publicApi } from "./supabase";

/**
 * Catalogue reads, shared by every visitor and therefore cached.
 *
 * Lifetimes are chosen by how wrong a stale answer can be:
 *   - Categories and districts change by deploy or by staff action: hours/days
 *     (the refresh endpoint drops categories when staff change them).
 *   - Prices, stock and search results: the `minutes` profile (revalidated every
 *     minute in the background). A shopper can briefly see a price or "in stock"
 *     that just changed; that is safe because checkout re-prices and re-checks
 *     stock in the database and refuses with a clear message if they differ.
 *
 * Nothing user-specific may be read here — these results are served to everyone.
 *
 * Tags (packages/next-kit/src/cache-tags.ts): every catalogue read carries
 * `catalog`, which only the protected refresh endpoint drops; a product page
 * also carries its product and its offers, which the shop's own actions drop
 * when they change them, and nothing more.
 */

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  // Dropped by the refresh endpoint when staff change categories.
  cacheTag(CATEGORIES_TAG);
  return publicApi().listCategories();
}

/**
 * The same list for the menu in the header and on the home page, which are
 * part of every page's prepared shell: its own tag, refreshed in the background
 * when categories change, so the shells are never thrown away.
 */
export async function getMenuCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATEGORY_MENU_TAG);
  return publicApi().listCategories();
}

/** The brands of the listing filter, in a category and below it when one is given. */
export async function getBrands(categorySlug: string | null) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return publicApi().listBrands(categorySlug);
}

export async function getDistricts() {
  "use cache";
  cacheLife("days");
  // Dropped by the refresh endpoint when staff change a zone or a district.
  cacheTag(DISTRICTS_TAG);
  return publicApi().listDistricts();
}

/**
 * The delivery estimate of a district (zone, earliest and latest day, fee),
 * as the database computes it with its holidays and capacity: what the
 * delivery strip may promise (lib/delivery-strip.ts). It depends on the
 * clock, so `hour` (core `promiseHour`) keys the cache, as on product pages;
 * dropped with the districts when staff change a zone.
 */
export async function getDeliveryEstimate(postalCode: string, _hour: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(DISTRICTS_TAG);
  return publicApi().deliveryEstimate(postalCode);
}

export async function searchCatalog(input: CatalogSearchInput) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  return publicApi().searchProducts(input);
}

/**
 * A product page for a district. Its offers carry their delivery promise,
 * which also depends on the clock: pass `hour` (promiseHour from
 * @yuntera/core, the Costa Rica date and hour) so an answer is never served
 * after the hour it was computed for, at a zone's cutoff or at midnight. The
 * page then gives the same date as the cart, which reads it live
 * (cart_alternatives). The argument only keys the cache.
 */
export async function getProductPage(
  slug: string,
  postalCode: string | null,
  _hour: string | null = null,
) {
  "use cache";
  cacheLife("minutes");
  const product = await publicApi().getProduct(slug, postalCode);
  const offers = product?.skus.flatMap((sku) => sku.offers.map((offer) => offer.offer_id)) ?? [];
  cacheTag(...productPageTags(slug, offers));
  return product;
}

export async function getSuggestions(prefix: string) {
  "use cache";
  cacheLife("minutes");
  // Tagged so a take-down drops the suggestions too (WEB-6).
  cacheTag(...suggestionTags());
  return publicApi().suggestProducts(prefix, 6);
}

/** A shop's public page: dropped with the catalogue (a logo or description approved, a shop suspended). */
export async function getShopPage(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(...shopPageTags(slug));
  return publicApi().getShop(slug);
}
