import { brand } from "@yuntera/brand";
import {
  formatDay,
  formatPrice,
  isRescheduledShipment,
  isStoppedShipment,
  type OrderStatus,
  statusWord,
  statusWordOf,
  stoppedParcelHistory,
  stoppedParcelLabel,
  waitsForNewAttempt,
} from "@yuntera/core";
import type { ReviewHideReason } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { ProductImage } from "@yuntera/next-kit/product-image";
import {
  ArrivalDate,
  CarretaPrice,
  CodeBlock,
  cx,
  KEEP,
  Notice,
  PageHead,
  RouteLine,
  type RouteStation,
  StatusTag,
  stepWithWeight,
  Tag,
  TYPE,
} from "@yuntera/ui";
import type { Route } from "next";
import { type ReactNode, Suspense } from "react";
import { CaseAnswers } from "@/components/case-answers";
import { CancelOrder, ReturnForm, ReviewForm } from "@/components/order-actions";
import { OrderInvoices } from "@/components/order-invoices";
import {
  MoneyInReview,
  PaymentInstructions,
  PaymentPanel,
  RefundList,
} from "@/components/payment-panel";
import { ReturnStatusList } from "@/components/return-status";
import { ShopPrice } from "@/components/shared/price";
import { LoadingBlocks } from "@/components/shared/states";
import Link from "@/components/shell/link";
import { awaitingLine, cancellation, keepTogether } from "./core-words";
import { OrderDisclosure } from "./disclosure";
import type { OrderDetail, OrderView } from "./order-data";

type Words = WebMessages;

/** One section of the main column (§5.15): a 2 px ink rule above, a `section` heading. */
function Section({
  id,
  title,
  children,
  testId,
}: {
  id: string;
  title: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      data-testid={testId}
      className="flex min-w-0 flex-col gap-4 border-t-2 border-(--yt-ink) pt-6"
    >
      <h2 id={id} className={cx(TYPE.section, KEEP.breakWord)}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** One block of the side column: a 2 px ink rule above, an `h3`-step heading. */
function SideBlock({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-3 border-t-2 border-(--yt-ink) pt-4"
    >
      <h2 id={id} className={cx(TYPE.h3, KEEP.breakWord)}>
        {title}
      </h2>
      {children}
    </section>
  );
}

const MUTED = cx(TYPE.small, "text-(--yt-ink-muted)");
const TEXT_LINK = cx(
  stepWithWeight("body", "font-normal"),
  "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3",
);

/** The order's stamp beside its title: never «En camino» when nothing is on its way. */
function OrderStamp({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { back, waiting } = view.facts;
  const w = words.orders.condition;
  if (back) return <Tag tone="warn">{back.cancels ? w.cancelling : w.parcelBack}</Tag>;
  if (waiting) return <Tag tone="half">{w.rescheduled}</Tag>;
  return (
    <StatusTag
      kind="order_status"
      value={view.order.status}
      viewer="shopper"
      locale={locale}
      solid
    />
  );
}

/** The one notice of the moment the shopper comes back (?nuevo=1, ?pago=…). */
function MomentNotice({
  view,
  words,
  query,
}: {
  view: OrderView;
  words: Words;
  query: { nuevo: boolean; pago: string | null };
}) {
  const w = words.orders.order;
  if (query.pago === "retorno" && view.payment.stage === "paid") {
    return (
      <Notice kind="ok" title={w.paidTitle}>
        {w.paidBody}
      </Notice>
    );
  }
  if (query.pago === "cancelado" && view.payment.stage !== "paid") {
    return (
      <Notice kind="info" title={w.notChargedTitle}>
        {w.notChargedBody}
      </Notice>
    );
  }
  if (query.nuevo) {
    return (
      <Notice kind="ok" title={w.newTitle}>
        {view.facts.awaitingPayment ? w.newPay : w.newPreparing}
      </Notice>
    );
  }
  return null;
}

/**
 * The page's notice of where the order stands (§5.15: money first): the
 * payment while it is unpaid, money under review, a cancellation and why, or
 * parcels coming back.
 */
function ConditionNotice({
  view,
  words,
  locale,
}: {
  view: OrderView;
  words: Words;
  locale: Locale;
}) {
  const { order, payment, facts } = view;
  const w = words.orders.condition;
  if (facts.awaitingPayment && facts.throughGateway) {
    return <PaymentPanel payment={payment} words={words.orders} locale={locale} />;
  }
  if (facts.awaitingPayment) {
    return <PaymentInstructions order={order} payment={payment} words={words.orders} />;
  }
  if (facts.why) {
    return (
      <Notice kind="info" title={facts.why.title} announce="none" data-testid="order-cancel-reason">
        {facts.why.body}
      </Notice>
    );
  }
  if (facts.back) {
    const back = facts.back;
    const money = !facts.paid
      ? back.cancels
        ? w.nothingCharged
        : ""
      : back.cancels
        ? `${w.backMoney(formatPrice(facts.comesBack), facts.feeBack && order.shipping_minor > 0)}${
            facts.feeKept ? ` ${facts.feeKept}` : ""
          }`
        : w.backParcelMoney;
    return (
      <Notice kind="warn" title={w.backTitle(back.cancels)} announce="none">
        {[w.backWhy(back.stopped, back.cancels), money].filter(Boolean).join(" ")}
      </Notice>
    );
  }
  return null;
}

/** The four stations of an order on its way (§4.5 `.linea.track`), or null when there is no way to draw. */
function trackingStations(view: OrderView, words: Words, locale: Locale): RouteStation[] | null {
  const { order, now, facts } = view;
  if (facts.back || facts.waiting || facts.ended) return null;
  const order_ = ["confirmed", "processing", "shipped", "delivered"] as const;
  const at: Record<string, number> = {
    confirmed: 0,
    processing: 1,
    partially_shipped: 2,
    shipped: 2,
    delivered: 3,
    completed: 3,
  };
  const current = at[order.status];
  if (current === undefined) return null;
  const allDone = order.status === "delivered" || order.status === "completed";
  const t = words.orders.tracking;
  const when = (status: string): string | undefined => {
    if (status === "confirmed" && order.confirmed_at) {
      return formatDay(order.confirmed_at, { now, time: true, locale });
    }
    if (status === "delivered" && order.delivered_at) {
      return formatDay(order.delivered_at, { now, time: true, locale });
    }
    const event = [...order.timeline]
      .reverse()
      .find((e) => e.kind === "order_status" && e.to_status === status);
    return event ? formatDay(event.at, { now, time: true, locale }) : undefined;
  };
  return order_.map((status, index) => {
    const position = allDone || index < current ? "done" : index === current ? "now" : "todo";
    // A station still to come has no time: the arrival line under the route says it
    // (ui RouteLine keeps a station time on one line, which a long date at 200 %
    // text on a 320 px phone would push past the screen).
    const time = position === "todo" ? undefined : when(status);
    return {
      key: status,
      label: statusWord("order_status", status as OrderStatus, { viewer: "shopper", locale }).word,
      position,
      stepLabel: t.step(index + 1, order_.length),
      positionWord: position === "done" ? t.done : position === "now" ? t.now : t.todo,
      time,
    };
  });
}

function Tracking({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, facts } = view;
  const t = words.orders.tracking;
  if (facts.ended) return null;
  const stations = trackingStations(view, words, locale);
  const longDay = (day: string) => formatDay(day, { form: "long", locale });
  const place = t.place(order.address.district ?? "", order.address.canton ?? "");
  return (
    <Section id="entrega" title={t.title}>
      {stations ? (
        <RouteLine
          form="track"
          label={t.lineLabel}
          stations={stations}
          wheelLabel={facts.delivered ? null : t.wheel}
        />
      ) : null}
      {facts.delivered && order.delivered_at ? (
        <p className={cx(stepWithWeight("body", "font-semibold"), "text-(--yt-success)")}>
          {t.delivered(formatDay(order.delivered_at, { form: "long", time: true, locale }))}
        </p>
      ) : facts.back ? null : facts.waiting ? (
        <p className={stepWithWeight("body", "font-semibold")} data-testid="awaiting-new-attempt">
          {awaitingLine(words.orders, facts.waiting.failedAttempt)}
        </p>
      ) : (
        <p>
          <ArrivalDate form="line">
            {order.promise_earliest === order.promise_latest
              ? t.arrives(longDay(order.promise_latest))
              : t.arrivesBetween(longDay(order.promise_earliest), longDay(order.promise_latest))}
          </ArrivalDate>
        </p>
      )}
      <p className={cx(MUTED, KEEP.breakWord)}>
        {t.address(order.address.recipient_name, order.address.senas, place)}
      </p>
    </Section>
  );
}

/** What travels in a parcel: the titles of its lines. */
function parcelContents(order: OrderDetail, shipment: OrderDetail["shipments"][number]): string {
  return keepTogether(
    shipment.units
      .map((unit) => order.items.find((item) => item.id === unit.order_item_id)?.title)
      .filter(Boolean)
      .join(", "),
  );
}

function ParcelStamp({
  shipment,
  locale,
}: {
  shipment: OrderDetail["shipments"][number];
  locale: Locale;
}) {
  const flags = {
    recalled: shipment.recalled,
    stoppedBeforeLeaving: shipment.stopped_before_leaving,
  };
  const stopped = stoppedParcelLabel(shipment.status, flags);
  if (stopped) {
    // The derived word, in the page's language (the same table, read with the flags).
    const word =
      statusWordOf("shipment_status", shipment.status, { viewer: "shopper", locale, ...flags })
        ?.word ?? stopped;
    return <Tag tone={shipment.status === "returning" ? "warn" : "ended"}>{word}</Tag>;
  }
  if (
    isRescheduledShipment(shipment.status, shipment.attempt_count) ||
    waitsForNewAttempt(shipment.status, shipment.attempt_count)
  ) {
    return (
      <StatusTag
        kind="shipment_status"
        value="delivery_failed"
        viewer="shopper"
        locale={locale}
        details={{ attemptCount: 0 }}
      />
    );
  }
  return (
    <StatusTag kind="shipment_status" value={shipment.status} viewer="shopper" locale={locale} />
  );
}

function Packages({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, facts } = view;
  const w = words.orders.packages;
  if (order.shipments.length === 0) return null;
  return (
    <Section id="paquetes" title={w.title}>
      <ul className="m-0 flex list-none flex-col border-t border-(--yt-rule) p-0">
        {order.shipments.map((shipment, index) => {
          const contents = parcelContents(order, shipment);
          const sentence = shipment.driver_first_name
            ? w.driver(shipment.driver_first_name)
            : isStoppedShipment(shipment.status, shipment.recalled)
              ? w.stopped(facts.paid)
              : shipment.status === "returning"
                ? w.returning(facts.paid)
                : isRescheduledShipment(shipment.status, shipment.attempt_count) ||
                    waitsForNewAttempt(shipment.status, shipment.attempt_count)
                  ? w.rescheduled
                  : shipment.status === "delivery_failed"
                    ? w.failed
                    : null;
          return (
            <li key={shipment.id} className="flex flex-col gap-2 border-b border-(--yt-rule) py-3">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className={cx(TYPE.body, "min-w-0", KEEP.breakWord)}>
                  <strong className="font-semibold">
                    {order.shipments.length > 1 ? w.nth(index + 1, order.shipments.length) : w.one}
                    {" · "}
                    <span className="tracking-[0.04em] tabular-nums">{shipment.tracking_code}</span>
                  </strong>
                  {contents ? ` · ${w.contents(contents)}` : ""}
                </p>
                <ParcelStamp shipment={shipment} locale={locale} />
              </div>
              {sentence ? <p className={TYPE.body}>{sentence}</p> : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Products({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, facts, reviewStates, returns } = view;
  const w = words.orders;
  const optional = words.shared.form.optional;
  return (
    <Section id="productos" title={w.products.title}>
      <ul className="m-0 flex list-none flex-col border-t border-(--yt-rule) p-0">
        {order.items.map((item) => {
          const returnable = item.quantity - item.returned_quantity;
          const moderation = reviewStates.find((state) => state.order_item_id === item.id);
          const itemReturns = returns.filter((entry) => entry.order_item_id === item.id);
          return (
            <li key={item.id} className="flex flex-col gap-4 border-b border-(--yt-rule) py-4">
              <div className="flex gap-4">
                <div className="size-24 shrink-0 overflow-hidden bg-(--yt-photo) max-narrow:size-16">
                  {item.image_path ? (
                    <ProductImage
                      path={item.image_path}
                      alt=""
                      sizes="96px"
                      className="size-full object-contain"
                    />
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {item.product_slug ? (
                    <Link
                      href={`/p/${item.product_slug}` as Route}
                      className={cx(
                        stepWithWeight("body", "font-semibold"),
                        "inline-flex min-h-(--yt-target) w-fit items-center text-(--yt-ink) underline-offset-3 hover:underline",
                        KEEP.anywhere,
                      )}
                    >
                      {keepTogether(item.title)}
                    </Link>
                  ) : (
                    <p className={cx(stepWithWeight("body", "font-semibold"), KEEP.anywhere)}>
                      {keepTogether(item.title)}
                    </p>
                  )}
                  <p className={MUTED}>
                    {w.products.line(
                      item.variant_name,
                      item.quantity,
                      formatPrice(item.unit_price_minor),
                      item.seller_name,
                    )}
                  </p>
                  <ShopPrice
                    amountMinor={item.line_total_minor}
                    locale={locale}
                    words={words.shell}
                  />
                </div>
              </div>

              {moderation?.hidden ? (
                <Notice kind="warn" title={w.products.hiddenReviewTitle}>
                  {w.products.hiddenReview(
                    moderation.hidden_at
                      ? formatDay(moderation.hidden_at, { form: "long", year: true, locale })
                      : null,
                    w.products.hiddenReason[
                      (moderation.hidden_reason ?? "rules") as ReviewHideReason
                    ],
                    brand.support.email,
                  )}
                </Notice>
              ) : null}

              {facts.delivered ? (
                <div className="flex flex-col gap-1">
                  <OrderDisclosure
                    summary={item.review ? w.review.edit(item.review.rating) : w.review.open}
                  >
                    <ReviewForm
                      orderItemId={item.id}
                      orderNumber={order.order_number}
                      words={{
                        rating: w.review.rating,
                        choose: w.review.choose,
                        stars: w.review.stars,
                        body: w.review.body,
                        bodyHint: w.review.bodyHint,
                        optional,
                        submit: w.review.submit,
                        pending: w.review.sending,
                      }}
                    />
                  </OrderDisclosure>
                  {returnable > 0 && (facts.withdrawalOpen || facts.warrantyOpen) ? (
                    <OrderDisclosure summary={w.returns.open} summaryTestId="return-open">
                      <ReturnForm
                        orderItemId={item.id}
                        orderNumber={order.order_number}
                        maxQuantity={returnable}
                        withdrawalOpen={facts.withdrawalOpen}
                        words={{
                          kind: w.returns.kind,
                          choose: w.returns.choose,
                          kinds: w.returns.kinds,
                          quantity: w.returns.quantity,
                          reason: w.returns.reason,
                          reasonHint: w.returns.reasonHint,
                          optional,
                          submit: w.returns.submit,
                          pending: w.returns.sending,
                        }}
                      />
                    </OrderDisclosure>
                  ) : null}
                </div>
              ) : null}
              {itemReturns.length > 0 ? (
                <ReturnStatusList
                  returns={itemReturns}
                  orderNumber={order.order_number}
                  words={w}
                  locale={locale}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** «Dinero»: refunds with their stamps, the total, and money under review (§8.1). */
function Money({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, payment, facts } = view;
  const w = words.orders.money;
  // Money under review is said here unless the payment panel already says it.
  const inReview =
    payment.money_in_review && !(facts.awaitingPayment && payment.stage === "review");
  // The cancellation notice carries the fee sentence when it is shown.
  const feeLine = facts.feeKept && !facts.back && !facts.why ? facts.feeKept : null;
  // An amount inside a sentence: plain text from core (§5.12), never the figure component.
  const refundedText = formatPrice(facts.refundedSoFar);
  if (payment.refunds.length === 0 && !inReview && !feeLine) return null;
  return (
    <Section id="dinero" title={w.title}>
      {inReview ? <MoneyInReview payment={payment} words={words.orders} /> : null}
      <RefundList payment={payment} words={words.orders} locale={locale} />
      {feeLine ? (
        <p className={TYPE.body} data-testid="fee-kept">
          {feeLine}
        </p>
      ) : null}
      {payment.refunds.length > 1 ? (
        <p className={TYPE.body} data-testid="refund-total">
          {w.totalLead} <strong className="whitespace-nowrap">{refundedText}</strong>
          {facts.refundedSoFar === order.total_minor && order.shipping_minor > 0
            ? w.totalAll
            : w.totalEnd}
        </p>
      ) : null}
    </Section>
  );
}

/** A history line as a sentence (§5.15), in the page's language. */
function describeEvent(
  event: OrderDetail["timeline"][number],
  order: OrderDetail,
  words: Words,
  locale: Locale,
): string {
  const h = words.orders.history;
  if (event.kind === "note") return event.note ? h.databaseNote(event.note) : h.note;
  if (event.kind === "payment") return event.note ? h.databaseNote(event.note) : h.payment;
  if (event.kind === "order_status" && event.to_status === "cancelled") {
    return cancellation(words.orders, order.cancel_reason, false, null).history;
  }
  if (event.kind === "order_status" && event.to_status) {
    const word = statusWordOf("order_status", event.to_status, { viewer: "shopper", locale });
    if (word) return word.word;
  }
  if (event.kind === "shipment_status") {
    const stopped = stoppedParcelHistory(event.to_status, event.stopped_before_leaving);
    if (stopped) {
      // core's Spanish line; its word read again in the page's language.
      if (locale === "es") return stopped;
      const word = statusWordOf("shipment_status", event.to_status ?? "", {
        viewer: "shopper",
        recalled: true,
        stoppedBeforeLeaving: true,
        locale,
      });
      if (word) return h.parcel(word.word.toLowerCase());
    }
    const word = event.to_status
      ? statusWordOf("shipment_status", event.to_status, { viewer: "shopper", locale })
      : null;
    if (word) return h.parcel(word.word.toLowerCase());
  }
  return event.to_status ?? h.update;
}

function History({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, now } = view;
  if (order.timeline.length === 0) return null;
  return (
    <Section id="historial" title={words.orders.history.title}>
      <ol className="m-0 list-none border-t border-(--yt-rule) p-0">
        {order.timeline.map((event) => (
          <li
            key={`${event.at}-${event.kind}-${event.to_status ?? ""}`}
            className={cx(
              "grid grid-cols-1 gap-x-4 gap-y-1 border-b border-(--yt-rule) py-3 desk:grid-cols-[minmax(0,11em)_minmax(0,1fr)]",
              stepWithWeight("label", "font-normal"),
            )}
          >
            <span className="text-(--yt-ink-muted)">
              {formatDay(event.at, { now, time: true, locale })}
            </span>
            <span className={cx("min-w-0", KEEP.breakWord)}>
              {describeEvent(event, order, words, locale)}
            </span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** The side column (§5.15, T5): Resumen, ¿Necesita ayuda?, ¿Cambió de opinión? or the rights. */
function Side({ view, words, locale }: { view: OrderView; words: Words; locale: Locale }) {
  const { order, payment, facts } = view;
  const s = words.orders.summary;
  const c = words.orders.cancel;
  const status = order.payment?.status;
  const paymentSuffix = [
    status === "captured" ? s.received : null,
    status === "refunded" ? s.refunded : null,
    status === "partially_refunded" ? s.partlyRefunded : null,
    status === "captured" && payment.refunds.some((refund) => refund.status !== "succeeded")
      ? s.refundOnItsWay
      : null,
  ].filter(Boolean);
  const longDay = (day: string, year = false) => formatDay(day, { form: "long", year, locale });
  const inProgress = !facts.ended && !facts.delivered && !facts.back && !order.can_cancel;
  return (
    <div className="flex min-w-0 flex-col gap-8">
      <section
        aria-labelledby="resumen"
        className="flex flex-col gap-1 bg-(--yt-band) p-4 desk:p-6"
        data-testid="order-summary"
      >
        <h2 id="resumen" className={cx(TYPE.section, "mb-2")}>
          {s.title}
        </h2>
        <dl className={cx(TYPE.body, "m-0 flex flex-col")}>
          <div className="flex flex-wrap justify-between gap-x-4 py-1">
            <dt>{s.products}</dt>
            <dd className="m-0 whitespace-nowrap tabular-nums">
              {formatPrice(order.items_total_minor)}
            </dd>
          </div>
          {order.discount_minor > 0 ? (
            <div className="flex flex-wrap justify-between gap-x-4 py-1">
              <dt>{s.discount}</dt>
              <dd className="m-0 whitespace-nowrap tabular-nums">
                {formatPrice(-order.discount_minor)}
              </dd>
            </div>
          ) : null}
          <div className="flex flex-wrap justify-between gap-x-4 py-1">
            <dt>{s.shipping}</dt>
            <dd className="m-0 whitespace-nowrap tabular-nums">
              {order.shipping_minor === 0 ? s.free : formatPrice(order.shipping_minor)}
            </dd>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-(--yt-ink) pt-3">
            <dt className={stepWithWeight("h3", "font-bold")}>{s.total}</dt>
            <dd className="m-0 flex min-w-0 flex-1 justify-end">
              {/* CarretaPrice itself: ShopPrice's column makes an xl price's 14em basis a height. */}
              <CarretaPrice
                amountMinor={order.total_minor}
                locale={locale}
                size="xl"
                className="justify-end"
              />
            </dd>
          </div>
        </dl>
        <p className={MUTED}>{s.tax(formatPrice(order.tax_included_minor))}</p>
        <p className={cx(TYPE.small, "mt-2")}>
          {s.payment} {s.methods[order.payment_method]}
          {paymentSuffix.map((suffix) => ` · ${suffix}`).join("")}
        </p>
      </section>

      <SideBlock id="ayuda-pedido" title={words.orders.help.title}>
        <p className={TYPE.small}>{words.orders.help.body(brand.support.email)}</p>
        <div>
          <Link
            href={`/reclamo?pedido=${order.order_number}` as Route}
            className={TEXT_LINK}
            data-testid="order-complaint"
          >
            {words.orders.help.complaint}
          </Link>
        </div>
      </SideBlock>

      {order.can_cancel ? (
        <SideBlock id="cambio" title={c.title}>
          <p className={TYPE.small}>{c.canCancel}</p>
          <CancelOrder
            orderId={order.id}
            orderNumber={order.order_number}
            words={{
              open: c.open(order.order_number),
              question: c.question(order.order_number),
              consequence: facts.paid
                ? c.consequencePaid(formatPrice(order.payment?.amount_minor ?? order.total_minor))
                : c.consequenceUnpaid,
              keep: c.keep,
              confirm: c.confirm(order.order_number),
              pending: c.cancelling,
            }}
          />
        </SideBlock>
      ) : inProgress && !facts.awaitingPayment ? (
        <SideBlock id="cambio" title={c.title}>
          {/* A return gives back the products, never the delivery fee
              (private.refund_units); with a discount the figure is left out. */}
          <p className={TYPE.small}>
            {c.tooLate(
              order.discount_minor === 0 ? formatPrice(order.items_total_minor) : null,
              order.shipping_minor > 0,
            )}
          </p>
          <div>
            <Link href={"/ayuda#devoluciones" as Route} className={TEXT_LINK}>
              {c.howToReturn}
            </Link>
          </div>
        </SideBlock>
      ) : null}

      {facts.delivered ? (
        <SideBlock id="derechos" title={words.orders.rights.title}>
          <ul className={cx(TYPE.small, "m-0 flex list-none flex-col gap-2 p-0")}>
            <li>{words.orders.rights.withdrawal(longDay(order.withdrawal_deadline))}</li>
            {order.warranty_until ? (
              <li>{words.orders.rights.warranty(longDay(order.warranty_until, true))}</li>
            ) : null}
          </ul>
          <p className={MUTED}>{words.orders.rights.how}</p>
        </SideBlock>
      ) : null}
    </div>
  );
}

/**
 * The shopper's order page (T5, pedido.html), A's structure: the title and
 * its stamp, one notice, the delivery code (the largest thing, shopper only),
 * where the order is, its packages, products, money, documents, questions and
 * history; beside it from 900 px (under it on a phone) the summary, help and
 * what the shopper can still change.
 */
export function OrderTemplate({
  view,
  words,
  locale,
  query,
}: {
  view: OrderView;
  words: Words;
  locale: Locale;
  query: { nuevo: boolean; pago: string | null };
}) {
  const { order, facts, cases, now } = view;
  const w = words.orders;
  // The code: only to the order's own shopper (the database sends it only to
  // them), only while there is something to hand over, never while unpaid or
  // once delivered (§8.1).
  const showCode = order.delivery_pin && !facts.back && !facts.awaitingPayment && !facts.delivered;
  return (
    <div className="flex flex-col gap-6">
      <div className="border-b-2 border-(--yt-ink) pb-4">
        <PageHead
          level="shop"
          title={w.order.title(order.order_number)}
          status={<OrderStamp view={view} words={words} locale={locale} />}
        >
          {w.order.placed(
            formatDay(order.placed_at, { form: "long", year: true, time: true, locale }),
          )}
        </PageHead>
      </div>

      <div className="grid grid-cols-1 gap-12 desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] desk:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <MomentNotice view={view} words={words} query={query} />
          <ConditionNotice view={view} words={words} locale={locale} />
          {showCode ? (
            <div data-testid="delivery-code">
              <CodeBlock
                code={order.delivery_pin ?? ""}
                title={w.code.title}
                sentence={w.code.sentence}
                data-testid="delivery-pin"
              />
            </div>
          ) : null}
          <Tracking view={view} words={words} locale={locale} />
          <Packages view={view} words={words} locale={locale} />
          <Products view={view} words={words} locale={locale} />
          <Money view={view} words={words} locale={locale} />
          <Suspense fallback={<LoadingBlocks lines={2} />}>
            <OrderInvoices
              orderNumber={order.order_number}
              paid={["captured", "partially_refunded", "refunded"].includes(
                order.payment?.status ?? "",
              )}
              payOnDelivery={
                order.payment_method === "cash_on_delivery" &&
                !["cancelled", "refunded"].includes(order.status)
              }
              shippingMinor={order.shipping_minor}
              words={w.invoices}
              locale={locale}
              now={now}
            />
          </Suspense>
          {cases.length > 0 ? (
            <Section id="consultas" title={w.cases.onOrder}>
              <CaseAnswers
                cases={cases}
                showOrder={false}
                words={w}
                locale={locale}
                now={now}
                label={w.cases.onOrder}
              />
            </Section>
          ) : null}
          <History view={view} words={words} locale={locale} />
        </div>
        <Side view={view} words={words} locale={locale} />
      </div>
    </div>
  );
}

/** The order page while its data loads (§11): blocks in the shape of the page. */
export function OrderLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingBlocks lines={2} />
      <div className="grid grid-cols-1 gap-12 desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <LoadingBlocks lines={6} />
        <LoadingBlocks lines={4} />
      </div>
    </div>
  );
}
