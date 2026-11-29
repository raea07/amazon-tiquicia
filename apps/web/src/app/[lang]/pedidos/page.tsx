import {
  formatDay,
  orderAwaitingNewAttempt,
  orderComingBack,
  toCostaRicaTime,
} from "@yuntera/core";
import type { OrderSummaryWithShipments } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { ProductImage } from "@yuntera/next-kit/product-image";
import { ArrivalDate, cx, KEEP, PageHead, StatusTag, stepWithWeight, Tag, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { awaitingLine, keepTogether } from "@/components/orders/core-words";
import { ShopBreadcrumb, ShopPager } from "@/components/shared/navigation";
import { ShopPrice } from "@/components/shared/price";
import { EmptyState, LoadingBlocks } from "@/components/shared/states";
import Link from "@/components/shell/link";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.orders.meta.list, robots: { index: false } };
}

/** How many orders the list reads (the latest first). */
const LIMIT = 50;

/** The shopper's own orders (T5 list, pedidos.html): the latest first, one row each. */
export default async function OrdersPage() {
  const words = await getWords();
  return (
    <div className="shell flex max-w-4xl flex-col gap-4 py-8">
      <ShopBreadcrumb
        words={words.shell}
        trail={[
          { key: "cuenta", label: words.orders.crumbs.account, href: "/cuenta" },
          { key: "pedidos", label: words.orders.crumbs.orders },
        ]}
      />
      <div className="border-b border-(--yt-rule) pb-4">
        <PageHead level="shop" title={words.orders.list.title} />
      </div>
      <Suspense fallback={<LoadingBlocks lines={6} />}>
        <Orders />
      </Suspense>
    </div>
  );
}

async function Orders() {
  await requireViewer("/pedidos");
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const orders = await (await sessionApi()).myOrders(LIMIT);
  await connection();
  const now = new Date();

  if (orders.length === 0) {
    return (
      <EmptyState
        picture="delivery"
        title={words.orders.list.empty.title}
        action={{ href: "/buscar", label: words.orders.list.empty.action }}
      >
        {words.orders.list.empty.body}
      </EmptyState>
    );
  }

  return (
    <>
      <ul className="m-0 flex list-none flex-col p-0">
        {orders.map((order) => (
          <OrderRow
            key={order.order_number}
            order={order}
            words={words}
            locale={locale}
            now={now}
          />
        ))}
      </ul>
      {orders.length >= LIMIT ? (
        <p className={cx(TYPE.body, "py-4 text-center text-(--yt-ink-muted)")}>
          {words.orders.list.latest(orders.length)}
        </p>
      ) : (
        <ShopPager
          shared={words.shared}
          label={words.orders.list.pagerLabel}
          page={1}
          pageSize={LIMIT}
          total={orders.length}
          noun={words.orders.list.noun}
          href={() => "/pedidos"}
        />
      )}
    </>
  );
}

/** «hoy», «ayer», «mañana» (or their English): the short form's relative words. */
function isRelativeDay(at: string, now: Date): boolean {
  const day = toCostaRicaTime(new Date(at)).date;
  const today = toCostaRicaTime(now).date;
  const diff = (Date.parse(day) - Date.parse(today)) / 86_400_000;
  return Math.abs(diff) <= 1;
}

/** One order of the list: its photo, its number (the link), when, its stamp and line, its total. */
function OrderRow({
  order,
  words,
  locale,
  now,
}: {
  order: OrderSummaryWithShipments;
  words: WebMessages;
  locale: Locale;
  now: Date;
}) {
  const w = words.orders;
  // Not "En camino" when no parcel is on its way to the shopper.
  const back = orderComingBack(order.status, order.shipments);
  // Or when every parcel left waits in the warehouse to go out again.
  const waiting = back ? null : orderAwaitingNewAttempt(order.status, order.shipments);
  const ended = order.status === "cancelled" || order.status === "refunded";
  const longDay = (day: string) => formatDay(day, { form: "long", locale });
  const line = back
    ? w.condition.listLine(back.cancels, order.paid)
    : waiting
      ? awaitingLine(w, waiting.failedAttempt)
      : order.delivered_at
        ? w.list.received(longDay(order.delivered_at))
        : ended
          ? null
          : // An unpaid order is cancelled if nobody pays: no date is promised.
            order.status === "pending_payment"
            ? w.list.payFirst
            : w.list.arrives(longDay(order.promise_latest));
  const href = `/pedidos/${order.order_number}` as Route;
  return (
    <li className="flex gap-4 border-b border-(--yt-rule) py-6 first:pt-4">
      <div className="size-24 shrink-0 overflow-hidden bg-(--yt-photo) max-narrow:size-16">
        {order.first_image_path ? (
          <ProductImage
            path={order.first_image_path}
            alt=""
            sizes="96px"
            className="size-full object-contain"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className={cx(TYPE.section, KEEP.breakWord)}>
          <Link
            href={href}
            className="inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3"
          >
            {w.list.order(order.order_number)}
          </Link>
        </h2>
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
          {w.list.placed(
            formatDay(order.placed_at, { now, locale }),
            isRelativeDay(order.placed_at, now),
          )}
          {" · "}
          {w.list.items(order.item_count)}
          {order.first_title ? (
            <>
              {" · "}
              <span className={KEEP.anywhere}>
                {keepTogether(w.list.firstAndMore(order.first_title, order.item_count - 1))}
              </span>
            </>
          ) : null}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {back ? (
            <Tag tone="warn">{back.cancels ? w.condition.cancelling : w.condition.parcelBack}</Tag>
          ) : waiting ? (
            <Tag tone="half">{w.condition.rescheduled}</Tag>
          ) : (
            <StatusTag kind="order_status" value={order.status} viewer="shopper" locale={locale} />
          )}
          {line ? (
            !back && !waiting && !order.delivered_at && order.status !== "pending_payment" ? (
              <ArrivalDate form="line">{line}</ArrivalDate>
            ) : (
              <span className={stepWithWeight("small", "font-normal")}>{line}</span>
            )
          ) : null}
        </div>
        <ShopPrice amountMinor={order.total_minor} locale={locale} words={words.shell} />
      </div>
    </li>
  );
}
