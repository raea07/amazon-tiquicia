import { cartHasNothingToBuy, formatDay, formatPrice, formatQuantity } from "@yuntera/core";
import type { CartLine, DatedCartAlternative } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { ProductImage } from "@yuntera/next-kit/product-image";
import {
  ArrivalDate,
  CarretaButton,
  CarretaPrice,
  carretaButtonClass,
  cx,
  KEEP,
  Notice,
  QuantityStepper,
  stepWithWeight,
  TYPE,
} from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { updateCartLine } from "@/app/actions";
import { swapCartOffer, undoCartRemoval } from "@/app/cart-actions";
import { ShopSubmit } from "@/components/shared/forms";
import { ShopPrice } from "@/components/shared/price";
import { EmptyState, ErrorState, LoadingBlocks } from "@/components/shared/states";
import { ZoneNotice } from "@/components/shared/zone-notice";
import Link from "@/components/shell/link";
import { ShopStrip } from "@/components/shell/strip";
import { MAX_UNITS_PER_LINE, readCart, readLocation } from "@/lib/cart";
import { readRemovedLine } from "@/lib/cart-problems";
import { publicApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

/**
 * The cart (SISTEMA.md T4, carrito.html): the strip, «Su carrito», the lines
 * (88 px photo, name, shop, unit price, the − n + stepper, «Quitar», the line
 * total) and the summary band under them on a phone, beside them from 900 px.
 * Amounts come from the database's quote, never added up here.
 *
 * The file holds, in order: the page frame, the data read (`Cart`, with the
 * empty and failed states), the template (`CartView`), one line
 * (`CartLineRow`, `UnavailableNote`) and the summary (`CartSummary`).
 */

type Quote = Awaited<ReturnType<ReturnType<typeof publicApi>["checkoutQuote"]>>;

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.purchase.cart.metaTitle, robots: { index: false } };
}

export default async function CartPage() {
  const words = await getWords();
  return (
    <>
      <ShopStrip />
      <div className="shell pt-6 pb-12">
        <h1 className={cx(TYPE.title, KEEP.anywhere, "pb-2")}>{words.purchase.cart.title}</h1>
        {/* The cart is read from this visitor's cookie, so it renders per request. */}
        <Suspense fallback={<LoadingBlocks lines={4} />}>
          <Cart />
        </Suspense>
      </div>
    </>
  );
}

// ── Data and states ─────────────────────────────────────────────────────────

async function Cart() {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const cart = words.purchase.cart;
  const [items, location, removedLine] = await Promise.all([
    readCart(),
    readLocation(),
    readRemovedLine(),
  ]);
  // The line «Quitar» just removed, unless it is already back in the cart.
  const removed =
    removedLine && !items.some((item) => item.offerId === removedLine.offerId) ? removedLine : null;
  if (items.length === 0) {
    const removedLines = removed
      ? await publicApi()
          .cartLines([removed.offerId])
          .catch(() => [])
      : [];
    return (
      <>
        {removed ? <RemovedNotice words={cart.removed} line={removedLines[0] ?? null} /> : null}
        <EmptyState
          title={cart.empty.title}
          action={{ href: "/buscar", label: cart.empty.action }}
          data-testid="cart-empty"
        >
          {cart.empty.body}
        </EmptyState>
      </>
    );
  }

  let view: CartViewProps;
  let removedOne: CartLine | null = null;
  try {
    // Prices and stock are read fresh every time: the cookie only remembers what and how many.
    const api = publicApi();
    // The removed line is read with the others, only for its name in «Quitó … del carrito.».
    const [allLines, quote] = await Promise.all([
      api.cartLines([...items.map((item) => item.offerId), ...(removed ? [removed.offerId] : [])]),
      api.checkoutQuote(items, location.postalCode),
    ]);
    const lines = allLines.filter((line) => line.offer_id !== removed?.offerId);
    removedOne = allLines.find((line) => line.offer_id === removed?.offerId) ?? null;
    const unavailable = lines.filter((line) => !line.buyable).map((line) => line.offer_id);
    // Another shop may still sell what the shopper chose: say so, instead of
    // "gone", with when it would arrive in the district the cart is priced for
    // (the date that offer's product page gives for it). If the other shops
    // cannot be checked, the cart still shows (it never says that nobody else
    // sells the line while that is unknown).
    const alternatives =
      unavailable.length > 0
        ? await api.cartAlternatives(unavailable, location.postalCode).catch(() => null)
        : [];
    view = {
      words,
      locale,
      lines,
      quantityOf: new Map(items.map((item) => [item.offerId, item.quantity])),
      alternatives,
      quote,
      zoneChosen: location.chosen,
    };
  } catch (error) {
    unstable_rethrow(error);
    return (
      <ErrorState
        title={cart.failed.title}
        action={{ href: "/carrito", label: cart.failed.action }}
        data-testid="cart-failed"
      >
        {cart.failed.body}
      </ErrorState>
    );
  }
  return (
    <>
      {removed ? <RemovedNotice words={cart.removed} line={removedOne} /> : null}
      <CartView {...view} />
    </>
  );
}

/**
 * §5.28: after «Quitar», the sentence and «Deshacer», for as long as the
 * shopper stays on the cart (the memory lasts a few minutes; see
 * lib/cart-problems.ts). A product the shopper may not see is not named
 * (decision 66).
 */
function RemovedNotice({
  words,
  line,
}: {
  words: WebMessages["purchase"]["cart"]["removed"];
  line: CartLine | null;
}) {
  return (
    <Notice
      kind="ok"
      className={cx(KEEP.anywhere, "mb-4")}
      data-testid="cart-removed"
      action={
        <form action={undoCartRemoval} className="min-w-0 max-w-full">
          <ShopSubmit kind="linkButton" pendingLabel={words.undoing} data-testid="cart-undo">
            {words.undo}
          </ShopSubmit>
        </form>
      }
    >
      {line?.title ? words.named(line.title) : words.unnamed}
    </Notice>
  );
}

// ── Template ────────────────────────────────────────────────────────────────

interface CartViewProps {
  words: WebMessages;
  locale: Locale;
  lines: CartLine[];
  quantityOf: Map<string, number>;
  /** Null: the other shops could not be checked. */
  alternatives: DatedCartAlternative[] | null;
  quote: Quote;
  zoneChosen: boolean;
}

function CartView({
  words,
  locale,
  lines,
  quantityOf,
  alternatives,
  quote,
  zoneChosen,
}: CartViewProps) {
  const cart = words.purchase.cart;
  const alternativeOf = new Map((alternatives ?? []).map((alt) => [alt.offer_id, alt]));
  return (
    <div className="grid gap-8 desk:grid-cols-[minmax(0,1fr)_auto] desk:items-start">
      <div className="min-w-0">
        <ul aria-label={cart.linesLabel} className="m-0 list-none border-t border-(--yt-rule) p-0">
          {lines.map((line) => (
            <CartLineRow
              key={line.offer_id}
              words={words}
              locale={locale}
              line={line}
              quantity={quantityOf.get(line.offer_id) ?? 1}
              alternative={alternativeOf.get(line.offer_id)}
              alternativesUnread={alternatives === null}
            />
          ))}
        </ul>
        {/* Only lines that can be bought have the stepper. */}
        {lines.some((line) => line.buyable) ? (
          <p className={cx(TYPE.small, "pt-3 text-(--yt-ink-muted)")}>{cart.stepperHint}</p>
        ) : null}
      </div>
      <CartSummary
        words={words}
        locale={locale}
        lines={lines}
        quote={quote}
        zoneChosen={zoneChosen}
        anyAlternative={alternativeOf.size > 0 || alternatives === null}
      />
    </div>
  );
}

/** One line (carrito.html `.line`): photo, words, then the stepper, «Quitar» and the line total. */
function CartLineRow({
  words,
  locale,
  line,
  quantity,
  alternative,
  alternativesUnread,
}: {
  words: WebMessages;
  locale: Locale;
  line: CartLine;
  quantity: number;
  alternative: DatedCartAlternative | undefined;
  alternativesUnread: boolean;
}) {
  const cart = words.purchase.cart;
  const buyable = line.buyable && line.product_slug !== null && line.title !== null;
  // The most the stepper offers: the stock, at most the cart's limit per line;
  // a line already above it (the stock fell) keeps its number until lowered.
  const most = Math.max(Math.min(line.available, MAX_UNITS_PER_LINE), 1, quantity);
  return (
    <li
      data-testid="cart-line"
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-(--yt-rule) py-4 desk:gap-x-6"
    >
      <div className="size-22 overflow-hidden bg-(--yt-photo) desk:size-36">
        {line.image_path ? (
          <ProductImage
            path={line.image_path}
            alt=""
            sizes="144px"
            className="size-full object-contain"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        {buyable ? (
          <>
            <Link
              href={`/p/${line.product_slug}` as Route}
              className={cx(
                stepWithWeight("body", "font-semibold"),
                KEEP.anywhere,
                "flex min-h-(--yt-target) items-center text-(--yt-ink) underline",
              )}
            >
              {line.title}
            </Link>
            <p className={cx(TYPE.small, KEEP.anywhere, "text-(--yt-ink-muted)")}>
              {line.variant_name
                ? cart.variantSoldBy(line.variant_name, line.seller_name ?? "")
                : cart.soldBy(line.seller_name ?? "")}
            </p>
            {line.price_minor !== null ? (
              <p className={TYPE.small}>{cart.each(formatPrice(line.price_minor))}</p>
            ) : null}
          </>
        ) : (
          <UnavailableNote
            words={words.purchase}
            locale={locale}
            line={line}
            alternative={alternative}
            alternativesUnread={alternativesUnread}
            quantity={quantity}
          />
        )}
      </div>

      <form
        action={updateCartLine}
        className="col-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 max-narrow:col-span-2 max-narrow:col-start-1"
      >
        <input type="hidden" name="offerId" value={line.offer_id} />
        {buyable ? (
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">{cart.quantityOf(line.title ?? "")}</legend>
            <QuantityStepper
              name="quantity"
              value={quantity}
              max={most}
              size="line"
              decreaseLabel={cart.less}
              increaseLabel={cart.more}
              valueLabel={cart.quantity}
            />
          </fieldset>
        ) : null}
        <button
          type="submit"
          name="quantity"
          value="0"
          aria-label={line.title ? cart.removeLabel(line.title) : cart.removeUnnamed}
          className={carretaButtonClass({ kind: "linkButton" })}
        >
          {cart.remove}
        </button>
        {buyable && line.price_minor !== null ? (
          <ShopPrice
            amountMinor={line.price_minor * quantity}
            locale={locale}
            words={words.shell}
            className="ml-auto items-end"
            data-testid="cart-line-total"
          />
        ) : null}
      </form>
      {buyable && quantity > line.available ? (
        <Notice kind="warn" className="col-span-2" data-testid="cart-few-left">
          {cart.fewLeft(formatQuantity(line.available, "unit", { locale }), line.available)}
        </Notice>
      ) : null}
    </li>
  );
}

/** The arrival of a promise, as the product page says it: one day or a range (core formatDay, long form). */
function arrivalText(
  words: WebMessages["purchase"],
  locale: Locale,
  promise: { earliest: string; latest: string },
): string {
  const day = (value: string) => formatDay(value, { form: "long", locale });
  return promise.earliest === promise.latest
    ? words.arrives(day(promise.latest))
    : words.arrivesBetween(day(promise.earliest), day(promise.latest));
}

/**
 * A line the shopper cannot buy as it is. When another shop sells the same
 * variant, say whose offer ran out, who else sells it, at what price and when
 * it would arrive, and offer the swap; the product page lists every offer.
 * Otherwise, say it is not available and what to do. A product the shopper
 * may not see comes back as its id alone (decision 66): it is named only as
 * «Producto no disponible».
 */
function UnavailableNote({
  words,
  locale,
  line,
  alternative,
  alternativesUnread,
  quantity,
}: {
  words: WebMessages["purchase"];
  locale: Locale;
  line: CartLine;
  alternative: DatedCartAlternative | undefined;
  /** The other shops could not be checked. */
  alternativesUnread: boolean;
  quantity: number;
}) {
  const unavailable = words.cart.unavailable;
  if (!alternative) {
    const gone = line.seller_name ? unavailable.gone(line.seller_name) : unavailable.goneUnnamed;
    return (
      <Notice
        kind="warn"
        title={line.title ?? unavailable.unnamed}
        data-testid="cart-unavailable"
        className={KEEP.anywhere}
      >
        {alternativesUnread ? unavailable.unchecked(gone) : unavailable.nobodyElse(gone)}
      </Notice>
    );
  }
  const what = `${alternative.title}${alternative.variant_name ? `, ${alternative.variant_name}` : ""}`;
  const soldOut = line.seller_name && line.available === 0;
  return (
    <Notice
      kind="warn"
      title={what}
      data-testid="cart-unavailable"
      className={KEEP.anywhere}
      action={
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {/* min-w-0: as a flex item the form would keep the button's one-line
              width, so at 320 px with 200 % text the button could not wrap (§17). */}
          <form action={swapCartOffer} className="min-w-0 max-w-full">
            <input type="hidden" name="from" value={line.offer_id} />
            <input type="hidden" name="to" value={alternative.alternative_offer_id} />
            <CarretaButton type="submit" kind="primary" size="sm">
              {unavailable.swap(alternative.seller_name)}
            </CarretaButton>
          </form>
          <Link
            href={`/p/${alternative.product_slug}` as Route}
            className={carretaButtonClass({ kind: "linkButton" })}
          >
            {unavailable.allOffers}
          </Link>
        </div>
      }
    >
      <p>
        {line.seller_name
          ? soldOut
            ? unavailable.soldOut(line.seller_name)
            : unavailable.offSale(line.seller_name)
          : unavailable.offSaleUnnamed}{" "}
        {unavailable.otherSells(alternative.seller_name, formatPrice(alternative.price_minor))}
        {quantity > alternative.available ? unavailable.otherLeft(alternative.available) : ""}.
      </p>
      {alternative.promise ? (
        <p className="font-bold" data-testid="cart-alternative-arrival">
          {arrivalText(words, locale, alternative.promise)}
        </p>
      ) : null}
    </Notice>
  );
}

// ── Summary ─────────────────────────────────────────────────────────────────

/** One row of the summary (carrito.html `.sumrow`): the words left, the amount right. */
function SumRow({ term, amount }: { term: string; amount: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
      <dt>{term}</dt>
      <dd className="m-0 ml-auto tabular-nums">{amount}</dd>
    </div>
  );
}

/** The summary band (carrito.html `.summary`): every amount from the quote, the date, the next step. */
function CartSummary({
  words,
  locale,
  lines,
  quote,
  zoneChosen,
  anyAlternative,
}: {
  words: WebMessages;
  locale: Locale;
  lines: CartLine[];
  quote: Quote;
  zoneChosen: boolean;
  anyAlternative: boolean;
}) {
  const purchase = words.purchase;
  const summary = purchase.cart.summary;
  const nothingToBuy = cartHasNothingToBuy(lines);
  const hasUnavailable = lines.some((line) => !line.buyable);
  return (
    <aside
      aria-labelledby="resumen-carrito"
      className="flex min-w-0 flex-col gap-3 bg-(--yt-band) p-4 desk:w-95 desk:p-6"
    >
      <h2 id="resumen-carrito" className={cx(TYPE.section, KEEP.breakWord)}>
        {summary.title}
      </h2>
      {/* Nothing in the cart can be bought: no total to pay and no date. */}
      {nothingToBuy ? (
        <p className={TYPE.body} data-testid="cart-nothing-to-buy">
          {summary.nothingToBuy}
        </p>
      ) : (
        <>
          <dl className={cx(TYPE.body, "m-0")}>
            <SumRow term={summary.items} amount={formatPrice(quote.items_total_minor ?? 0)} />
            <SumRow
              term={zoneChosen ? summary.shipping : summary.shippingEstimated}
              amount={
                quote.shipping_minor === 0
                  ? summary.free
                  : quote.shipping_minor != null
                    ? formatPrice(quote.shipping_minor)
                    : summary.unknown
              }
            />
            <div className="mt-2 flex items-center gap-x-4 border-t-2 border-(--yt-ink) pt-3">
              <dt className={stepWithWeight("body", "font-bold")}>{summary.total}</dt>
              {/* The xl amount is drawn by CarretaPrice in a row: the shell's ShopPrice
                  stacks it in a column, where its 14em basis becomes a height. */}
              <dd className="m-0 flex min-w-0 flex-1">
                {quote.total_minor != null ? (
                  <CarretaPrice
                    amountMinor={quote.total_minor}
                    locale={locale}
                    size="xl"
                    className="justify-end"
                    data-testid="cart-total"
                  />
                ) : (
                  summary.unknown
                )}
              </dd>
            </div>
          </dl>
          <p className={TYPE.small}>{summary.tax(formatPrice(quote.tax_included_minor ?? 0))}</p>
          {quote.promise ? (
            <ArrivalDate form="line" data-testid="cart-arrival">
              {purchase.arrives(formatDay(quote.promise.latest, { form: "long", locale }))}
            </ArrivalDate>
          ) : null}
          {quote.issue === "zone_not_served" ? (
            <ZoneNotice words={words.shell} returnTo="/carrito" title={summary.zoneOff} />
          ) : null}
          {!zoneChosen ? (
            <p className={TYPE.small}>
              <Link href="/zona?siguiente=/carrito" className="text-(--yt-link) underline">
                {summary.chooseZone}
              </Link>{" "}
              {summary.chooseZoneAfter}
            </p>
          ) : null}
        </>
      )}

      {/* With nothing to buy, the note above already says what to do. */}
      {nothingToBuy ? null : hasUnavailable ? (
        <Notice kind="warn" data-testid="cart-blocked">
          {anyAlternative
            ? purchase.cart.unavailableFooter.withOther
            : purchase.cart.unavailableFooter.withoutOther}
        </Notice>
      ) : (
        <Link href="/pagar" className={carretaButtonClass({ kind: "primary", block: true })}>
          {summary.continue}
        </Link>
      )}
    </aside>
  );
}
