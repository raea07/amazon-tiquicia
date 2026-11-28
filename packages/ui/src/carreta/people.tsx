/**
 * §4.4 and §5.8: sellers as people with a trade. Monogram or approved logo,
 * the name as a 44 px link, their own one-line trade; on their shop page the
 * facts row. A seller block never shows a buyer's personal data.
 */

import type { ReactNode } from "react";
import { type RootProps, rootAttrs } from "./root";
import { cx, FOCUS_RING, KEEP, stepWithWeight, TYPE } from "./style";

export type MonogramProps = RootProps & {
  /** §4.4: the seller's name; its first letter is drawn (Epilogue 800 on band). */
  name: string;
  /** §4.4: 48 in a block, 96 on the shop face. */
  size?: 48 | 96;
};

/** The seller's monogram (§4.4): first letter, Epilogue 800 on band, 1.5 px edge, 2 px radius. Decorative. */
export function Monogram({ name, size = 48, className, ...root }: MonogramProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-(--yt-radius-tag) border-[1.5px] border-(--yt-edge) bg-(--yt-band) font-(family-name:--yt-font-title) font-extrabold text-(--yt-ink)",
        size === 96 ? "size-24 text-[44px]" : "size-12 text-[22px]",
        className,
      )}
      {...rootAttrs(root)}
    >
      {name.trim().charAt(0).toLocaleUpperCase("es")}
    </span>
  );
}

export type SellerBlockProps = RootProps & {
  /** §4.4: the shop's name, a 44 px link to its page. */
  name: string;
  /** §4.4: the shop page. */
  href: string;
  /** §4.4: their own one-line trade («Café de altura tostado en Tarrazú»). */
  trade: string;
  /** §5.7, §4.4: the words before the link on a product («Vendido por»); omitted in lists of sellers. */
  lead?: string;
  /** §4.4: the approved logo at the monogram's size (next-kit `ShopLogo`); without it, the monogram. */
  logo?: ReactNode;
  /** §4.4 optional, approved by the seller: «Desde San Marcos de Tarrazú, San José». */
  place?: string;
  /** §4.4 optional: «Atiende: Marta». */
  attendedBy?: string;
  /**
   * `alone` (default): the block stands by itself in a buy box or a page, with
   * 16 px above and below and a rule under it (`.seller` of carreta.css).
   * `inList`: a row of a list of sellers, whose list draws the rules.
   */
  frame?: "alone" | "inList";
};

/** A seller in a buy box, a card or a list (§4.4, §5.8). */
export function SellerBlock({
  name,
  href,
  trade,
  lead,
  logo,
  place,
  attendedBy,
  frame = "alone",
  className,
  ...root
}: SellerBlockProps) {
  return (
    <div
      className={cx(
        "flex items-start gap-3",
        frame === "alone" && "border-b border-(--yt-rule) py-4",
        className,
      )}
      data-frame={frame}
      {...rootAttrs(root)}
    >
      {logo ?? <Monogram name={name} />}
      <div className={cx("flex min-w-0 flex-col", TYPE.small, "text-(--yt-ink-muted)")}>
        <span>
          {lead ? <>{lead} </> : null}
          <a
            href={href}
            className={cx(
              // The name at the body step (16/24, 600), the rest of the block at `small`.
              "inline-flex min-h-11 items-center text-(--yt-ink) underline underline-offset-3 hover:decoration-2",
              stepWithWeight("body", "font-semibold"),
              FOCUS_RING,
              KEEP.breakWord,
            )}
          >
            {name}
          </a>
        </span>
        <span>{trade}</span>
        {place ? <span>{place}</span> : null}
        {attendedBy ? <span>{attendedBy}</span> : null}
      </div>
    </div>
  );
}

export type ShopFaceProps = RootProps & {
  /** §4.4: the shop's name, the page's H1 (`title` step). */
  name: string;
  /** §4.4: the trade line. */
  trade: string;
  /** §4.4: the approved logo at 96 px; without it, the monogram. */
  logo?: ReactNode;
  place?: string;
  attendedBy?: string;
  /** §4.4: the facts row (products, who delivers, how fast they answer), as `Facts`. */
  facts?: ReactNode;
};

/** The head of a seller's storefront (§4.4, T2 storefront). */
export function ShopFace({
  name,
  trade,
  logo,
  place,
  attendedBy,
  facts,
  className,
  ...root
}: ShopFaceProps) {
  return (
    <header className={cx("flex flex-col gap-4", className)} {...rootAttrs(root)}>
      <div className="flex items-start gap-4">
        {logo ?? <Monogram name={name} size={96} />}
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className={cx(TYPE.title, "text-(--yt-ink)", KEEP.anywhere)}>{name}</h1>
          <p className={cx(TYPE.body, "text-(--yt-ink)")}>{trade}</p>
          {place ? <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{place}</p> : null}
          {attendedBy ? (
            <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{attendedBy}</p>
          ) : null}
        </div>
      </div>
      {facts}
    </header>
  );
}
