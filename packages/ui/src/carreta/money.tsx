/**
 * §5.12: money drawn large, in Epilogue with tabular lining figures. The
 * amount is written by core `formatPrice` (U+202F thousands, real minus, a
 * decimal comma only with céntimos), the same in Spanish and English.
 */

import { formatPrice } from "@yuntera/core";
import { type Locale, type RootProps, rootAttrs } from "./root";
import { cx, KEEP, TYPE } from "./style";

export type CarretaPriceProps = RootProps & {
  /** §5.12: the amount in céntimos, an integer. */
  amountMinor: number;
  /** §19.1: the language around the amount (the amount itself reads the same). Its presence selects the Carreta price. */
  locale: Locale;
  /** §5.12: `xl` (buy box, order total: `price-xl`) or `default` (cards, lines, summaries: `price`). */
  size?: "xl" | "default";
  /**
   * §5.7: a higher regular price, struck through, with its words for
   * assistive technology («Precio regular:»). The discount stamp is a
   * separate `Tag tone="discount"`.
   */
  regular?: { amountMinor: number; label: string };
  /**
   * §5.7: a card price may break inside the number when it does not fit
   * (200 % text). No other price does (§3 rule 8): an `xl` price steps down
   * to the `price` size instead (decision 70).
   */
  mayBreak?: boolean;
};

/** A price as a figure (§5.12). A price inside a sentence is plain text from `formatPrice`. */
export function CarretaPrice({
  amountMinor,
  size = "default",
  regular,
  mayBreak = false,
  className,
  locale: _locale,
  ...root
}: CarretaPriceProps) {
  // The one place that draws an amount as a figure (§5.12); written by core formatPrice.
  const amountText = formatPrice(amountMinor);
  const regularText = regular ? formatPrice(regular.amountMinor) : "";
  const xl = size === "xl";
  return (
    <span
      className={cx(
        // An xl price is a block and the container its amount is measured
        // against: at least 14em wide in a row, or the row's whole width.
        xl
          ? "@container/price flex min-w-0 flex-1 basis-[14em] flex-wrap items-baseline gap-x-2"
          : "inline-flex flex-wrap items-baseline gap-x-2",
        className,
      )}
      {...rootAttrs(root)}
    >
      <span
        className={cx(
          xl ? TYPE.priceXl : TYPE.price,
          "text-(--yt-ink)",
          // §3 rule 6 and §5.7: only a card price may break inside the number,
          // and only when it is longer than its line (200 % text on a 320 px
          // phone); every other amount never breaks (§3 rule 8).
          mayBreak ? KEEP.anywhere : KEEP.nowrap,
          // An xl amount in a box under 14em of its text (200 % text on a
          // phone) is drawn at the `price` size (20/32 = 0.625), so it stays
          // whole and the page does not scroll sideways. `zoom` scales the
          // size the text already has, whatever made it larger.
          xl && "@max-[14em]/price:[zoom:0.625]",
        )}
        data-may-break={mayBreak ? "" : undefined}
      >
        {amountText}
      </span>
      {regular && regular.amountMinor > amountMinor ? (
        <span className={cx(TYPE.small, "text-(--yt-ink-muted) tabular-nums", KEEP.nowrap)}>
          <span className="sr-only">{regular.label} </span>
          <s>{regularText}</s>
        </span>
      ) : null}
    </span>
  );
}
