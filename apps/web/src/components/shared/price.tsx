import { type CountedNoun, formatPrice, formatQuantity, type QuantityUnit } from "@yuntera/core";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { CarretaPrice, cx, TYPE } from "@yuntera/ui";

/** A unit price: the price of `quantity` `unit` («₡1 456 por 100 g»). */
export interface UnitPrice {
  amountMinor: number;
  quantity: number;
  unit: QuantityUnit | CountedNoun;
}

/**
 * «₡1 456 por 100 g» / «₡1 456 per 100 g»: the amount by core's formatPrice
 * and the quantity by core's formatQuantity (U+202F in the amount, U+00A0
 * between the number and its unit, §3 rule 8), joined by the shell's words.
 */
export function unitPriceText(
  words: WebMessages["shell"],
  locale: Locale,
  unit: UnitPrice,
): string {
  return words.unitPrice(
    formatPrice(unit.amountMinor),
    formatQuantity(unit.quantity, unit.unit, { locale }),
  );
}

/**
 * A price as a figure, as every shop page draws it (SISTEMA.md §5.12): the
 * Carreta price in Epilogue (`xl` in a buy box or a total, the default size
 * in lines and summaries), the struck regular price when it is higher, and
 * the unit price under it in muted text. A price inside a sentence is plain
 * text from core's formatPrice, never this component.
 */
export function ShopPrice({
  amountMinor,
  locale,
  words,
  size = "default",
  regularMinor,
  unit,
  className,
  "data-testid": testId,
}: {
  amountMinor: number;
  locale: Locale;
  words: WebMessages["shell"];
  size?: "xl" | "default";
  /** The regular price before a discount (shown struck through only when higher). */
  regularMinor?: number | null;
  unit?: UnitPrice;
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <span className={cx("flex min-w-0 flex-col gap-1", className)} data-testid={testId}>
      <CarretaPrice
        amountMinor={amountMinor}
        locale={locale}
        size={size}
        regular={
          regularMinor && regularMinor > amountMinor
            ? { amountMinor: regularMinor, label: words.card.regularPrice }
            : undefined
        }
      />
      {unit ? (
        <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
          {unitPriceText(words, locale, unit)}
        </span>
      ) : null}
    </span>
  );
}
