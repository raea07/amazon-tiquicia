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
import { cx, FOCUS_RING, KEEP, TYPE } from "./style";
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
  /** §5.7: the rating as words: the number («4,5 de 5») and the count («(12 reseñas)»); stars are decorative. */
  rating?: { value: string; count: string };
  /** §5.7: «Vendido por Café Doña Marta» as text (the card is already a link). */
  soldBy?: string;
  /** §4.2, §5.7: «Entregado por Yuntera» (`delivered`) or the arrival date (`date`) in achiote. */
  delivery?: { form: "delivered" | "date"; text: string };
};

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
    <article className={cx("relative flex flex-col gap-1", className)} {...rootAttrs(root)}>
      <div className="relative aspect-square bg-(--yt-photo)">
        {image}
        {madeHere ? (
          <Tag tone="plain" className="absolute top-2 left-2">
            {madeHere}
          </Tag>
        ) : null}
      </div>
      {brand ? <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{brand}</p> : null}
      <h3 className={cx(TYPE.body, "font-medium text-(--yt-ink)", KEEP.anywhere)}>
        <a href={href} className={cx("after:absolute after:inset-0 hover:underline", FOCUS_RING)}>
          {name}
        </a>
      </h3>
      {rating ? (
        <p className={cx(TYPE.small, "text-(--yt-ink)")}>
          <span className="font-semibold">{rating.value}</span>{" "}
          <span className="text-(--yt-ink-muted)">{rating.count}</span>
        </p>
      ) : null}
      <div className="flex flex-wrap items-baseline gap-2">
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
  const button = cx(
    box,
    "grid place-items-center rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
    FOCUS_RING,
    "disabled:border-dashed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted)",
  );
  return (
    <div className={cx("inline-flex items-center gap-2", className)} {...rootAttrs(root)}>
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
        className={cx(TYPE.body, "min-w-8 text-center font-semibold tabular-nums")}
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
      <ul className="flex flex-col gap-2">
        {options.map((option) => {
          const body = (
            <>
              <span className={cx(TYPE.body, "font-semibold")}>{option.name}</span>
              <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{option.sentence}</span>
            </>
          );
          const box = cx(
            "flex min-h-11 flex-col rounded-(--yt-radius-control) p-4 text-(--yt-ink)",
            option.current ? "border-3 border-(--yt-ink)" : "border-2 border-(--yt-edge)",
          );
          return (
            <li key={option.key}>
              {option.unavailable ? (
                <span className={cx(box, "border-dashed")} aria-disabled="true">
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
