import { formatDay, formatNumber, formatPrice } from "@yuntera/core";
import type { ShopOffer, ShopProductPage } from "@yuntera/db";
import { type Locale, localePath, type WebMessages } from "@yuntera/i18n";
import {
  carretaButtonClass,
  cx,
  FieldSelect,
  KEEP,
  RatingStars,
  Rows,
  stepWithWeight,
  Tag,
  TYPE,
  VariantChoice,
} from "@yuntera/ui";
import type { Route } from "next";
import { BREADCRUMB_LINE, keepUnitsTogether } from "@/components/catalog-listing";
import { type GalleryImage, type GalleryWords, ProductGallery } from "@/components/product-gallery";
import { ShopBreadcrumb } from "@/components/shared/navigation";
import { ProductGrid } from "@/components/shared/product-card";
import { LoadingBlocks } from "@/components/shared/states";
import Link from "@/components/shell/link";
import { ZoneFreshness } from "@/components/zone-freshness";
import { BuyBox, OtherOffers } from "./product-buy";
import { ProductReviews } from "./product-reviews";

type Sku = ShopProductPage["skus"][number];

/** At most this many variants are choice rows; more go in a select (§5.33). */
const VARIANT_ROWS = 6;

/**
 * The product page's template (T3, SISTEMA.md §8, `producto.html`), fed by
 * the page's data (app/[lang]/p/[slug]/page.tsx):
 *
 * - 390 px: the title beside a 128 px photo (above it under 360 px), the buy
 *   box as a band full width, then the description and its facts as rows,
 *   the other offers, the reviews and similar products. Once the buy box has
 *   scrolled away a bar keeps the price and «Agregar al carrito».
 * - 1280 px: photo · title, description and facts · buy box (340 px).
 */
export function ProductView({
  product,
  sku,
  images,
  featured,
  others,
  chosenLocation,
  postalCode,
  words,
  locale,
  now,
}: {
  product: ShopProductPage;
  sku: Sku | undefined;
  images: GalleryImage[];
  featured: ShopOffer | undefined;
  others: ShopOffer[];
  chosenLocation: boolean;
  postalCode: string;
  words: WebMessages;
  locale: Locale;
  /** The moment of the request, for the variants' short day form (§10.4). */
  now: Date;
}) {
  const p = words.catalogue.product;
  const nameOf = (c: { name_es: string; name_en: string }) =>
    locale === "en" ? c.name_en : c.name_es;
  const score = product.rating_count > 0 ? product.rating_sum / product.rating_count : null;
  const facts = factsOf(product.bullet_points);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <ShopBreadcrumb
          words={words.shell}
          trail={product.breadcrumbs.map((crumb) => ({
            key: crumb.slug,
            label: nameOf(crumb),
            href: `/c/${crumb.slug}`,
          }))}
          className={BREADCRUMB_LINE}
        />

        <div className="grid grid-cols-[minmax(0,1fr)_--spacing(32)] gap-x-4 gap-y-6 max-narrow:grid-cols-1 desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_--spacing(85)] desk:gap-x-8">
          <div className="col-start-1 row-start-1 flex min-w-0 flex-col gap-2 desk:col-start-2">
            {product.brand ? (
              <p className={cx(stepWithWeight("small", "font-medium"), "text-(--yt-ink-muted)")}>
                {product.brand}
              </p>
            ) : null}
            <h1 className={cx(TYPE.title, KEEP.anywhere)}>{product.title}</h1>
            <a
              href="#resenas"
              className={cx(
                TYPE.small,
                "inline-flex min-h-(--yt-target) w-fit items-center gap-1 text-(--yt-ink) underline underline-offset-3",
              )}
            >
              {/* Decorative (aria-hidden): the words beside it carry the rating; empty when nobody has reviewed it yet. */}
              <RatingStars
                score={score ?? 0}
                className="me-1 inline-block shrink-0 text-(--yt-ink)"
              />
              {score !== null ? (
                <>
                  <span className="font-semibold">
                    {words.shell.card.ratingValue(formatNumber(score, { locale, maxDecimals: 1 }))}
                  </span>
                  <span className="text-(--yt-ink-muted)">
                    {words.shell.card.ratingCount(product.rating_count)}
                  </span>
                </>
              ) : (
                words.shell.card.noReviews
              )}
            </a>
            {product.made_in_cr ? (
              <Tag tone="plain" className="self-start">
                {words.shell.card.madeHere}
              </Tag>
            ) : null}
          </div>

          <div className="col-start-2 row-start-1 min-w-0 max-narrow:col-start-1 max-narrow:row-start-2 desk:col-start-1 desk:row-span-3">
            <ProductGallery
              images={images}
              title={product.title}
              words={galleryWords(p.gallery, images, product.title)}
            />
          </div>

          <ZoneFreshness
            postalCode={postalCode}
            updating={words.catalogue.zone.updating}
            className="col-span-2 row-start-2 min-w-0 max-narrow:col-span-1 max-narrow:row-start-3 desk:col-span-1 desk:col-start-3 desk:row-span-3 desk:row-start-1"
          >
            <BuyBox
              product={product}
              featured={featured}
              chosenLocation={chosenLocation}
              words={p}
              shell={words.shell}
              locale={locale}
              variants={
                product.skus.length > 1 ? (
                  <Variants product={product} sku={sku} words={p} locale={locale} now={now} />
                ) : null
              }
            />
          </ZoneFreshness>

          <div className="col-span-2 row-start-3 flex min-w-0 flex-col gap-4 max-narrow:col-span-1 max-narrow:row-start-4 desk:col-span-1 desk:col-start-2 desk:row-start-2">
            {product.description ? (
              <p className={cx(TYPE.body, KEEP.breakWord, "whitespace-pre-line")}>
                {product.description}
              </p>
            ) : null}
            {facts.rows.length > 0 ? <Rows items={facts.rows} /> : null}
            {facts.lines.length > 0 ? (
              <div className="flex flex-col gap-2">
                {facts.lines.map((line) => (
                  <p key={line} className={TYPE.body}>
                    {line}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <OtherOffers
        offers={others}
        featured={featured}
        words={p}
        shell={words.shell}
        locale={locale}
      />

      <ProductReviews product={product} words={p} locale={locale} />

      <div>
        <Link
          href={
            `/reportar?producto=${product.id}&volver=${encodeURIComponent(`/p/${product.slug}`)}` as Route
          }
          className={cx(
            TYPE.body,
            "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3",
          )}
        >
          {p.report}
        </Link>
      </div>

      {product.related.length > 0 ? (
        <section
          aria-labelledby="relacionados"
          className="flex flex-col gap-3 border-t border-(--yt-rule) pt-6"
        >
          <h2 id="relacionados" className={TYPE.section}>
            {product.related.some((r) => r.kind === "bought_together")
              ? p.boughtTogether
              : p.similar}
          </h2>
          <ProductGrid
            products={product.related.slice(0, 4).map(keepUnitsTogether)}
            words={words.shell.card}
            locale={locale}
          />
        </section>
      ) : null}
    </div>
  );
}

/** Builds the gallery's words for these pictures (call it in the server page). */
export function galleryWords(
  words: WebMessages["catalogue"]["product"]["gallery"],
  images: GalleryImage[],
  title: string,
): GalleryWords {
  const count = images.length;
  return {
    label: words.label(title),
    roleCarousel: words.roleCarousel,
    rolePhoto: words.rolePhoto,
    keys: words.keys,
    previous: words.previous,
    next: words.next,
    thumbnails: words.thumbnails,
    none: words.none,
    positions: images.map((_, i) => words.position(i + 1, count)),
    counters: images.map((_, i) => words.counter(i + 1, count)),
    shows: images.map((image, i) => words.show(i + 1, image.alt || title)),
  };
}

/**
 * The product's facts as rows (§5.10: «Batería · Hasta 24 horas…»): a line
 * written «Term: value» becomes a row; any other line stays a sentence.
 */
function factsOf(points: readonly string[]) {
  const rows: { key: string; term: string; value: string }[] = [];
  const lines: string[] = [];
  for (const point of points) {
    const at = point.indexOf(": ");
    if (at > 0 && at <= 40) {
      rows.push({ key: point, term: point.slice(0, at), value: point.slice(at + 2) });
    } else {
      lines.push(point);
    }
  }
  return { rows, lines };
}

/**
 * The product's variants (§5.33): up to six as choice rows that are links
 * (`?v=`, answered by the server, no client state), each with its price and
 * when it arrives; more as a labelled select sent with «Ver esta opción».
 */
function Variants({
  product,
  sku,
  words,
  locale,
  now,
}: {
  product: ShopProductPage;
  sku: Sku | undefined;
  words: WebMessages["catalogue"]["product"];
  locale: Locale;
  now: Date;
}) {
  const options = product.skus.map((option) => {
    const offers = option.offers.filter((o) => o.available > 0);
    const best = [...offers].sort((a, b) => a.price_minor - b.price_minor)[0];
    const when = best?.promise ? variantArrival(best.promise, words, locale, now) : null;
    return {
      key: option.id,
      code: option.code,
      href: localePath(locale, `/p/${product.slug}?v=${encodeURIComponent(option.code)}`),
      name: option.variant_name,
      sentence: best
        ? words.variantSentence(formatPrice(best.price_minor), when)
        : words.variantSoldOut,
      current: option.id === sku?.id,
      unavailable: !best,
    };
  });
  if (options.length <= VARIANT_ROWS) {
    return <VariantChoice legend={words.variants} options={options} />;
  }
  return (
    <form
      action={localePath(locale, `/p/${product.slug}`)}
      method="get"
      className="flex flex-col gap-3"
    >
      <FieldSelect id="variante" name="v" label={words.variantsSelect} defaultValue={sku?.code}>
        {options.map((option) => (
          <option key={option.key} value={option.code} disabled={option.unavailable}>
            {`${option.name} · ${option.sentence}`}
          </option>
        ))}
      </FieldSelect>
      <button type="submit" className={carretaButtonClass({ kind: "outline" })}>
        {words.showVariant}
      </button>
    </form>
  );
}

/**
 * When a variant arrives, in core's short day form as §5.33 writes it
 * («llega el viernes 27», «llega mañana»), with both ends of a range the
 * database promised («entre el viernes 27 y el sábado 28»).
 */
function variantArrival(
  promise: NonNullable<ShopOffer["promise"]>,
  words: WebMessages["catalogue"]["product"],
  locale: Locale,
  now: Date,
): string {
  const day = (date: string) => formatDay(date, { locale, now });
  // The short form writes «hoy» or «mañana» instead of a weekday and a number.
  const isWord = (text: string) => !/\d/.test(text);
  const last = day(promise.latest);
  if (promise.earliest === promise.latest) return words.variantOn(last, isWord(last));
  const first = day(promise.earliest);
  return words.variantBetween(first, isWord(first), last, isWord(last));
}

/** The product page while it is read (§11): the shapes of title, photo and buy box. */
export function ProductLoading({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-6 desk:grid desk:grid-cols-3 desk:gap-8">
      <span className="sr-only">{label}</span>
      <div className="aspect-square bg-(--yt-band)" />
      <LoadingBlocks lines={3} />
      <div className="h-64 bg-(--yt-band)" />
    </div>
  );
}
