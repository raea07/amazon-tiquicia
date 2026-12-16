import { formatDay, formatPrice, formatQuantity } from "@yuntera/core";
import type { ShopOffer, ShopProductPage } from "@yuntera/db";
import { type Locale, localePath, type WebMessages } from "@yuntera/i18n";
import { ShopLogo } from "@yuntera/next-kit/shop-logo";
import { ArrivalDate, cx, Notice, Rows, SellerBlock, stepWithWeight, Tag, TYPE } from "@yuntera/ui";
import type { Route } from "next";
import type { ReactNode } from "react";
import { AddToCart, type AddToCartWords, StickyBuy } from "@/components/add-to-cart";
import { ShopPrice } from "@/components/shared/price";
import { ZoneNotice } from "@/components/shared/zone-notice";
import Link from "@/components/shell/link";

type ProductWords = WebMessages["catalogue"]["product"];

/** The words the buy forms need, from the product page's words. */
export function cartWords(words: ProductWords): AddToCartWords {
  return {
    quantity: words.quantity,
    addToCart: words.addToCart,
    addOffer: words.addOffer,
    adding: words.adding,
    goToCart: words.goToCart,
  };
}

/**
 * When an offer arrives, as the database promised it (never a date the
 * promise would not give): «el viernes 27 de noviembre», or «entre el … y
 * el …» for a range; the long form of §10.4 by core's formatDay.
 */
export function arrivalText(
  promise: ShopOffer["promise"],
  words: ProductWords,
  locale: Locale,
): string | null {
  if (!promise) return null;
  const day = (date: string) => formatDay(date, { form: "long", locale });
  return promise.earliest === promise.latest
    ? words.arrivesOn(day(promise.latest))
    : words.arrivesBetween(day(promise.earliest), day(promise.latest));
}

/** «Llega el viernes 27 de noviembre» in achiote (§4.2); the date itself carries `offer-arrival`. */
function Arrival({ when, words }: { when: string; words: ProductWords }) {
  return (
    <p className={stepWithWeight("h3", "font-semibold")}>
      <ArrivalDate form="line">
        {words.arrives} <span data-testid="offer-arrival">{when}</span>
      </ArrivalDate>
    </p>
  );
}

/** Who sells it, as a person with a trade (§4.4): «Vendido por <link>», then who delivers it. */
function OfferSeller({
  offer,
  words,
  locale,
}: {
  offer: ShopOffer;
  words: ProductWords;
  locale: Locale;
}) {
  return (
    <SellerBlock
      frame="inList"
      lead={words.soldBy}
      name={offer.seller.trade_name}
      href={localePath(locale, `/tienda/${offer.seller.slug}`)}
      trade={offer.fulfillment === "platform" ? words.fromWarehouse : words.fromSeller}
      logo={
        offer.seller.logo ? (
          <ShopLogo logo={offer.seller.logo} name={offer.seller.trade_name} size={48} />
        ) : undefined
      }
    />
  );
}

/** «−20 %» when the regular price is higher (a plain stamp with the number, §2.5.1 promo). */
function discountOf(offer: ShopOffer, words: ProductWords, locale: Locale): string | null {
  if (!offer.list_price_minor || offer.list_price_minor <= offer.price_minor) return null;
  const percent = Math.round((1 - offer.price_minor / offer.list_price_minor) * 100);
  return percent > 0 ? words.discount(formatQuantity(percent, "%", { locale })) : null;
}

/**
 * The buy box (T3, `producto.html`): on band, full width under the title on
 * a phone and a 340 px column from 900 px. Price, the arrival date in
 * achiote, the variant choice (§5.33), the quantity and «Agregar al carrito» (the page's only primary
 * button), the shipping sentence, the seller, then returns, warranty and
 * payment as rows. Its accessible name is «Comprar».
 */
export function BuyBox({
  product,
  featured,
  chosenLocation,
  words,
  shell,
  locale,
  variants,
}: {
  product: ShopProductPage;
  featured: ShopOffer | undefined;
  chosenLocation: boolean;
  words: ProductWords;
  shell: WebMessages["shell"];
  locale: Locale;
  /** The variant choice (§5.33), drawn in the box above the quantity. */
  variants?: ReactNode;
}) {
  const zone = product.zone;
  const when = featured ? arrivalText(featured.promise, words, locale) : null;
  const discount = featured ? discountOf(featured, words, locale) : null;
  return (
    <aside
      id="comprar"
      aria-label={words.buy}
      className="-mx-(--yt-space-4) flex flex-col gap-4 bg-(--yt-band) p-4 desk:mx-0 desk:p-6"
    >
      {featured ? (
        <>
          <div className="flex flex-col gap-1">
            <div className="flex flex-col gap-2">
              {/* A block, not a flex item: in a column the xl price's 14em
                  basis would become its height (a blank band under it). */}
              <div className="min-w-0 [&>span]:block">
                <ShopPrice
                  amountMinor={featured.price_minor}
                  regularMinor={featured.list_price_minor}
                  size="xl"
                  locale={locale}
                  words={shell}
                />
              </div>
              {discount ? (
                <Tag tone="discount" className="self-start">
                  {discount}
                </Tag>
              ) : null}
            </div>
            <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.finalPrice}</p>
          </div>

          {when ? (
            <div className="flex flex-col gap-1">
              <Arrival when={when} words={words} />
              <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.ownDrivers}</p>
            </div>
          ) : null}

          {zone && !zone.active ? (
            <ZoneNotice words={shell} returnTo={`/p/${product.slug}`} />
          ) : null}

          {variants}

          {featured.available > 0 ? (
            <div className="flex flex-col gap-3">
              {featured.available <= 3 ? (
                <Tag tone="warn" className="self-start">
                  {featured.available === 1
                    ? words.oneLeft
                    : words.fewLeft(formatQuantity(featured.available, "unit", { locale }))}
                </Tag>
              ) : null}
              <AddToCart
                offerId={featured.offer_id}
                available={featured.available}
                formId="comprar-formulario"
                words={cartWords(words)}
              />
            </div>
          ) : (
            <Notice kind="info" title={words.soldOutNow}>
              {words.soldOutNowBody}
            </Notice>
          )}

          {zone?.active ? (
            <p className={TYPE.small}>
              {zone.free_shipping_threshold_minor
                ? words.shippingFree(
                    formatPrice(zone.shipping_fee_minor),
                    formatPrice(zone.free_shipping_threshold_minor),
                  )
                : words.shipping(formatPrice(zone.shipping_fee_minor))}{" "}
              {chosenLocation ? null : (
                <Link
                  href={`/zona?siguiente=${encodeURIComponent(`/p/${product.slug}`)}` as Route}
                  className="text-(--yt-link) underline underline-offset-3"
                >
                  {words.chooseZone}
                </Link>
              )}
            </p>
          ) : null}

          <OfferSeller offer={featured} words={words} locale={locale} />

          {featured.available > 0 ? (
            <StickyBuy
              boxId="comprar"
              formId="comprar-formulario"
              price={<ShopPrice amountMinor={featured.price_minor} locale={locale} words={shell} />}
              label={words.stickyLabel}
              button={words.addToCart}
            />
          ) : null}
        </>
      ) : (
        <>
          <Notice kind="info" title={words.unavailableTitle}>
            {words.unavailableBody}
          </Notice>
          {variants}
        </>
      )}

      <Rows
        items={[
          { key: "devolucion", term: words.returnsTerm, value: words.returns },
          {
            key: "garantia",
            term: words.warrantyTerm,
            value:
              product.warranty_months > 1
                ? words.warrantySeller(formatQuantity(product.warranty_months, "month", { locale }))
                : words.warrantyLaw,
          },
          { key: "pago", term: words.paymentTerm, value: words.payment },
        ]}
      />
    </aside>
  );
}

/**
 * The other offers of the product (T3): one row each with its price and
 * discount, the seller, when it arrives («Llega antes» when sooner than the
 * buy box's) and «Agregar esta oferta al carrito» (outline). Named «Otras
 * ofertas de este producto».
 */
export function OtherOffers({
  offers,
  featured,
  words,
  shell,
  locale,
}: {
  offers: readonly ShopOffer[];
  featured: ShopOffer | undefined;
  words: ProductWords;
  shell: WebMessages["shell"];
  locale: Locale;
}) {
  if (offers.length === 0) return null;
  const featuredLatest = featured?.promise?.latest ?? null;
  return (
    <section
      aria-labelledby="otras-ofertas"
      className="flex flex-col gap-3 border-t border-(--yt-rule) pt-6"
    >
      <h2 id="otras-ofertas" className={TYPE.section}>
        {words.offersHeading(offers.length)}
      </h2>
      <p className={cx(TYPE.small, "max-w-3xl text-(--yt-ink-muted)")}>
        {words.offersExplain}{" "}
        <Link
          href="/ayuda#como-ordenamos"
          className="text-(--yt-link) underline underline-offset-3"
        >
          {words.offersHow}
        </Link>
      </p>
      <ul className="m-0 list-none p-0">
        {offers.map((offer) => {
          const when = arrivalText(offer.promise, words, locale);
          const discount = discountOf(offer, words, locale);
          const sooner =
            featuredLatest !== null &&
            offer.promise !== null &&
            offer.promise.latest < featuredLatest;
          return (
            <li
              key={offer.offer_id}
              className="grid gap-3 border-b border-(--yt-rule) py-4 desk:grid-cols-4 desk:items-center desk:gap-6"
            >
              <div className="flex flex-col gap-2">
                <ShopPrice
                  amountMinor={offer.price_minor}
                  regularMinor={offer.list_price_minor}
                  locale={locale}
                  words={shell}
                />
                {discount ? (
                  <Tag tone="discount" className="self-start">
                    {discount}
                  </Tag>
                ) : null}
              </div>
              <OfferSeller offer={offer} words={words} locale={locale} />
              <div className="flex flex-col items-start gap-1">
                {sooner ? <ArrivalDate form="stamp">{words.arrivesSooner}</ArrivalDate> : null}
                {when ? <Arrival when={when} words={words} /> : null}
              </div>
              <div>
                {offer.available > 0 ? (
                  <AddToCart
                    offerId={offer.offer_id}
                    available={offer.available}
                    form="offer"
                    words={cartWords(words)}
                  />
                ) : (
                  <Tag tone="ended">{words.soldOut}</Tag>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
