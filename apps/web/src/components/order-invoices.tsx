import { formatDay } from "@yuntera/core";
import type { InvoiceRow, OrderInvoicing } from "@yuntera/db";
import { type Locale, localePath, type WebMessages } from "@yuntera/i18n";
import { invoiceTitle } from "@yuntera/next-kit/fiscal-document";
import { CarretaPrice, cx, StatusTag, stepWithWeight, TYPE } from "@yuntera/ui";
import type { Route } from "next";
import Link from "@/components/shell/link";
import { sessionApi } from "@/lib/supabase";

type Words = WebMessages["orders"]["invoices"];

/**
 * Why an order shows no document of Yuntera's yet, in one true sentence:
 * nothing of Yuntera's to document, money that was never real, the issuer not
 * set up yet, or the document on its way (a factura when the shopper asked for
 * one, a tiquete otherwise).
 */
function whyNoDocument(facts: OrderInvoicing, shippingMinor: number, w: Words): string {
  if (shippingMinor === 0) return w.noFee;
  if (!facts.delivery_by_platform) return w.sellerDelivers;
  if (!facts.documented) return facts.paid ? w.sandboxPaid : w.sandbox;
  const document = facts.factura_requested ? w.factura : w.tiquete;
  if (!facts.issuer_ready) return w.notReady(document, facts.paid);
  return facts.paid ? w.soon(document) : w.onPayment(document);
}

const LINK = cx(
  stepWithWeight("body", "font-semibold"),
  "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3",
);

/**
 * The electronic documents Yuntera issued to the shopper for an order: the
 * delivery fee's tiquete or factura, and credit notes when it was refunded.
 * The products are invoiced by each seller with their own system. The
 * document's own name, number and Hacienda's word stay Spanish (§19.3).
 */
export async function OrderInvoices({
  orderNumber,
  paid,
  payOnDelivery,
  shippingMinor,
  words,
  locale,
  now,
}: {
  orderNumber: string;
  /** The payment has been received: documents are issued within minutes of it. */
  paid: boolean;
  /** Cash on delivery not yet paid: nothing is issued until the cash is collected. */
  payOnDelivery: boolean;
  shippingMinor: number;
  words: Words;
  locale: Locale;
  now: Date;
}) {
  const api = await sessionApi();
  const [invoices, facts]: [InvoiceRow[], OrderInvoicing] = await Promise.all([
    api.myOrderInvoices(orderNumber),
    api.myOrderInvoicing(orderNumber),
  ]);
  if (invoices.length === 0 && !paid && !(payOnDelivery && shippingMinor > 0)) return null;

  return (
    <section
      aria-labelledby="comprobantes"
      className="flex flex-col gap-3 border-t-2 border-(--yt-ink) pt-6"
    >
      <h2 id="comprobantes" className={cx(TYPE.section, "[overflow-wrap:break-word]")}>
        {words.title}
      </h2>
      {invoices.length === 0 ? (
        <p className={TYPE.body}>{whyNoDocument(facts, shippingMinor, words)}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col border-t border-(--yt-rule) p-0">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="flex flex-col gap-1 border-b border-(--yt-rule) py-3">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <p className="flex min-w-0 flex-col">
                  <span
                    className={cx(
                      stepWithWeight("body", "font-semibold"),
                      "[overflow-wrap:anywhere]",
                    )}
                  >
                    {invoiceTitle(invoice)}
                  </span>
                  <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
                    {[
                      words.kind[invoice.kind],
                      invoice.receiver_name ? words.to(invoice.receiver_name) : null,
                      formatDay(invoice.issued_at, { now, time: true, locale }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </p>
                <StatusTag
                  kind="invoice_status"
                  value={invoice.status}
                  viewer="shopper"
                  locale={locale}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <CarretaPrice amountMinor={invoice.total_minor} locale={locale} />
                <Link href={`/comprobantes/${invoice.id}` as Route} className={LINK}>
                  {words.open}
                </Link>
                {invoice.has_xml ? (
                  <a href={localePath(locale, `/comprobantes/${invoice.id}/xml`)} className={LINK}>
                    {words.xml}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
        {invoices.length > 0 ? `${words.ours} ` : ""}
        {words.sellers}
      </p>
    </section>
  );
}
