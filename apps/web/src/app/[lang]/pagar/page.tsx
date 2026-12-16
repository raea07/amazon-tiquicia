import { formatDay, formatPrice } from "@yuntera/core";
import type { Address } from "@yuntera/db";
import { localePath, type WebMessages } from "@yuntera/i18n";
import {
  ArrivalDate,
  CarretaPrice,
  carretaButtonClass,
  cx,
  KEEP,
  Notice,
  StateBlock,
  stepWithWeight,
  TYPE,
} from "@yuntera/ui";
import type { Metadata } from "next";
import { redirect, unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  type CheckoutAddress,
  CheckoutForm,
  type CheckoutFormWords,
} from "@/components/checkout-form";
import { AddressForm } from "@/components/shared/address-form";
import { ErrorState, LoadingBlocks } from "@/components/shared/states";
import { ClosedHeader } from "@/components/shell/closed-header";
import Link from "@/components/shell/link";
import { readCart, readLocation } from "@/lib/cart";
import { getDistricts } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

/**
 * Checkout (SISTEMA.md T4, pago.html): the closed header, the title, then the
 * form (where, how to pay, the factura, confirm) with the order summary under
 * it on a phone and beside it (380 px) from 900 px. Every amount comes from
 * the database's quote; nothing is added up here.
 *
 * The file holds the page frame, the data read (`Checkout`, with the states:
 * first address, cart to review, no deliverable address, failed) and the
 * summary (`OrderSummary`). The form itself is components/checkout-form.tsx.
 */

/** Many banks let a person send at most ₡100 000 a day by SINPE Móvil. */
const SINPE_DAILY_LIMIT_MINOR = 10_000_000;

type Quote = Awaited<ReturnType<Awaited<ReturnType<typeof sessionApi>>["checkoutQuote"]>>;

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.purchase.checkout.metaTitle, robots: { index: false } };
}

export default async function CheckoutPage() {
  const words = await getWords();
  return (
    <>
      <ClosedHeader back="cart" />
      <div className="shell pt-6 pb-12">
        <h1 className={cx(TYPE.title, KEEP.anywhere, "pb-6")}>{words.purchase.checkout.title}</h1>
        <Suspense fallback={<LoadingBlocks lines={6} />}>
          <Checkout />
        </Suspense>
      </div>
    </>
  );
}

// ── Data and states ─────────────────────────────────────────────────────────

async function Checkout() {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const checkout = words.purchase.checkout;
  const viewer = await requireViewer("/pagar");
  const items = await readCart();
  if (items.length === 0) redirect(localePath(locale, "/carrito"));

  let read: {
    addresses: Address[];
    districts: Awaited<ReturnType<typeof getDistricts>>;
    location: Awaited<ReturnType<typeof readLocation>>;
    quote: Quote | null;
    lines: Awaited<ReturnType<Awaited<ReturnType<typeof sessionApi>>["cartLines"]>>;
    target: Address | undefined;
  };
  try {
    const api = await sessionApi();
    const [addresses, districts, location] = await Promise.all([
      api.myAddresses(),
      getDistricts(),
      readLocation(),
    ]);
    const target =
      addresses.find((a) => a.is_default && a.zone_active) ?? addresses.find((a) => a.zone_active);
    const [quote, lines] =
      addresses.length === 0
        ? [null, []]
        : await Promise.all([
            api.checkoutQuote(items, target?.postal_code ?? addresses[0]?.postal_code ?? ""),
            api.cartLines(items.map((item) => item.offerId)),
          ]);
    read = { addresses, districts, location, quote, lines, target };
  } catch (error) {
    unstable_rethrow(error);
    return (
      <ErrorState
        title={checkout.failed.title}
        action={{ href: "/pagar", label: checkout.failed.action }}
        data-testid="checkout-failed"
      >
        {checkout.failed.body}
      </ErrorState>
    );
  }
  const { addresses, districts, location, quote, lines, target } = read;

  // First purchase: there is no address yet, so that comes first.
  if (addresses.length === 0 || !quote) {
    return (
      <section aria-labelledby="primera-direccion" className="max-w-180">
        <h2 id="primera-direccion" className={cx(TYPE.section, KEEP.breakWord)}>
          {checkout.firstAddress.title}
        </h2>
        <p className={cx(TYPE.body, "mt-1 text-(--yt-ink-muted)")}>{checkout.firstAddress.body}</p>
        <div className="mt-6">
          <AddressForm
            districts={districts}
            defaultName={viewer.name}
            defaultPostalCode={location.chosen ? location.postalCode : undefined}
            returnTo="/pagar"
            words={words.shell.address}
          />
        </div>
      </section>
    );
  }

  if (quote.issue && quote.issue !== "zone_not_served") {
    return (
      <StateBlock
        picture="error"
        title={checkout.reviewCart.title}
        headingLevel={2}
        data-testid="checkout-review-cart"
        actions={
          <Link href="/carrito" className={carretaButtonClass({ kind: "primary" })}>
            {checkout.reviewCart.action}
          </Link>
        }
      >
        {checkout.reviewCart.body}
      </StateBlock>
    );
  }
  if (!target || quote.total_minor == null) {
    return (
      <div className="flex max-w-180 flex-col gap-6">
        <Notice kind="warn" title={checkout.noZone.title} data-testid="checkout-no-zone">
          {checkout.noZone.body}
        </Notice>
        <AddressForm
          districts={districts}
          defaultName={viewer.name}
          returnTo="/pagar"
          words={words.shell.address}
        />
      </div>
    );
  }

  // A fresh key per rendering of this page: resubmitting the same form cannot create a second order.
  await connection();
  const idempotencyKey = crypto.randomUUID();
  const throughGateway = quote.payments_mode !== "sandbox";
  const payment = checkout.payment;
  const formWords: CheckoutFormWords = {
    fixOne: checkout.fixOne,
    addressLegend: checkout.address.legend,
    notServed: checkout.address.notServed,
    otherAddress: checkout.address.other,
    paymentLegend: payment.legend,
    methods: {
      sinpe_movil: {
        title: payment.sinpe.title,
        text: throughGateway ? payment.sinpe.gateway : payment.sinpe.text,
      },
      card: {
        title: payment.card.title,
        text: throughGateway ? payment.card.gateway : payment.card.text,
      },
      cash_on_delivery: { title: payment.cash.title, text: payment.cash.text },
    },
    notForThisAmount: payment.notForThisAmount,
    sinpeLimit:
      quote.total_minor > SINPE_DAILY_LIMIT_MINOR
        ? payment.sinpeLimit(formatPrice(SINPE_DAILY_LIMIT_MINOR))
        : null,
    invoice: { ...checkout.invoice, optional: words.shared.form.optional },
    confirm: checkout.confirm(formatPrice(quote.total_minor)),
    confirming: checkout.confirming,
    terms: checkout.terms,
  };
  const formAddresses: CheckoutAddress[] = addresses.map((address) => ({
    id: address.id,
    isDefault: address.is_default,
    deliverable: address.zone_active,
    title: address.label
      ? checkout.address.labelled(address.label, address.recipient_name)
      : address.recipient_name,
    place: checkout.address.place(address.senas, address.district, address.canton),
  }));
  const quantityOf = new Map(items.map((item) => [item.offerId, item.quantity]));

  return (
    <div className="grid gap-8 desk:grid-cols-[minmax(0,1fr)_auto] desk:items-start">
      <div className="flex min-w-0 max-w-180 flex-col gap-6">
        {quote.payments_mode === "sandbox" ? (
          <Notice kind="info" title={checkout.sandbox.title} data-testid="checkout-sandbox">
            {checkout.sandbox.body}
          </Notice>
        ) : null}
        {quote.payments_mode === "test" ? (
          <Notice kind="info" title={checkout.testPayments.title} data-testid="checkout-test">
            {checkout.testPayments.body}
          </Notice>
        ) : null}
        <CheckoutForm
          words={formWords}
          addresses={formAddresses}
          totalMinor={quote.total_minor}
          codAvailable={quote.cod_available ?? false}
          idempotencyKey={idempotencyKey}
          shippingMinor={quote.shipping_minor ?? 0}
        />
      </div>
      <OrderSummary
        words={words}
        locale={locale}
        quote={quote}
        district={target.district}
        lines={lines.map((line) => ({
          key: line.offer_id,
          text: checkout.summary.line(
            quantityOf.get(line.offer_id) ?? 1,
            line.title ?? checkout.summary.unnamed,
          ),
          seller: line.seller_name,
        }))}
        units={items.reduce((sum, item) => sum + item.quantity, 0)}
      />
    </div>
  );
}

// ── Summary ─────────────────────────────────────────────────────────────────

function SumRow({ term, amount }: { term: string; amount: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
      <dt>{term}</dt>
      <dd className="m-0 ml-auto tabular-nums">{amount}</dd>
    </div>
  );
}

/**
 * The full breakdown, visible before confirming (pago.html `.summary`): what
 * is in the order, every charge and the tax inside it, and the arrival date.
 */
function OrderSummary({
  words,
  locale,
  quote,
  district,
  lines,
  units,
}: {
  words: WebMessages;
  locale: "es" | "en";
  quote: Quote;
  district: string;
  lines: Array<{ key: string; text: string; seller: string | null }>;
  units: number;
}) {
  const summary = words.purchase.checkout.summary;
  return (
    <aside
      aria-labelledby="resumen-pedido"
      className="flex min-w-0 flex-col gap-3 bg-(--yt-band) p-4 desk:w-95 desk:p-6"
    >
      <h2 id="resumen-pedido" className={cx(TYPE.section, KEEP.breakWord)}>
        {summary.title}
      </h2>
      <ul className={cx(TYPE.small, "m-0 flex list-none flex-col gap-2 p-0")}>
        {lines.map((line) => (
          <li key={line.key} className={KEEP.anywhere}>
            {line.text}
            {line.seller ? (
              <span className="block text-(--yt-ink-muted)">
                {words.purchase.cart.soldBy(line.seller)}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <dl className={cx(TYPE.body, "m-0 border-t border-(--yt-rule) pt-2")}>
        <SumRow
          term={summary.itemsCount(units)}
          amount={formatPrice(quote.items_total_minor ?? 0)}
        />
        <SumRow
          term={summary.shipping}
          amount={
            quote.shipping_minor === 0 ? summary.free : formatPrice(quote.shipping_minor ?? 0)
          }
        />
        <div className="mt-2 flex items-center gap-x-4 border-t-2 border-(--yt-ink) pt-3">
          <dt className={stepWithWeight("body", "font-bold")}>{summary.total}</dt>
          <dd className="m-0 flex min-w-0 flex-1">
            {/* The xl amount is its own container (the base ShopPrice stacks it in a column, where its 14em basis becomes a height). */}
            <CarretaPrice
              amountMinor={quote.total_minor ?? 0}
              locale={locale}
              size="xl"
              className="justify-end"
              data-testid="checkout-total"
            />
          </dd>
        </div>
      </dl>
      <p className={TYPE.small}>{summary.tax(formatPrice(quote.tax_included_minor ?? 0))}</p>
      {quote.promise ? (
        <ArrivalDate form="line" data-testid="checkout-arrival">
          {summary.arrivesIn(formatDay(quote.promise.latest, { form: "long", locale }), district)}
        </ArrivalDate>
      ) : null}
      <Link
        href="/carrito"
        className={carretaButtonClass({ kind: "linkButton", className: "self-start" })}
      >
        {summary.editCart}
      </Link>
    </aside>
  );
}
