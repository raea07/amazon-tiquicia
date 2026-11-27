/**
 * The signature elements of our own delivery (§4.1, §4.2, §4.5, §5.5, §5.6):
 * the wheel, the delivery strip, the arrival date, the delivery code block and
 * the route line. These are the only components allowed to use `--yt-brand`
 * (achiote), so the ratchet can keep `brand` out of every screen.
 */

import type { ReactNode } from "react";
import { Icon } from "./icon";
import { type RootProps, rootAttrs } from "./root";
import { BAND_RING, cx, FOCUS_RING_INSET, KEEP, stepWithWeight, TYPE } from "./style";

export type WheelProps = RootProps & {
  /** §4.1 sizes: 24 strip (phone), 28 strip (desktop), 32 route-line marker, 48 unpainted empty state. */
  size: 24 | 28 | 32 | 48;
  /** §4.1: painted (achiote and maíz) or unpainted (ink outline, "nothing delivered yet"). */
  painted: boolean;
  /**
   * §4.1: the accessible name, «Entregado por Yuntera, con nuestros propios
   * repartidores» or «Aquí va su pedido»; `null` when the words beside it
   * already say it (the strip's sentence), and the wheel is then hidden.
   */
  label: string | null;
};

/**
 * The painted oxcart wheel: "Yuntera lo lleva" (§4.1). At most one per
 * screen; never on errors, checkout steps or e-mail. The rim follows
 * `--yt-wheel-rim` (light in dark), the paint never changes.
 */
export function Wheel({ size, painted, label, className, ...root }: WheelProps) {
  const spokes = [0, 45, 90, 135];
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cx("block shrink-0", className)}
      data-wheel={painted ? "painted" : "unpainted"}
      {...rootAttrs(root)}
    >
      {painted ? <circle cx="24" cy="24" r="19" fill="var(--yt-brand)" /> : null}
      <circle cx="24" cy="24" r="20" fill="none" stroke="var(--yt-wheel-rim)" strokeWidth="4" />
      {spokes.map((angle) => (
        <line
          key={angle}
          x1="24"
          y1="6"
          x2="24"
          y2="42"
          stroke={painted ? "var(--yt-warning)" : "var(--yt-wheel-rim)"}
          strokeWidth="2.5"
          strokeLinecap="round"
          transform={`rotate(${angle} 24 24)`}
        />
      ))}
      <circle cx="24" cy="24" r="5" fill="var(--yt-wheel-rim)" />
    </svg>
  );
}

export type DeliveryStripProps = RootProps & {
  /** §5.5: the order part, set in bold («Pida hoy antes de las 2 p. m.»); from core `deliveryStripSentence().order`. */
  order: string;
  /** §5.5: the result («y le llega mañana, en el GAM.»); `deliveryStripSentence().arrival`. */
  arrival: string;
  /** §5.5: added from 900 px («Con nuestros propios repartidores.»); `deliveryStripSentence().ownDrivers`. */
  ownDrivers: string;
  /** §5.5: the zone link (44 px), the only place that asks for the zone on desktop. */
  zoneLink: { href: string; label: string };
  /** §4.1: the wheel's name, or null when the sentence says it. */
  wheelLabel: string | null;
};

/**
 * The full achiote delivery strip, version 1 (§4.2, §5.5): under the shop
 * header only, never in checkout, order, account or work tools.
 */
export function DeliveryStrip({
  order,
  arrival,
  ownDrivers,
  zoneLink,
  wheelLabel,
  className,
  ...root
}: DeliveryStripProps) {
  return (
    <section
      className={cx(
        "border-t-4 border-b border-(--yt-brand) bg-(--yt-brand) text-(--yt-on-brand)",
        BAND_RING.brand,
        className,
      )}
      {...rootAttrs(root)}
    >
      <div className="shell flex min-h-13 flex-wrap items-center gap-3 py-2">
        <Wheel size={24} painted label={wheelLabel} className="min-[900px]:size-7" />
        <p className={cx(TYPE.small, "min-w-0 flex-[1_1_12em] font-medium", KEEP.breakWord)}>
          <strong className="font-bold">{order}</strong> {arrival}
          <span className="hidden min-[900px]:inline"> {ownDrivers}</span>
        </p>
        <a
          href={zoneLink.href}
          className={cx(
            "inline-flex min-h-11 items-center px-2 font-semibold whitespace-nowrap text-inherit underline",
            FOCUS_RING_INSET,
          )}
        >
          {zoneLink.label}
        </a>
      </div>
    </section>
  );
}

export type ArrivalDateProps = RootProps & {
  /** §10.4 long form from core `formatDay(…, { form: "long" })`, or the strip's words («Llega mañana, miércoles 25 de noviembre»). */
  children: ReactNode;
  /** §4.2: `line` = achiote text (the date in a buy box or card); `stamp` = the «Llega antes» stamp; `delivered` = «Entregado por Yuntera». */
  form: "line" | "stamp" | "delivered";
};

/** The arrival date or «Entregado por Yuntera» in achiote (§4.2). Never next to a form field. */
export function ArrivalDate({ children, form, className, ...root }: ArrivalDateProps) {
  return (
    <span
      className={cx(
        form === "stamp"
          ? cx(
              "inline-flex items-center rounded-(--yt-radius-tag) border-[1.5px] border-(--yt-brand) px-2 py-0.5",
              stepWithWeight("fine", "font-semibold"),
            )
          : "font-semibold",
        "text-(--yt-brand)",
        KEEP.words,
        className,
      )}
      {...rootAttrs(root)}
    >
      {children}
    </span>
  );
}

export type CodeBlockProps = RootProps & {
  /** §4.2: the delivery code. Shopper screens only; never staff, seller, driver or warehouse (§4.4). */
  code: string;
  /** The words above the code («Su código de entrega»). */
  title: string;
  /** One sentence under it («Dígaselo a quien le entregue el paquete.»). */
  sentence: string;
};

/** The delivery code block (§4.2, T5): the largest thing on the shopper's order page. */
export function CodeBlock({ code, title, sentence, className, ...root }: CodeBlockProps) {
  return (
    <section
      className={cx(
        "flex flex-col gap-2 bg-(--yt-brand) p-6 text-(--yt-on-brand)",
        BAND_RING.brand,
        className,
      )}
      {...rootAttrs(root)}
    >
      <h2 className={TYPE.h3}>{title}</h2>
      <p className={cx(TYPE.code, KEEP.anywhere)} translate="no">
        {code}
      </p>
      <p className={TYPE.small}>{sentence}</p>
    </section>
  );
}

/** Where a station sits in the sequence (§4.3 «Route-line words are positions, not states»). */
export type StationPosition = "done" | "now" | "todo";

export interface RouteStation {
  /** React key. */
  key: string;
  /** §4.5: the step's words («Pedido confirmado», «Paso 2: Pago», «Parada 3: María F.»). */
  label: ReactNode;
  /** §4.5: done, now or to do. */
  position: StationPosition;
  /**
   * §4.5 `.linea .sr`: the hidden words before the station that say where it
   * sits («Paso 2 de 3: », «Parada 3 de 8: »), written by the caller from
   * packages/i18n. Required: a screen reader hears every station's place.
   */
  stepLabel: string;
  /** §4.5: the position word above the station («Hecho», «Ahora», «Falta»), in every form. */
  positionWord?: string;
  /** §4.5: the station's time, from core `formatDay`/`formatTime`. */
  time?: string;
  /** A link to the station (a stop's page). */
  href?: string;
  /** A stable hook for the journeys (§20.5), on the station's `<li>`. */
  "data-testid"?: string;
}

export type RouteLineProps = RootProps & {
  /** §4.5: `steps` checkout (horizontal, numbered), `track` order tracking (horizontal ≥ 600, vertical below), `stops` the driver's stops (vertical). */
  form: "steps" | "track" | "stops";
  /** The list's accessible name («Pasos del pago», «Dónde va su pedido»). */
  label: string;
  /** The stations in order. */
  stations: readonly RouteStation[];
  /**
   * §4.1, §4.5: the wheel on the «now» station, with its name («Aquí va su
   * pedido»). Only in shopper tracking and the driver's stops; never in
   * `steps`. Null: no wheel.
   */
  wheelLabel: string | null;
};

/** One route line with stations (§4.5, §5.6). Each station has its words: never colour or shape alone. */
export function RouteLine({
  form,
  label,
  stations,
  wheelLabel,
  className,
  ...root
}: RouteLineProps) {
  const vertical = form === "stops";
  return (
    <ol
      aria-label={label}
      data-form={form}
      className={cx(
        "m-0 grid list-none p-0",
        vertical || form === "track" ? "grid-cols-1" : "grid-flow-col auto-cols-fr",
        form === "track" && "min-[600px]:grid-flow-col min-[600px]:auto-cols-fr",
        className,
      )}
      {...rootAttrs(root)}
    >
      {stations.map((station, index) => {
        const showWheel = form !== "steps" && station.position === "now" && wheelLabel;
        return (
          <li
            key={station.key}
            data-position={station.position}
            data-testid={station["data-testid"]}
            aria-current={station.position === "now" ? "step" : undefined}
            className={cx("relative flex min-w-0 gap-2 pt-2 pr-2", TYPE.small, KEEP.breakWord)}
          >
            <span aria-hidden={showWheel ? undefined : true} className="shrink-0">
              {showWheel ? (
                <Wheel size={32} painted label={wheelLabel} />
              ) : (
                <span
                  className={cx(
                    "grid size-[30px] place-items-center rounded-(--yt-radius-round) border-[2.5px] font-bold",
                    station.position === "done"
                      ? "border-(--yt-ink) bg-(--yt-ink) text-(--yt-page)"
                      : station.position === "now"
                        ? "border-4 border-(--yt-ink) bg-(--yt-page) text-(--yt-ink)"
                        : "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
                  )}
                >
                  {station.position === "done" ? (
                    <Icon name="check" size={14} />
                  ) : form === "steps" ? (
                    index + 1
                  ) : null}
                </span>
              )}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="sr-only">{station.stepLabel}</span>
              {station.positionWord ? (
                <span className={cx(stepWithWeight("fine", "font-bold"), "text-(--yt-ink-muted)")}>
                  {station.positionWord}
                </span>
              ) : null}
              {station.href ? (
                <a href={station.href} className="text-(--yt-link) underline">
                  {station.label}
                </a>
              ) : (
                <span className="text-(--yt-ink)">{station.label}</span>
              )}
              {station.time ? (
                <span className={cx("text-(--yt-ink-muted)", KEEP.nowrap)}>{station.time}</span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
