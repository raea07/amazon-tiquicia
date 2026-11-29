import { formatNumber } from "@yuntera/core";
import { type Locale, localePath, type WebMessages } from "@yuntera/i18n";
import { ProductImage } from "@yuntera/next-kit/product-image";
import { ProductCard as CarretaProductCard } from "@yuntera/ui";
import { getLocale, getWords } from "@/lib/words";

/** The fields a card needs; search results, a shop's page and "related products" all provide them. */
export interface CardProduct {
  slug: string;
  title: string;
  image_path: string | null;
  min_price_minor: number;
  list_price_minor: number | null;
  in_stock: boolean;
  rating_sum: number;
  rating_count: number;
  fulfilled_by_platform: boolean;
  made_in_cr?: boolean;
  brand_name?: string | null;
}

/** What a card writes: the shell's card words and the language of the figures. */
export interface CardWords {
  words: WebMessages["shell"]["card"];
  locale: Locale;
}

/** «4,5» in Spanish, «4.5» in English: the rating's score with one decimal at most (core's marks). */
function scoreText(score: number, locale: Locale): string {
  return formatNumber(score, { locale, maxDecimals: 1 });
}

/**
 * One product as the shop draws it (SISTEMA.md §5.7), on the Carreta card of
 * packages/ui: the 1:1 photo on photo ground with «Hecho en Costa Rica», the
 * brand, the name (the whole card is its link), the written rating, the
 * price (struck regular price when higher), and who delivers it: «Entregado
 * por Yuntera» in achiote, «Enviado por el vendedor», or «Agotado por ahora».
 * It keeps the role `article` and the name as a level-3 heading.
 */
export function ProductCard({
  product,
  priority = false,
  words,
  locale,
}: { product: CardProduct; priority?: boolean } & CardWords) {
  // The plain average of the stars given, as the reviews write it (not the ranking score).
  const score = product.rating_count > 0 ? product.rating_sum / product.rating_count : null;
  return (
    <CarretaProductCard
      href={localePath(locale, `/p/${product.slug}`)}
      name={product.title}
      brand={product.brand_name ?? undefined}
      locale={locale}
      amountMinor={product.min_price_minor}
      regular={
        product.list_price_minor && product.list_price_minor > product.min_price_minor
          ? { amountMinor: product.list_price_minor, label: words.regularPrice }
          : undefined
      }
      madeHere={product.made_in_cr ? words.madeHere : undefined}
      rating={
        score !== null
          ? {
              score,
              value: words.ratingValue(scoreText(score, locale)),
              count: words.ratingCount(product.rating_count),
            }
          : // Said in words when nobody has reviewed it yet (the stars stay empty).
            { score: 0, value: words.noReviews, count: "" }
      }
      // The ui card has no availability line: an unavailable product says so
      // where the seller line goes (needsFromOthers: an `availability` slot).
      soldBy={
        !product.in_stock
          ? words.outOfStock
          : product.fulfilled_by_platform
            ? undefined
            : words.shippedBySeller
      }
      delivery={
        product.in_stock && product.fulfilled_by_platform
          ? { form: "delivered", text: words.deliveredByUs }
          : undefined
      }
      image={
        product.image_path ? (
          <ProductImage
            path={product.image_path}
            alt=""
            sizes="(min-width: 900px) 18rem, 50vw"
            priority={priority}
            className="size-full object-contain"
          />
        ) : null
      }
    />
  );
}

/**
 * A grid of cards (§5.7, §6): 2 across under 900 px, 4 from 900 px (a page
 * with a filters column passes `columns={3}`); gaps 24 and 32 px. A server
 * component that reads the shop's words itself; inside a cached read, pass
 * `words` and `locale` (lib/words.ts `wordsFor`).
 */
export async function ProductGrid({
  products,
  columns = 4,
  words,
  locale,
}: {
  products: CardProduct[];
  columns?: 3 | 4;
} & Partial<CardWords>) {
  const cardWords = words ?? (await getWords()).shell.card;
  const cardLocale = locale ?? (await getLocale());
  return (
    <ul
      className={`grid grid-cols-2 gap-6 desk:gap-8 ${columns === 3 ? "desk:grid-cols-3" : "desk:grid-cols-4"}`}
    >
      {products.map((product, index) => (
        <li key={product.slug} className="min-w-0">
          <ProductCard
            product={product}
            priority={index < 4}
            words={cardWords}
            locale={cardLocale}
          />
        </li>
      ))}
    </ul>
  );
}
