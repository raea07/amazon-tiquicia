/**
 * §5.7 product card, §5.9 quantity stepper, §5.33 variant choice: the shop's
 * pieces that need no client state (a stepper's buttons and a variant's
 * links go to the server).
 */

import type { ReactNode } from "react";
import { ArrivalDate } from "./delivery";
import { Icon } from "./icon";
import { CarretaPrice } from "./money";
import { type Locale, type RootProps, rootAttrs } from "./root";
import { cx, FOCUS_RING, FOCUS_RING_INSET, KEEP, stepWithWeight, TYPE } from "./style";
import { Tag } from "./tag";

export type ProductCardProps = RootProps & {
  /** §5.7: the product page; the whole card is this one link. */
  href: string;
  /** §5.7: the product's name (16 Fira 500). */
  name: string;
  /** §5.7: the brand above the name (14 muted). */
  brand?: string;
  /** §5.7: the 1:1 photo on photo ground (next-kit `ProductImage`), or the neutral placeholder (§13). */
  image: ReactNode;
  /** §5.7, §5.12: the price in céntimos. */
  amountMinor: number;
  /** §19.1. */
  locale: Locale;
  /** §5.7: the old price and its words for assistive technology («Precio regular:»). */
  regular?: { amountMinor: number; label: string };
  /** §5.7: the discount stamp's words («−18 %», core `formatQuantity(18, "%")`). */
  discount?: string;
  /** §5.7: the unit price line («₡1 950 por 100 g»). */
  unitPrice?: string;
  /** §5.7: the optional plain stamp on the photo («Hecho en Costa Rica»). */
  madeHere?: string;
  /**
   * §5.7: the rating. `score` (0 to 5, e.g. core `ratingScore`) draws the
   * decorative stars (hidden from assistive technology, and hidden under
   * 900 px); `value` («4,5 de 5») and `count` («(12 reseñas)») are the
   * written words that carry it.
   */
  rating?: { score: number; value: string; count: string };
  /** §5.7: «Vendido por Café Doña Marta» as text (the card is already a link). */
  soldBy?: string;
  /** §4.2, §5.7: «Entregado por Yuntera» (`delivered`) or the arrival date (`date`) in achiote. */
  delivery?: { form: "delivered" | "date"; text: string };
};

/** The one focus ring of §2.3, drawn round the card while its name's link has focus. */
const CARD_RING =
  "has-[a[data-card-link]:focus-visible]:outline-3 has-[a[data-card-link]:focus-visible]:outline-solid has-[a[data-card-link]:focus-visible]:outline-offset-2 has-[a[data-card-link]:focus-visible]:outline-(--yt-ring)";

/** One product in a grid (§5.7). 2 across under 900, 3 with filters, 4 without (the grid is the page's). */
export function ProductCard({
  href,
  name,
  brand,
  image,
  amountMinor,
  locale,
  regular,
  discount,
  unitPrice,
  madeHere,
  rating,
  soldBy,
  delivery,
  className,
  ...root
}: ProductCardProps) {
  return (
    <article
      className={cx(
        // A container, so the link's scroll margin can reach the card's top (cqw).
        "@container/pcard relative flex min-w-0 flex-col gap-1",
        // The name's link covers the whole card (its ::after), so the card is the
        // target and the ring goes round the card, not round a line of the name.
        CARD_RING,
        className,
      )}
      {...rootAttrs(root)}
    >
      <div className="relative mb-2 aspect-square overflow-hidden rounded-(--yt-radius-photo) bg-(--yt-photo)">
        {image}
        {madeHere ? (
          <Tag tone="plain" className="absolute top-2 left-2 max-w-[calc(100%-16px)]">
            {madeHere}
          </Tag>
        ) : null}
      </div>
      {brand ? (
        <p className={cx(stepWithWeight("small", "font-medium"), "text-(--yt-ink-muted)")}>
          {brand}
        </p>
      ) : null}
      <h3 className={cx(stepWithWeight("body", "font-medium"), "text-(--yt-ink)", KEEP.anywhere)}>
        <a
          href={href}
          className={cx(
            "text-(--yt-ink) no-underline after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-3",
            // the ring is the card's (CARD_RING); the link shows its underline when focused
            "focus-visible:underline focus-visible:underline-offset-3 focus-visible:outline-none",
            // §2.3: the ring is round the whole card, but the browser scrolls the
            // focused link (one line of the name) into view. Its scroll margin
            // reaches up past the square photo (100cqw), the brand line and the
            // ring, so a Tab never leaves the ring's top under a sticky header;
            // its bottom margin reaches past the lines under the name.
            "scroll-mt-[calc(100cqw+1rem+2lh)] scroll-mb-[8lh]",
          )}
          data-card-link=""
        >
          {name}
        </a>
      </h3>
      {rating ? (
        <p className={cx(TYPE.small, "inline-flex flex-wrap items-center gap-x-2 text-(--yt-ink)")}>
          <RatingStars score={rating.score} className={CARD_STARS} />
          <span className="font-semibold">{rating.value}</span>{" "}
          <span className="text-(--yt-ink-muted)">{rating.count}</span>
        </p>
      ) : null}
      <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
        <CarretaPrice amountMinor={amountMinor} locale={locale} regular={regular} mayBreak />
        {discount ? <Tag tone="discount">{discount}</Tag> : null}
      </div>
      {unitPrice ? <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{unitPrice}</p> : null}
      {soldBy ? <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{soldBy}</p> : null}
      {delivery ? (
        <p className={TYPE.small}>
          <ArrivalDate form={delivery.form === "delivered" ? "delivered" : "line"}>
            {delivery.text}
          </ArrivalDate>
        </p>
      ) : null}
    </article>
  );
}

const STAR_POINTS = "7,1 8.8,5 13,5.4 9.8,8.2 10.8,12.5 7,10.3 3.2,12.5 4.2,8.2 1,5.4 5.2,5";
const STAR_OFFSETS = [0, 15, 30, 45, 60] as const;

/** The card hides its stars under 900 px (§5.7), where the words suffice. */
const CARD_STARS = "hidden shrink-0 text-(--yt-ink) min-[900px]:inline-block";

export type RatingStarsProps = {
  /** 0 to 5 (e.g. core `ratingScore`); the filled share of the five stars. */
  score: number;
  /** Replaces the default classes (shown at every width, in ink). */
  className?: string;
};

/**
 * Five decorative stars, 74 × 14 (§5.7 `.stars`): outlines, and the filled
 * share of `score` out of 5 clipped by an inner svg (no ids, so many cards on
 * one page never share a clip). Hidden from assistive technology: always draw
 * it beside the written rating («4,5 de 5»), which carries the meaning.
 */
export function RatingStars({
  score,
  className = "inline-block shrink-0 text-(--yt-ink)",
}: RatingStarsProps) {
  const share = Math.min(5, Math.max(0, Number.isFinite(score) ? score : 0)) / 5;
  const filled = Math.round(74 * share * 100) / 100;
  return (
    <svg
      viewBox="0 0 74 14"
      width="74"
      height="14"
      aria-hidden="true"
      focusable="false"
      data-score={Math.round(share * 50) / 10}
      className={className}
    >
      {STAR_OFFSETS.map((x) => (
        <polygon
          key={`o${x}`}
          points={STAR_POINTS}
          transform={`translate(${x} 0)`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ))}
      <svg width={filled} height="14" viewBox={`0 0 ${filled} 14`} aria-hidden="true">
        {STAR_OFFSETS.map((x) => (
          <polygon
            key={`f${x}`}
            points={STAR_POINTS}
            transform={`translate(${x} 0)`}
            fill="currentColor"
          />
        ))}
      </svg>
    </svg>
  );
}

export type QuantityStepperProps = RootProps & {
  /** The form field the buttons post («quantity»). */
  name: string;
  /** The quantity now. */
  value: number;
  /** §5.9: − is disabled (dashed) at the minimum, 1. */
  min?: number;
  /** + is disabled at the maximum (the stock). */
  max: number;
  /** §5.9: the − button's name for assistive technology («Quitar uno»). */
  decreaseLabel: string;
  /** §5.9: the + button's name («Agregar uno»). */
  increaseLabel: string;
  /** §5.9: the name of the number between them («Cantidad»). */
  valueLabel: string;
  /** §5.9: 48 px buttons (default) or 44 in cart lines (`line`). */
  size?: "default" | "line";
  /** Disables both buttons (while the form is being sent). */
  disabled?: boolean;
};

/**
 * − output + (§5.9). Each button is a submit button that posts `name` with
 * the new quantity, so it updates without an «Actualizar» button and without
 * client state. Put it inside the line's `<form>`. «Quitar» is a separate
 * link-button.
 */
export function QuantityStepper({
  name,
  value,
  min = 1,
  max,
  decreaseLabel,
  increaseLabel,
  valueLabel,
  size = "default",
  disabled = false,
  className,
  ...root
}: QuantityStepperProps) {
  const box = size === "line" ? "size-11" : "size-12";
  // `.qty`: one bordered group; the buttons have no edge of their own, so the
  // ring is drawn inside them (§2.3 inset ring).
  const button = cx(
    box,
    "grid cursor-pointer place-items-center border-0 bg-transparent text-(--yt-ink)",
    "active:translate-y-px",
    FOCUS_RING_INSET,
    "disabled:cursor-not-allowed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted) disabled:translate-y-0",
  );
  return (
    <div
      className={cx(
        "inline-flex w-fit flex-none items-center rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page)",
        className,
      )}
      {...rootAttrs(root)}
    >
      <button
        type="submit"
        name={name}
        value={value - 1}
        aria-label={decreaseLabel}
        disabled={disabled || value <= min}
        className={button}
      >
        <Icon name="menos" />
      </button>
      <output
        aria-label={valueLabel}
        className={cx(TYPE.h3, "min-w-10 text-center text-(--yt-ink) tabular-nums")}
      >
        {value}
      </output>
      <button
        type="submit"
        name={name}
        value={value + 1}
        aria-label={increaseLabel}
        disabled={disabled || value >= max}
        className={button}
      >
        <Icon name="mas" />
      </button>
    </div>
  );
}

export interface VariantOption {
  /** React key (the offer id). */
  key: string;
  /** §5.33: the product page with `?variante=`. */
  href: string;
  /** §5.33: the variant's name, in bold («Negro»). */
  name: string;
  /** §5.33: its price and date in a sentence («₡19 500 · llega el viernes 27»). */
  sentence: string;
  /** The variant shown now. */
  current: boolean;
  /** Out of stock: shown, not a link. */
  unavailable?: boolean;
}

export type VariantChoiceProps = RootProps & {
  /** §5.33: the attribute's name as the group's label («Elija el color»). */
  legend: string;
  /** §5.33: up to 6 shown as choice rows; more go in a select (the page's `FieldSelect`). */
  options: readonly VariantOption[];
};

/** Variants as choice rows that are links (§5.33): the server answers each, no client state. */
export function VariantChoice({ legend, options, className, ...root }: VariantChoiceProps) {
  return (
    <nav aria-label={legend} className={cx("flex flex-col gap-2", className)} {...rootAttrs(root)}>
      <p className={cx(TYPE.label, "text-(--yt-ink)")}>{legend}</p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {options.map((option) => {
          const body = (
            <>
              <span className={stepWithWeight("body", "font-bold")}>{option.name}</span>
              <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{option.sentence}</span>
            </>
          );
          const box = cx(
            "flex min-h-14 flex-col rounded-(--yt-radius-control) text-(--yt-ink) no-underline hover:border-(--yt-ink)",
            option.current
              ? "border-3 border-(--yt-primary) p-[13px_15px]"
              : "border-2 border-(--yt-edge) p-4",
          );
          return (
            <li key={option.key}>
              {option.unavailable ? (
                <span
                  className={cx(box, "border-dashed bg-(--yt-band) text-(--yt-ink-muted)")}
                  aria-disabled="true"
                >
                  {body}
                </span>
              ) : (
                <a
                  href={option.href}
                  aria-current={option.current ? "true" : undefined}
                  className={cx(box, FOCUS_RING)}
                >
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
