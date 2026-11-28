/**
 * Commerce-specific display components: prices, ratings and statuses.
 * Shared so a price or an order status reads the same in every app.
 */

import {
  bayesianRating,
  formatDay,
  formatPrice,
  type OrderStatus,
  type ShipmentStatus,
  type StatusViewer,
  statusWord,
  statusWordMap,
} from "@yuntera/core";
import {
  legacyDiscountWords,
  orderStatusTagProps,
  priceProps,
  SWITCHES,
  shipmentStatusTagProps,
} from "./adapters";
import { CarretaPrice, type CarretaPriceProps } from "./carreta/money";
import { TYPE } from "./carreta/style";
import { StatusTag, Tag } from "./carreta/tag";
import { Badge, cx, type Tone } from "./primitives";

/**
 * Formats céntimos for display: ₡12 500. The one helper of packages/core
 * (§3 rule 5), re-exported so today's imports keep working.
 */
export { formatPrice };

/** Today's Price props (no `locale`); mapped by `priceProps` once the price adapter is on. */
export interface LegacyPriceProps {
  amountMinor: number;
  /** A higher "precio regular", shown struck through with the saving. */
  listAmountMinor?: number | null;
  /** @deprecated §5.12: lg → "xl", sm and md → "default". */
  size?: "sm" | "md" | "lg";
  className?: string;
  locale?: undefined;
}

/** `Price` takes the Carreta props (§5.12, `locale` required) or today's. */
export type PriceProps = CarretaPriceProps | LegacyPriceProps;

export function Price(props: PriceProps) {
  if (props.locale) return <CarretaPrice {...props} />;
  if (SWITCHES.price) return <SwitchedPrice {...props} />;
  return <LegacyPrice {...props} />;
}

/** Today's Price props drawn as the Carreta price, keeping today's discount stamp as a Tag. */
function SwitchedPrice(props: LegacyPriceProps) {
  const discount = legacyDiscountWords(props);
  if (!discount) return <CarretaPrice {...priceProps(props)} className={props.className} />;
  return (
    <span
      className={cx(
        // An xl price measures its own box, so its row is a block (money.tsx).
        props.size === "lg" ? "flex" : "inline-flex",
        "flex-wrap items-baseline gap-x-2",
        props.className,
      )}
    >
      <CarretaPrice {...priceProps(props)} />
      <Tag tone="discount">{discount}</Tag>
    </span>
  );
}

function LegacyPrice({ amountMinor, listAmountMinor, size = "md", className }: LegacyPriceProps) {
  const hasDiscount = typeof listAmountMinor === "number" && listAmountMinor > amountMinor;
  const percentOff = hasDiscount
    ? Math.round((1 - amountMinor / (listAmountMinor as number)) * 100)
    : 0;
  const sizeClass = size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-xl";

  return (
    <span className={cx("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cx("font-display font-bold tabular-nums text-ink", sizeClass)}>
        {formatPrice(amountMinor)}
      </span>
      {hasDiscount ? (
        <>
          <span className="text-sm text-ink-muted tabular-nums">
            <span className="sr-only">Precio regular: </span>
            <s>{formatPrice(listAmountMinor as number)}</s>
          </span>
          {percentOff >= 5 ? <Badge tone="promo">−{percentOff}%</Badge> : null}
        </>
      ) : null}
    </span>
  );
}

/** Average rating out of five. Reads as text to assistive tech; the stars are decoration. */
const STAR_PATH = "M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z";

export function Stars({
  ratingSum,
  ratingCount,
  showCount = true,
  className,
}: {
  ratingSum: number;
  ratingCount: number;
  showCount?: boolean;
  className?: string;
}) {
  if (ratingCount === 0) {
    return (
      <span className={cx(TYPE.small, "text-(--yt-ink-muted)", className)}>
        Sin reseñas todavía
      </span>
    );
  }
  const average = ratingSum / ratingCount;
  const label = `${average.toLocaleString("es-CR", { maximumFractionDigits: 1 })} de 5`;
  const filled = Math.round(average * 2) / 2;

  return (
    <span
      className={cx(
        "inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-(--yt-ink)",
        TYPE.small,
        className,
      )}
    >
      <span aria-hidden="true" className="inline-flex shrink-0">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg key={star} viewBox="0 0 20 20" className="size-4" aria-hidden="true">
            <path d={STAR_PATH} fill="none" stroke="currentColor" strokeWidth="1.2" />
            {filled >= star - 0.5 ? (
              <path
                d={STAR_PATH}
                fill="currentColor"
                className={filled >= star ? undefined : "[clip-path:inset(0_50%_0_0)]"}
              />
            ) : null}
          </svg>
        ))}
      </span>
      <span className="whitespace-nowrap font-semibold">{label}</span>
      {showCount ? (
        <span className="whitespace-nowrap text-(--yt-ink-muted)">
          ({ratingCount} {ratingCount === 1 ? "reseña" : "reseñas"})
        </span>
      ) : null}
    </span>
  );
}

/** Sort key for "best rated": the same smoothing search uses, so the two agree. */
export const ratingScore = bayesianRating;

const ORDER_TONE: Record<OrderStatus, Tone> = {
  pending_payment: "warning",
  payment_review: "warning",
  confirmed: "info",
  processing: "info",
  partially_shipped: "info",
  shipped: "info",
  delivered: "success",
  completed: "success",
  cancelled: "neutral",
  refunded: "neutral",
};

/** The word comes from packages/core status-words (§4.3), for the viewer. */
export function OrderStatusBadge({
  status,
  viewer = "shopper",
}: {
  status: OrderStatus;
  viewer?: StatusViewer;
}) {
  if (SWITCHES.statusBadges) return <StatusTag {...orderStatusTagProps({ status, viewer })} />;
  return (
    <Badge tone={ORDER_TONE[status]}>{statusWord("order_status", status, { viewer }).word}</Badge>
  );
}

/** A parcel's words as staff, sellers and drivers read them (packages/core). */
export const SHIPMENT_STATUS_LABEL: Readonly<Record<ShipmentStatus, string>> = statusWordMap(
  "shipment_status",
  "staff",
);

const SHIPMENT_TONE: Record<ShipmentStatus, Tone> = {
  pending: "neutral",
  picking: "info",
  packed: "info",
  ready_for_dispatch: "info",
  out_for_delivery: "info",
  delivered: "success",
  delivery_failed: "danger",
  returning: "warning",
  returned: "neutral",
  cancelled: "neutral",
};

export function ShipmentStatusBadge({
  status,
  viewer = "staff",
}: {
  status: ShipmentStatus;
  viewer?: StatusViewer;
}) {
  if (SWITCHES.statusBadges) return <StatusTag {...shipmentStatusTagProps({ status, viewer })} />;
  return (
    <Badge tone={SHIPMENT_TONE[status]}>
      {statusWord("shipment_status", status, { viewer }).word}
    </Badge>
  );
}

/**
 * A day as people write it (§10.4 long form), on the Costa Rica clock:
 * «lunes 23 de noviembre», never abbreviated, no comma. A wrapper of core
 * `formatDay` (§10.4 step 1), kept with today's signature so no page changes:
 *
 * - options with a `day` (every call that names a day): the long form, with
 *   the year when the options ask for one («lunes 23 de noviembre de 2026»),
 *   and the time after a comma when they ask for an hour;
 * - options without a `day` (a month, «noviembre de 2026»): not a day, so
 *   still written by `Intl` as before.
 *
 * Date-only strings (YYYY-MM-DD) are calendar dates and never shift.
 */
export function formatDate(
  value: string,
  options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
): string {
  if (options.day === undefined) return formatMonth(value, options);
  return formatDay(value, {
    form: "long",
    year: options.year !== undefined,
    time: options.hour !== undefined,
    locale: "es",
  });
}

/** A month and year as before («noviembre de 2026»), in the Costa Rica calendar. */
function formatMonth(value: string, options: Intl.DateTimeFormatOptions): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Intl.DateTimeFormat("es-CR", {
    ...options,
    timeZone: dateOnly ? "UTC" : "America/Costa_Rica",
  }).format(new Date(dateOnly ? `${value}T00:00:00Z` : value));
}

/**
 * A moment with its day and time (§10.4): «viernes 27 de noviembre, 6:33 p. m.».
 * The long form, because a page that uses this may be prerendered and cached,
 * where no «now» exists to write «hoy» or «ayer»; the short form needs a `now`
 * from a part of the page that is drawn per request (core `formatDay`).
 */
export const formatDateTime = (value: string) =>
  formatDay(value, { form: "long", time: true, locale: "es" });
