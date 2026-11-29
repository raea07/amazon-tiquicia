import {
  isPhotoTemplate,
  type OfferCandidate,
  promiseHour,
  selectFeaturedOffer,
} from "@yuntera/core";
import type { ShopOffer as ProductOffer, ShopProductPage as ProductPage } from "@yuntera/db";
import { pictureAddress } from "@yuntera/next-kit/product-image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductLoading, ProductView } from "@/components/catalogue/product-view";
import { ShopStrip } from "@/components/shell/strip";
import { readLocation } from "@/lib/cart";
import { getProductPage } from "@/lib/data";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

/**
 * The product page (T3). This file holds the data: which variant and which
 * offer the buy box shows, the pictures, the metadata and the structured
 * data for search engines. The layout is the template
 * components/catalogue/product-view.tsx; the buy box and the other offers are
 * in product-buy.tsx, the reviews in product-reviews.tsx.
 */

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/p/[slug]">): Promise<Metadata> {
  const [{ slug }, locale, words] = await Promise.all([params, getLocale(), getWords()]);
  const product = await getProductPage(slug, null);
  if (!product) return { title: words.catalogue.product.notFound };
  return {
    title: product.title,
    description: (product.description ?? product.bullet_points.join(". ")).slice(0, 160),
    alternates: languageAlternates(locale, `/p/${slug}`),
    openGraph: {
      title: product.title,
      images: pictures(product)
        .slice(0, 1)
        .map((image) => pictureAddress(image.path)),
    },
  };
}

/**
 * The pictures to show: the approved photos when there are any, otherwise the
 * placeholder drawing (the database returns photos first, then drawings).
 */
function pictures(product: ProductPage) {
  const photos = product.images.filter((image) => isPhotoTemplate(image.path));
  return photos.length > 0 ? photos : product.images;
}

export default async function ProductRoute(props: PageProps<"/[lang]/p/[slug]">) {
  const words = await getWords();
  return (
    <>
      <ShopStrip />
      <div className="shell py-4 desk:py-6">
        <Suspense fallback={<ProductLoading label={words.catalogue.product.loading} />}>
          <Product {...props} />
        </Suspense>
      </div>
    </>
  );
}

/** Turns an offer from the API into the shape the offer rule orders (packages/core/src/offers.ts). */
function toCandidate(offer: ProductOffer): OfferCandidate {
  return {
    offerId: offer.offer_id,
    sellerId: offer.seller.slug,
    priceMinor: offer.price_minor,
    // Shipping is charged per order, not per offer, so it does not separate offers here.
    shippingMinor: 0,
    availableQuantity: offer.available,
    condition: offer.condition,
    listedAt: offer.listed_at,
  };
}

async function Product({ params, searchParams }: PageProps<"/[lang]/p/[slug]">) {
  const [{ slug }, query, location, words, locale] = await Promise.all([
    params,
    searchParams,
    readLocation(),
    getWords(),
    getLocale(),
  ]);
  // The promise dates depend on today: a request-time fact, never baked into a
  // prerender, and the cached page is keyed by the hour they hold for.
  await connection();
  const now = new Date();
  const product = await getProductPage(slug, location.postalCode, promiseHour(now));
  if (!product) notFound();

  const requested = Array.isArray(query.v) ? query.v[0] : query.v;
  const sku =
    product.skus.find((k) => k.code === requested) ??
    product.skus.find((k) => k.offers.some((o) => o.available > 0)) ??
    product.skus[0];

  const offers = sku?.offers ?? [];
  const selection = selectFeaturedOffer(offers.map(toCandidate));
  const byId = new Map(offers.map((offer) => [offer.offer_id, offer]));
  const featured = selection.featured ? byId.get(selection.featured.offerId) : undefined;
  const others = selection.ranked
    .map((candidate) => byId.get(candidate.offerId))
    .filter((offer): offer is ProductOffer => offer !== undefined && offer !== featured);

  return (
    <>
      <ProductView
        product={product}
        sku={sku}
        images={pictures(product)}
        featured={featured}
        others={others}
        chosenLocation={location.chosen}
        postalCode={location.postalCode}
        words={words}
        locale={locale}
        now={now}
      />
      <StructuredData product={product} featured={featured} />
    </>
  );
}

/** Product data for search engines (schema.org), so results can show price and rating. */
function StructuredData({
  product,
  featured,
}: {
  product: ProductPage;
  featured: ProductOffer | undefined;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    image: pictures(product).map((image) => pictureAddress(image.path)),
    aggregateRating:
      product.rating_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: (product.rating_sum / product.rating_count).toFixed(1),
            reviewCount: product.rating_count,
          }
        : undefined,
    offers: featured
      ? {
          "@type": "Offer",
          price: (featured.price_minor / 100).toFixed(2),
          priceCurrency: "CRC",
          availability:
            featured.available > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          seller: { "@type": "Organization", name: featured.seller.trade_name },
        }
      : undefined,
  };
  return (
    <script
      type="application/ld+json"
      // Escaping "<" keeps seller-written text from closing the script element.
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be emitted as raw script content
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
