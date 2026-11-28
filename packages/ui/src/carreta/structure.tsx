/**
 * The structural pieces of §5 that need no client state: page head, rows and
 * facts, tabs row, breadcrumbs, disclosure, pager, the detail layout and its
 * danger zone, history as sentences, the decision queue item, task rows and
 * key values, empty/error/offline states, the skip link, the lockup, an
 * upload slot and the refused scan.
 */

import { markGeometry } from "@yuntera/brand";
import type { ReactNode } from "react";
import { carretaButtonClass } from "./button";
import { Wheel } from "./delivery";
import { Icon, type IconName } from "./icon";
import { type RootProps, rootAttrs } from "./root";
import { BAND_RING, cx, FOCUS_RING, FOCUS_RING_INSET, KEEP, stepWithWeight, TYPE } from "./style";
import { Tag } from "./tag";

/** A link inside running text or a list (base.css `a`): añil, underlined, 3 px under the letters. */
const LINK = "text-(--yt-link) underline underline-offset-3 hover:decoration-2";

// ── Page head (§3 rule 4, §2.5.6 PageHeader → PageHead) ─────────────────────

export type PageHeadProps = RootProps & {
  /** The page's H1. */
  title: string;
  /** §3 rule 4: `shop` pages use the `title` step; back-office pages (side bar) use `section`. */
  level: "shop" | "tool";
  /** One sentence under the title. */
  children?: ReactNode;
  /** Actions at the end of the row (buttons, at most one primary). */
  actions?: ReactNode;
  /** A back link or breadcrumbs above the title. */
  back?: ReactNode;
  /** A status stamp beside the title (T5, T9). */
  status?: ReactNode;
};

/** A page's title row (no eyebrow, no capitals). */
export function PageHead({
  title,
  level,
  children,
  actions,
  back,
  status,
  className,
  ...root
}: PageHeadProps) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-2", className)} {...rootAttrs(root)}>
      {back}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1
              className={cx(
                level === "shop" ? TYPE.title : TYPE.section,
                "min-w-0 text-(--yt-ink)",
                level === "shop" ? KEEP.anywhere : KEEP.breakWord,
              )}
            >
              {title}
            </h1>
            {status}
          </div>
          {children ? (
            <p className={cx(TYPE.body, "max-w-2xl text-(--yt-ink-muted)")}>{children}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

// ── Definition rows and facts (§5.10) ───────────────────────────────────────

export interface TermValue {
  /** React key. */
  key: string;
  /** The term («Peso»). */
  term: ReactNode;
  /** The value («340 g», from core `formatQuantity`). */
  value: ReactNode;
}

export type RowsProps = RootProps & {
  /** §5.10: term and value; the value wraps under the term when space or text size demands. */
  items: readonly TermValue[];
};

/** Definition rows (§5.10, `.rows`): replaces the hand-made `<dl>`. */
export function Rows({ items, className, ...root }: RowsProps) {
  return (
    <dl
      className={cx("m-0 border-t border-(--yt-rule) text-(--yt-ink)", className)}
      {...rootAttrs(root)}
    >
      {items.map((item) => (
        <div
          key={item.key}
          className={cx(
            "flex flex-wrap gap-x-4 gap-y-1 border-b border-(--yt-rule) py-3",
            stepWithWeight("label", "font-normal"),
          )}
        >
          <dt className={cx("min-w-0 flex-[0_1_8em] font-semibold", KEEP.breakWord)}>
            {item.term}
          </dt>
          <dd className={cx("m-0 min-w-0 flex-[1_1_12em]", KEEP.breakWord)}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type FactsProps = RootProps & {
  /** §5.10: term and value side by side; they stack in a frame narrower than 420 px (container query). */
  items: readonly TermValue[];
};

/** The facts of a detail (§5.10, `.facts`): «Cliente», «Distrito», «Llega» … */
export function Facts({ items, className, ...root }: FactsProps) {
  return (
    <div className={cx("@container min-w-0", className)} {...rootAttrs(root)}>
      <dl
        className={cx(
          "m-0 grid grid-cols-1 gap-x-4 gap-y-2 text-(--yt-ink) @[420px]:grid-cols-[minmax(0,9em)_minmax(0,1fr)]",
          TYPE.body,
        )}
      >
        {items.map((item) => (
          <div key={item.key} className="contents">
            <dt className={cx("min-w-0 text-(--yt-ink-muted)", KEEP.breakWord)}>{item.term}</dt>
            <dd className={cx("m-0 mb-2 min-w-0 @[420px]:mb-0", KEEP.breakWord)}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// ── Tabs row (§5.11) ────────────────────────────────────────────────────────

export interface TabsRowItem {
  /** React key. */
  key: string;
  /** The view's address (`?vista=`). */
  href: string;
  /** The view's words («Por preparar»). */
  label: string;
  /** §5.11: a count in brackets, muted («(3)»), written by the caller. */
  count?: string;
  /** The view shown now: bold, 3 px ink underline, aria-current. */
  current: boolean;
  /** A stable hook for the journeys (§20.5). */
  "data-testid"?: string;
}

export type TabsRowProps = RootProps & {
  /** The row's accessible name («Vistas de pedidos»). */
  label: string;
  /** §5.11: saved views or in-page views; the row wraps and never scrolls out of sight. */
  items: readonly TabsRowItem[];
};

/** Saved views and in-page views as links (§5.11, `.tabs-row`). */
export function TabsRow({ label, items, className, ...root }: TabsRowProps) {
  return (
    <nav aria-label={label} className={className} {...rootAttrs(root)}>
      <ul className="m-0 flex list-none flex-wrap gap-x-1 border-b border-(--yt-rule) p-0">
        {items.map((item) => (
          <li key={item.key} className="min-w-0">
            <a
              href={item.href}
              aria-current={item.current ? "page" : undefined}
              data-testid={item["data-testid"]}
              className={cx(
                "inline-flex min-h-11 items-center gap-2 border-b-3 px-3 text-(--yt-ink) no-underline hover:underline hover:underline-offset-3",
                item.current
                  ? cx(stepWithWeight("label", "font-bold"), "border-(--yt-ink)")
                  : cx(stepWithWeight("label", "font-normal"), "border-transparent"),
                KEEP.words,
                FOCUS_RING_INSET,
              )}
            >
              {item.label}
              {item.count ? (
                <span className="font-normal text-(--yt-ink-muted)">{item.count}</span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ── Breadcrumbs (§5.21) ─────────────────────────────────────────────────────

export type BreadcrumbsProps = RootProps & {
  /** The trail's accessible name («Está en»). */
  label: string;
  /** §5.21: links 44 px tall and wide; the last item, the current page, as text with aria-current. */
  items: readonly { key: string; label: string; href?: string }[];
};

/** Where the page sits (§5.21, `.crumbs`). */
export function Breadcrumbs({ label, items, className, ...root }: BreadcrumbsProps) {
  return (
    <nav aria-label={label} className={className} {...rootAttrs(root)}>
      <ol
        className={cx(
          "m-0 flex list-none flex-wrap items-center gap-x-1 p-0 text-(--yt-ink-muted)",
          TYPE.small,
        )}
      >
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.key} className="flex min-w-0 items-center gap-x-1">
              {last || !item.href ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cx("text-(--yt-ink)", KEEP.breakWord)}
                >
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href}
                  className={cx(
                    "inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-(--yt-ink-muted) underline underline-offset-3",
                    FOCUS_RING_INSET,
                  )}
                >
                  {item.label}
                </a>
              )}
              {last ? null : <span aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ── Disclosure (§5.20) ──────────────────────────────────────────────────────

export type DisclosureProps = RootProps & {
  /** §5.20: the 44 px summary, underlined like a link («Cambiar»). */
  summary: ReactNode;
  children: ReactNode;
  /** Open at first (an error inside it). */
  open?: boolean;
  /** Groups disclosures so only one is open (`<details name>`). */
  name?: string;
};

/** `details.more` (§5.20): replaces the hand-made `<details>`. */
export function Disclosure({ summary, children, open, name, className, ...root }: DisclosureProps) {
  return (
    <details open={open} name={name} className={cx("group", className)} {...rootAttrs(root)}>
      <summary
        className={cx(
          "flex min-h-11 cursor-pointer list-none items-center gap-2 text-(--yt-link) underline underline-offset-3 [&::-webkit-details-marker]:hidden",
          stepWithWeight("body", "font-semibold"),
          FOCUS_RING,
        )}
      >
        {summary}
        <Icon
          name="abajo"
          className="transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}

// ── Pager (§5.29) ───────────────────────────────────────────────────────────

export type PagerProps = RootProps & {
  /** The pager's accessible name («Páginas de pedidos»). */
  label: string;
  /** §5.29: what is shown, in words («Mostrando 1–7 de 214 pedidos. Página 1 de 31.»); when everything fits, the one sentence («Página 1 de 1. Ya ve sus 4 productos.») and no links. */
  summary: string;
  /** §5.29: «Anterior»; `href` null on page 1 (dashed, aria-disabled). Omit both when everything fits. */
  previous?: { href: string | null; label: string };
  /** §5.29: «Siguiente»; `href` null on the last page. */
  next?: { href: string | null; label: string };
  /** §5.29: tables longer than 5 pages: a labelled «Ir a la página» field with «Ir» (a GET form). */
  jump?: { label: string; buttonLabel: string; name: string; max: number; action: string };
};

const PAGER_BUTTON = carretaButtonClass({ kind: "outline", size: "sm" });

/** Where the person is in a long list, and the way to the next page (§5.29, `.pager-t`). */
export function Pager({ label, summary, previous, next, jump, className, ...root }: PagerProps) {
  const link = (part: { href: string | null; label: string }, icon: IconName, after: boolean) => {
    const body = after ? (
      <>
        {part.label}
        <Icon name={icon} />
      </>
    ) : (
      <>
        <Icon name={icon} />
        {part.label}
      </>
    );
    return part.href ? (
      <a href={part.href} className={PAGER_BUTTON}>
        {body}
      </a>
    ) : (
      <span aria-disabled="true" className={PAGER_BUTTON}>
        {body}
      </span>
    );
  };
  return (
    <nav
      aria-label={label}
      className={cx(
        "mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-(--yt-ink-muted)",
        TYPE.small,
        className,
      )}
      {...rootAttrs(root)}
    >
      <p className="min-w-0">{summary}</p>
      {previous || next || jump ? (
        <div className="flex flex-wrap items-center gap-2">
          {previous ? link(previous, "izquierda", false) : null}
          {next ? link(next, "derecha", true) : null}
          {jump ? (
            <form action={jump.action} method="get" className="flex items-center gap-2">
              <label htmlFor={`${jump.name}-pager`} className={cx(TYPE.label, "text-(--yt-ink)")}>
                {jump.label}
              </label>
              <input
                id={`${jump.name}-pager`}
                type="number"
                inputMode="numeric"
                name={jump.name}
                min={1}
                max={jump.max}
                className={cx(
                  "min-h-11 w-18 rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) px-3 text-(--yt-ink) hover:border-(--yt-ink)",
                  TYPE.body,
                  FOCUS_RING,
                )}
              />
              <button type="submit" className={PAGER_BUTTON}>
                {jump.buttonLabel}
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}

// ── Detail page (§5.15) ─────────────────────────────────────────────────────

export type DetailLayoutProps = RootProps & {
  /** §5.15 main column: the line, facts, packages, money, history. */
  main: ReactNode;
  /** §5.15 side: primary actions, then the danger zone (300 px from 1200). */
  side: ReactNode;
};

/** A's structure (§5.15, `.detail`): content, then the side stack (beside it from 1200 px). */
export function DetailLayout({ main, side, className, ...root }: DetailLayoutProps) {
  return (
    <div
      className={cx(
        "grid grid-cols-1 gap-6 min-[1200px]:grid-cols-[minmax(0,1fr)_300px] min-[1200px]:items-start min-[1200px]:gap-12",
        className,
      )}
      {...rootAttrs(root)}
    >
      <div className="flex min-w-0 flex-col gap-6">{main}</div>
      <aside className="@container flex min-w-0 flex-col gap-3">{side}</aside>
    </div>
  );
}

export type DangerZoneProps = RootProps & {
  /** The section's heading («Cancelar el pedido»). */
  title: string;
  /** §5.15: the consequence in one sentence. */
  sentence: string;
  /** §5.15: one danger button naming its target, which opens the confirmation dialog (§5.19). */
  children: ReactNode;
};

/** The destructive action, last and apart, under a 2 px ink rule (§5.15, `.danger-zone`). */
export function DangerZone({ title, sentence, children, className, ...root }: DangerZoneProps) {
  return (
    <section
      className={cx("flex flex-col gap-2 border-t-2 border-(--yt-ink) pt-4", className)}
      {...rootAttrs(root)}
    >
      <h2 className={cx(TYPE.h3, "text-(--yt-ink)", KEEP.breakWord)}>{title}</h2>
      <p className={cx(TYPE.small, "text-(--yt-ink)")}>{sentence}</p>
      <div>{children}</div>
    </section>
  );
}

export type HistoryListProps = RootProps & {
  /** The section's heading («Historial»). */
  title: string;
  /** §5.15: each event as a sentence and its moment (core `formatDay(…, { time: true })`). */
  items: readonly { key: string; sentence: ReactNode; when: string }[];
};

/** History as sentences (§5.15, `.hist`): the moment, then «Laura Q. cambió … de «X» a «Y».» */
export function HistoryList({ title, items, className, ...root }: HistoryListProps) {
  return (
    <section className={cx("flex flex-col gap-3", className)} {...rootAttrs(root)}>
      <h2 className={cx(TYPE.section, "text-(--yt-ink)", KEEP.breakWord)}>{title}</h2>
      <ol className="m-0 list-none p-0">
        {items.map((item) => (
          <li
            key={item.key}
            className={cx(
              "grid grid-cols-1 gap-x-4 gap-y-1 border-b border-(--yt-rule) py-3 min-[600px]:grid-cols-[minmax(0,11em)_minmax(0,1fr)]",
              stepWithWeight("label", "font-normal"),
            )}
          >
            <span className="text-(--yt-ink-muted)">{item.when}</span>
            <span className={cx("min-w-0 text-(--yt-ink)", KEEP.breakWord)}>{item.sentence}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Decision queue item (§5.16, T8) ─────────────────────────────────────────

export type QueueItemProps = RootProps & {
  /** §5.16: the 96 px thumbnail (the shopper's photo, the receipt, the chat icon). */
  thumbnail: ReactNode;
  /** §5.16: the kind and the waiting time («Devolución · espera desde ayer»). */
  kind: string;
  /** §5.16: the reason, in bold. */
  reason: string;
  /** §5.16: one sentence of context, with the amount. */
  context: ReactNode;
  /** §5.16: approve (primary) and refuse (outline) with a labelled reason field: a form from the page. */
  actions: ReactNode;
};

/** One request to decide (§5.16, `.qitem`). */
export function QueueItem({
  thumbnail,
  kind,
  reason,
  context,
  actions,
  className,
  ...root
}: QueueItemProps) {
  return (
    <article
      className={cx(
        "grid grid-cols-1 gap-2 border-b border-(--yt-rule) py-4 min-[900px]:grid-cols-[120px_minmax(0,1fr)_300px] min-[900px]:items-start min-[900px]:gap-6",
        className,
      )}
      {...rootAttrs(root)}
    >
      <div className="size-24 overflow-hidden bg-(--yt-photo)">{thumbnail}</div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{kind}</p>
        <h3 className={cx(TYPE.h3, "text-(--yt-ink)", KEEP.breakWord)}>{reason}</h3>
        <div className={cx(TYPE.body, "text-(--yt-ink)", KEEP.breakWord)}>{context}</div>
      </div>
      <div className="flex min-w-0 flex-col gap-2">{actions}</div>
    </article>
  );
}

// ── Task row and key value (§5.17, T6) ──────────────────────────────────────

export type TaskRowProps = RootProps & {
  /** §5.17: what the task is («Pedidos por preparar»). */
  name: string;
  /** §5.17: the count, in the `count` step (Epilogue 800, 34/34). */
  count: number;
  /** §5.17: the deadline («antes de las 2 p. m.»). */
  deadline?: string;
  /** §5.17: the 44 px link to the work; not drawn when the count is 0. */
  link: { href: string; label: string };
  /** §5.17: the `warn` stamp's word on the single most urgent task («Urgente»). */
  urgent?: string;
  /** §5.17: the one muted line a zero count collapses to («No hay pedidos por preparar.»). */
  zeroText: string;
};

/** A dashboard task (§5.17, `.task`). Zero counts collapse to one muted line with no link. */
export function TaskRow({
  name,
  count,
  deadline,
  link,
  urgent,
  zeroText,
  className,
  ...root
}: TaskRowProps) {
  if (count === 0) {
    return (
      <p
        className={cx(
          stepWithWeight("label", "font-normal"),
          "border-b border-(--yt-rule) py-1 text-(--yt-ink-muted)",
          className,
        )}
        data-count={0}
        {...rootAttrs(root)}
      >
        {zeroText}
      </p>
    );
  }
  return (
    <div
      className={cx(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-(--yt-rule) py-4",
        className,
      )}
      data-count={count}
      {...rootAttrs(root)}
    >
      <div className="flex min-w-0 flex-col items-start gap-2">
        {urgent ? <Tag tone="warn">{urgent}</Tag> : null}
        <p
          className={cx(stepWithWeight("body", "font-semibold"), "text-(--yt-ink)", KEEP.breakWord)}
        >
          {name}
        </p>
        {deadline ? (
          <p className={cx(TYPE.small, "-mt-2 text-(--yt-ink-muted)")}>{deadline}</p>
        ) : null}
        <a
          href={link.href}
          className={cx("-my-2 inline-flex min-h-11 items-center", LINK, FOCUS_RING)}
        >
          {link.label}
        </a>
      </div>
      <span className={cx(TYPE.count, "text-(--yt-ink)", KEEP.nowrap)}>{count}</span>
    </div>
  );
}

export type KeyValueProps = RootProps & {
  /** §5.17: the figure's words («Ventas de noviembre»). */
  term: ReactNode;
  /** §5.17: the figure («₡1 240 500»; money through `Price`). */
  value: ReactNode;
  /** One muted line under the words. */
  hint?: ReactNode;
};

/** One figure as a row (§5.17 `.kv`); `Stat` maps onto it. */
export function KeyValue({ term, value, hint, className, ...root }: KeyValueProps) {
  return (
    <div
      className={cx(
        "flex flex-wrap items-baseline justify-between gap-3 border-b border-(--yt-rule) py-3",
        className,
      )}
      {...rootAttrs(root)}
    >
      <span className={cx("flex min-w-0 flex-col text-(--yt-ink)", TYPE.body, KEEP.breakWord)}>
        {term}
        {hint ? <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{hint}</span> : null}
      </span>
      <span className={cx(TYPE.price, "text-(--yt-ink)", KEEP.nowrap)}>{value}</span>
    </div>
  );
}

// ── Empty, error, offline (§11) ─────────────────────────────────────────────

export type StateBlockProps = RootProps & {
  /**
   * §11: `delivery` empty state about a delivery (the unpainted wheel, 48);
   * `empty` anything else (the check icon); `error` not found, no access,
   * suspension (the `!` disc, never the wheel); `offline` (cut signal);
   * `none` no picture.
   */
  picture: "delivery" | "empty" | "error" | "offline" | "none";
  /** §11: what is true, or what happened («Todavía no tiene pedidos.»). */
  title: string;
  /** §11: what will appear, whose fault it is not, what to do. */
  children?: ReactNode;
  /** §11: one outline button, or a primary to retry and an outline to go back. */
  actions?: ReactNode;
  /** The heading's level: 1 on a notice page (T14), 2 inside a page. */
  headingLevel?: 1 | 2;
};

const STATE_ICON: Record<"empty" | "offline", IconName> = {
  empty: "check",
  offline: "sin-red",
};

/** An empty, error or offline state (§11, `.empty`). No mascots, no illustrations of people. */
export function StateBlock({
  picture,
  title,
  children,
  actions,
  headingLevel = 2,
  className,
  ...root
}: StateBlockProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <div
      className={cx(
        "grid items-start gap-x-4 gap-y-1 py-6 text-(--yt-ink)",
        picture === "none" ? "grid-cols-1" : "grid-cols-[56px_minmax(0,1fr)]",
        className,
      )}
      data-picture={picture}
      {...rootAttrs(root)}
    >
      {picture === "none" ? null : (
        <div className="row-span-3 grid size-14 place-items-center" aria-hidden="true">
          {picture === "delivery" ? (
            <Wheel size={48} painted={false} label={null} />
          ) : picture === "error" ? (
            // `.mark-err`: the ! disc, drawn (no character), 56 px with a 5 px ring
            <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">
              <circle cx="28" cy="28" r="25.5" fill="none" stroke="currentColor" strokeWidth="5" />
              <rect x="25" y="14" width="6" height="19" rx="3" fill="currentColor" />
              <circle cx="28" cy="40.5" r="3.5" fill="currentColor" />
            </svg>
          ) : (
            <Icon name={STATE_ICON[picture]} size={24} className="size-10" />
          )}
        </div>
      )}
      <Heading className={cx(TYPE.section, "min-w-0", KEEP.breakWord)}>{title}</Heading>
      {children ? (
        <div className={cx(TYPE.small, "min-w-0 max-w-prose text-(--yt-ink-muted)")}>
          {children}
        </div>
      ) : null}
      {actions ? <div className="mt-3 flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

// ── Skip link (§19.6) ───────────────────────────────────────────────────────

export type SkipLinkProps = RootProps & {
  /** The main content's id, with `#` («#contenido»). */
  href: string;
  /** §19.6: «Saltar al contenido», from the app's messages. */
  label: string;
};

/** The first focus stop of every page: hidden until focused. */
export function SkipLink({ href, label, className, ...root }: SkipLinkProps) {
  return (
    <a
      href={href}
      className={cx(
        "sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-(--yt-radius-control) focus:bg-(--yt-page) focus:px-4 focus:text-(--yt-ink)",
        FOCUS_RING,
        className,
      )}
      {...rootAttrs(root)}
    >
      {label}
    </a>
  );
}

// ── Lockup (§5.22, §15) ─────────────────────────────────────────────────────

export type LockupProps = RootProps & {
  /** §5.22: the wordmark («yuntera»), Epilogue 800, −0.03 em. */
  wordmark: string;
  /** §5.22, §19.7: the app's descriptor («vende», «central», «ruta», «bodega»); null for the shop. */
  descriptor: string | null;
  /** The link's address (the app's home). */
  href: string;
  /** The link's accessible name («yuntera vende, inicio»). */
  label: string;
  /** §2.3: on a coloured bar (vende, ruta, central) the mark and the letters are cal and the ring takes the bar's text colour. */
  onBand?: boolean;
};

/**
 * Mark + wordmark + descriptor in a 44 px link (§5.22). On shop pages,
 * back-office bars, phone home and sign-in only (A6).
 */
export function Lockup({
  wordmark,
  descriptor,
  href,
  label,
  onBand = false,
  className,
  ...root
}: LockupProps) {
  const g = markGeometry;
  return (
    <a
      href={href}
      aria-label={label}
      className={cx(
        "inline-flex min-h-11 items-center gap-2 px-2",
        onBand ? cx("text-(--yt-on-app)", BAND_RING.app) : "text-(--yt-ink)",
        FOCUS_RING_INSET,
        className,
      )}
      {...rootAttrs(root)}
    >
      <svg
        viewBox={g.viewBox}
        width={28}
        height={28}
        aria-hidden="true"
        focusable="false"
        className={onBand ? "text-(--yt-on-app)" : "text-(--yt-brand)"}
      >
        <path
          d={g.path}
          fill="none"
          stroke="currentColor"
          strokeWidth={g.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {g.nodes.map((node) => (
          <circle
            key={`${node.cx}-${node.cy}`}
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill="currentColor"
          />
        ))}
      </svg>
      <span
        aria-hidden="true"
        className="font-(family-name:--yt-font-title) text-[24px]/[28px] font-extrabold tracking-[-0.03em]"
      >
        {wordmark}
        {/* A real space, not a margin, so the visible words «yuntera ruta» are
            the start of the link's name (WCAG 2.5.3, axe label-content-name-mismatch). */}
        {descriptor ? (
          <>
            {" "}
            <span className="font-semibold opacity-62">{descriptor}</span>
          </>
        ) : null}
      </span>
    </a>
  );
}

// ── Upload slot (§5.31) ─────────────────────────────────────────────────────

export type UploadSlotProps = RootProps & {
  /** §5.31: `uploading` («Subiendo foto 2» with an 8 px bar and the per cent), `failed` (rojo, !), `done`. */
  state: "uploading" | "failed" | "done";
  /** §5.31: the slot's words («Subiendo foto 2», «No se pudo subir la foto 3.», «Foto 2 de 5»). */
  title: string;
  /** §5.31: 0–100 while uploading. */
  percent?: number;
  /** §5.31: the per cent as words («40 %», core `formatQuantity(40, "%")`). */
  percentText?: string;
  /** §5.31: «Intentar otra vez», a button from the page's client island. */
  retry?: ReactNode;
  /** The thumbnail (96 px). */
  thumbnail?: ReactNode;
};

/** One photo slot's state in words (§5.31); the client island that uploads is next-kit `PhotoUpload`. */
export function UploadSlot({
  state,
  title,
  percent,
  percentText,
  retry,
  thumbnail,
  className,
  ...root
}: UploadSlotProps) {
  return (
    <div
      className={cx("flex items-start gap-3", className)}
      data-state={state}
      {...rootAttrs(root)}
    >
      {thumbnail ? <div className="size-24 shrink-0 bg-(--yt-photo)">{thumbnail}</div> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p
          className={cx(
            TYPE.label,
            state === "failed" ? "flex items-start gap-2 text-(--yt-danger)" : "text-(--yt-ink)",
          )}
          role={state === "failed" ? "alert" : undefined}
        >
          {state === "failed" ? <Icon name="alerta" /> : null}
          {title}
        </p>
        {state === "uploading" ? (
          <div className="flex items-center gap-2">
            <div
              role="progressbar"
              aria-label={title}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={percentText}
              className="h-2 flex-1 border border-(--yt-edge) bg-(--yt-page)"
            >
              <div className="h-full bg-(--yt-ink)" style={{ width: `${percent ?? 0}%` }} />
            </div>
            {percentText ? (
              <span className={cx(TYPE.small, "tabular-nums", KEEP.nowrap)}>{percentText}</span>
            ) : null}
          </div>
        ) : null}
        {state === "failed" ? retry : null}
      </div>
    </div>
  );
}

// ── Refused scan (§5.24, T17) ───────────────────────────────────────────────

export type RefusedScanProps = RootProps & {
  /** §5.24: what was read and why it is refused («Este paquete no es de esta ruta.»), at `field-lg`. */
  title: string;
  /** §5.24: what to check or do next. */
  sentence: ReactNode;
  /** §5.24: the acknowledgement («Entendido, vuelvo a leer»): cal button with danger text, a submit from the page. */
  action: ReactNode;
};

/** The refused scan: fills the screen in rojo and must be acknowledged (§5.24, T17). */
export function RefusedScan({ title, sentence, action, className, ...root }: RefusedScanProps) {
  return (
    <div
      role="alert"
      className={cx(
        "flex min-h-[60vh] flex-col justify-center gap-4 bg-(--yt-danger) px-6 py-8 text-(--yt-on-danger)",
        BAND_RING.danger,
        // `.refused .btn`: the acknowledgement is cal with the danger colour as its words
        "[&_[data-kind]]:border-(--yt-on-danger) [&_[data-kind]]:bg-(--yt-on-danger) [&_[data-kind]]:text-(--yt-danger)",
        className,
      )}
      {...rootAttrs(root)}
    >
      <Icon name="alerta" size={24} className="size-14" />
      <p className={TYPE.fieldLg}>{title}</p>
      <div className={TYPE.body}>{sentence}</div>
      <div>{action}</div>
    </div>
  );
}
