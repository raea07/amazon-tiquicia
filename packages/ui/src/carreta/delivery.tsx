/**
 * The signature elements of our own delivery (§4.1, §4.2, §4.5, §5.5, §5.6):
 * the wheel, the delivery strip, the arrival date, the delivery code block and
 * the route line. These are the only components allowed to use `--yt-brand`
 * (achiote), so the ratchet can keep `brand` out of every screen.
 */

import type { CSSProperties, ReactNode } from "react";
import { Icon } from "./icon";
import { type RootProps, rootAttrs } from "./root";
import { BAND_RING, cx, FOCUS_RING, FOCUS_RING_INSET, KEEP, stepWithWeight, TYPE } from "./style";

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
 * The wheel's paint (§4.1: "the paint does not change"). Fixed colours, the
 * same in light and dark and the same as the reference drawing
 * (docs/brand/system/src/assets.py `wheel_body`): a maíz ground, eight achiote
 * petals, a white hub with eight noche studs and a noche centre. They are
 * literal on purpose: no semantic token may move them, and the achiote petals
 * sit on a maíz ground, so the wheel keeps its paint on the achiote strip.
 */
export const WHEEL_PAINT = {
  ground: "#F2B705",
  petal: "#B8420F",
  hub: "#FFFFFF",
  stud: "#1E1A16",
} as const;

/** Petal and stud centres of the reference drawing (viewBox 0 0 100 100). */
const round2 = (n: number) => Math.round(n * 100) / 100;
const around = (radius: number, offset: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 + offset) * Math.PI) / 180;
    return {
      angle: i * 45,
      x: round2(50 + radius * Math.sin(a)),
      y: round2(50 - radius * Math.cos(a)),
    };
  });
const PETALS = around(30, 0);
const STUDS = around(12.5, 22.5);

/**
 * The painted oxcart wheel: "Yuntera lo lleva" (§4.1). At most one per
 * screen; never on errors, checkout steps or e-mail. Painted: the rim follows
 * `--yt-wheel-rim` (noche in light, texto-claro in dark), the paint never
 * changes. Unpainted: the ink outline of the empty state (rim, hub, centre).
 */
export function Wheel({ size, painted, label, className, ...root }: WheelProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cx("block shrink-0", painted ? undefined : "text-(--yt-ink)", className)}
      data-wheel={painted ? "painted" : "unpainted"}
      {...rootAttrs(root)}
    >
      {painted ? (
        <>
          <circle cx="50" cy="50" r="48" fill="var(--yt-wheel-rim)" />
          <circle cx="50" cy="50" r="43" fill={WHEEL_PAINT.ground} />
          {PETALS.map((p) => (
            <ellipse
              key={p.angle}
              cx={p.x}
              cy={p.y}
              rx="6.5"
              ry="11"
              transform={`rotate(${p.angle} ${p.x} ${p.y})`}
              fill={WHEEL_PAINT.petal}
            />
          ))}
          <circle cx="50" cy="50" r="18" fill={WHEEL_PAINT.hub} />
          {STUDS.map((s) => (
            <circle key={s.angle} cx={s.x} cy={s.y} r="2.2" fill={WHEEL_PAINT.stud} />
          ))}
          <circle cx="50" cy="50" r="6" fill={WHEEL_PAINT.stud} />
        </>
      ) : (
        <>
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="50" cy="50" r="18" fill="none" stroke="currentColor" strokeWidth="3" />
          <circle cx="50" cy="50" r="6" fill="currentColor" />
        </>
      )}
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
        {/* `.strip p`: 500 14/20, 15/20 from 900 px (the small step's size, then the label's) */}
        <p
          className={cx(
            stepWithWeight("small", "font-medium"),
            "min-w-0 flex-[1_1_12em] min-[900px]:text-[15px] min-[900px]:leading-5",
            KEEP.breakWord,
          )}
        >
          <strong className="font-bold">{order}</strong> {arrival}
          <span className="hidden min-[900px]:inline"> {ownDrivers}</span>
        </p>
        <a
          href={zoneLink.href}
          className={cx(
            stepWithWeight("small", "font-semibold"),
            "inline-flex min-h-11 items-center px-2 whitespace-nowrap text-inherit underline underline-offset-3 min-[900px]:text-[15px]",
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
          : // `.yt-line`: 600 14/20 in achiote
            stepWithWeight("small", "font-semibold"),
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
  /**
   * §4.5: the station's time, from core `formatDay`/`formatTime`. It wraps
   * between words (between the day and the time); the time itself holds
   * together by the no-break spaces core writes into it (§3 rule 8).
   */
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

/**
 * The classes of one station (carreta.css `.linea li`, `.linea.v li`): its
 * padding, and the stretch of line drawn from it to the next station (a 4 px
 * ink line once done, 2 px dashed edge still to do). Each set is written out
 * in full so Tailwind sees every class.
 */
const STATION = {
  across: {
    base: "pt-12 pr-2 before:absolute before:left-0 before:content-['']",
    done: "before:top-[18px] before:right-0 before:border-t-4 before:border-solid before:border-(--yt-ink)",
    now: "before:top-[18px] before:w-4 before:border-t-4 before:border-solid before:border-(--yt-ink)",
    todo: "before:top-[19px] before:right-0 before:border-t-2 before:border-dashed before:border-(--yt-edge)",
    marker: "top-1.5",
  },
  down: {
    base: "min-h-13 pb-4 pl-12 before:absolute before:bottom-0 before:content-['']",
    done: "before:top-[30px] before:left-[13px] before:border-l-4 before:border-solid before:border-(--yt-ink)",
    now: "before:top-[34px] before:left-[14px] before:border-l-2 before:border-dashed before:border-(--yt-edge)",
    todo: "before:top-[30px] before:left-[14px] before:border-l-2 before:border-dashed before:border-(--yt-edge)",
    marker: "top-0",
  },
  /** Order tracking: down under 600 px, across from 600 px (§4.5). */
  track: {
    base: "min-h-13 pb-4 pl-12 before:absolute before:bottom-0 before:content-[''] min-[600px]:min-h-0 min-[600px]:pt-12 min-[600px]:pr-2 min-[600px]:pb-0 min-[600px]:pl-0 min-[600px]:before:bottom-auto min-[600px]:before:left-0 min-[600px]:before:border-l-0",
    done: "before:top-[30px] before:left-[13px] before:border-l-4 before:border-solid before:border-(--yt-ink) min-[600px]:before:top-[18px] min-[600px]:before:right-0 min-[600px]:before:border-t-4",
    now: "before:top-[34px] before:left-[14px] before:border-l-2 before:border-dashed before:border-(--yt-edge) min-[600px]:before:top-[18px] min-[600px]:before:w-4 min-[600px]:before:border-t-4 min-[600px]:before:border-solid min-[600px]:before:border-(--yt-ink)",
    todo: "before:top-[30px] before:left-[14px] before:border-l-2 before:border-dashed before:border-(--yt-edge) min-[600px]:before:top-[19px] min-[600px]:before:right-0 min-[600px]:before:border-t-2",
    marker: "top-0 min-[600px]:top-1.5",
  },
} as const;

const MARKER: Record<StationPosition, string> = {
  done: "border-(--yt-ink) bg-(--yt-ink) text-(--yt-page)",
  now: "border-4 border-(--yt-ink) bg-(--yt-page) text-(--yt-ink)",
  todo: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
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
  const set = form === "stops" ? STATION.down : form === "track" ? STATION.track : STATION.across;
  return (
    <ol
      aria-label={label}
      data-form={form}
      style={{ "--n": String(stations.length) } as CSSProperties}
      className={cx(
        "m-0 grid list-none p-0",
        form === "stops" && "grid-cols-1",
        form === "steps" && "grid-cols-[repeat(var(--n),minmax(0,1fr))]",
        form === "track" && "grid-cols-1 min-[600px]:grid-cols-[repeat(var(--n),minmax(0,1fr))]",
        className,
      )}
      {...rootAttrs(root)}
    >
      {stations.map((station, index) => {
        const showWheel = form !== "steps" && station.position === "now" && wheelLabel;
        const last = index === stations.length - 1;
        return (
          <li
            key={station.key}
            data-position={station.position}
            data-testid={station["data-testid"]}
            aria-current={station.position === "now" ? "step" : undefined}
            className={cx(
              "relative min-w-0",
              TYPE.small,
              KEEP.breakWord,
              set.base,
              set[station.position],
              last && "before:hidden",
            )}
          >
            {showWheel ? (
              <span
                className={cx("absolute -left-px z-1", form === "stops" ? "-top-px" : "top-[5px]")}
              >
                <Wheel size={32} painted label={wheelLabel} />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className={cx(
                  "absolute left-0 z-1 grid size-[30px] place-items-center rounded-(--yt-radius-round) border-[2.5px]",
                  stepWithWeight("small", "font-bold"),
                  set.marker,
                  MARKER[station.position],
                )}
              >
                {station.position === "done" ? (
                  <Icon name="check" size={14} />
                ) : form === "steps" ? (
                  index + 1
                ) : null}
              </span>
            )}
            <span className="sr-only">{station.stepLabel}</span>
            {station.positionWord ? (
              <span
                className={cx(
                  "block",
                  stepWithWeight("fine", "font-bold"),
                  station.position === "now" ? "text-(--yt-ink)" : "text-(--yt-ink-muted)",
                )}
              >
                {station.positionWord}
              </span>
            ) : null}
            {station.href ? (
              <a
                href={station.href}
                className={cx(
                  "inline-flex min-h-11 items-center text-(--yt-link) underline underline-offset-3",
                  station.position === "todo" ? "font-medium" : "font-semibold",
                  FOCUS_RING,
                )}
              >
                {station.label}
              </a>
            ) : (
              <span
                className={cx(
                  "block text-(--yt-ink)",
                  station.position === "todo" ? "font-medium" : "font-semibold",
                )}
              >
                {station.label}
              </span>
            )}
            {station.time ? (
              // §3 rule 8: only the time is unbreakable (core writes it with
              // no-break spaces); the line may break between the day and the time.
              <span className={cx("block text-(--yt-ink-muted)", KEEP.words)}>{station.time}</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
