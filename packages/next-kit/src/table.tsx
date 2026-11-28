/**
 * The table of SISTEMA.md §5.13 and §9, as a Server Component.
 *
 * Its layout is chosen by the width of its frame in em (container queries),
 * so a narrow screen and 200 % text get the same answer:
 *
 * - `cards` (T7a, the default): under 40em of frame every row becomes a
 *   block; the first cell is its title, the other cells show their column
 *   name, money sits top right, actions last. The head is not drawn there
 *   (`display:none`), so a card-list table that sorts draws a visible
 *   «Ordenar por» field above its cards there (`SortChoice`, built from
 *   `sortChoices`).
 * - `compare` (T7b): under 36em of frame the first two columns (the box and
 *   the person) stay frozen with a 2 px ink edge, together at most 60 % of
 *   the frame, and the rest slides inside the frame only; a column marked
 *   `under` rides under the frozen name, so the total is visible however far
 *   the table is slid. The frame's scroll padding follows the frozen
 *   columns' real width (`SlideFrame`), so a focused cell is never left
 *   under them, at any text size.
 *
 * Sorting is a link per header (`?orden=`), read on the server: no client
 * state. Selection is ordinary checkboxes inside the page's bulk form; the
 * one client island is `BulkBar`, which counts them (§5.14).
 *
 * The old signature `DataTable({caption, head, children})` (17 callers) is
 * the adapter of §2.5.6: it renders the card layout with the head as the
 * cells' labels, without sorting, until its callers move (step 3).
 */

import { cx, KEEP, type RootProps, rootAttrs, TYPE } from "@yuntera/ui";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { SelectAll } from "./client/select-all";
import { SlideFrame } from "./client/slide-frame";
import { SortChoice, type SortChoiceItem } from "./client/sort-choice";

export interface DataTableColumn<Row> {
  /** A stable key, also the `?orden=` value when the column sorts. */
  key: string;
  /** The column's name: the head cell, and the cell's label in the card layout. */
  label: string;
  render: (row: Row) => ReactNode;
  /** The header becomes a link that sorts by this column (needs the table's `sort`). */
  sort?: "asc" | "desc" | true;
  /**
   * T7b: the key column (the person or the order), held on a narrow frame
   * beside the row's box. Only the first column marked is held.
   */
  frozen?: boolean;
  /** Money and counts: `end`, tabular, never wrapping. */
  align?: "start" | "end";
  /**
   * T7b: the key of the frozen column this one rides under on a narrow frame
   * (the status stamp and the total ride under the name).
   */
  under?: string;
  /** A status column: at least as wide as the longest stamp (§3 rule 7). */
  status?: boolean;
  /** The actions of the row: last, across the card. */
  actions?: boolean;
}

export interface DataTableSort {
  /** The column sorted by now. */
  key: string;
  dir: "asc" | "desc";
  /** The address that sorts by a column (the server reads `?orden=`). */
  href: (key: string) => string;
  /**
   * The order in words, read after the header's name («orden ascendente»),
   * and the card layout's «Ordenar por» field (`sortBy`) with its button
   * (`apply`, «Ordenar»).
   */
  words: { ascending: string; descending: string; sortBy: string; apply: string };
}

/**
 * The sortable columns as the card layout's «Ordenar por» field offers them
 * (§5.13, §9.1): each column's name, the current one with its order in
 * words, and the address that sorts by it.
 */
export function sortChoices<Row>(
  columns: readonly DataTableColumn<Row>[],
  sort: DataTableSort,
): SortChoiceItem[] {
  return columns
    .filter((column) => column.sort)
    .map((column) => ({
      key: column.key,
      label:
        column.key === sort.key
          ? `${column.label}, ${sort.dir === "asc" ? sort.words.ascending : sort.words.descending}`
          : column.label,
      href: sort.href(column.key),
    }));
}

export interface DataTableSelection<Row> {
  /** The checkboxes' `name`, read by the bulk form's Server Action. */
  name: string;
  /** The value posted for a row (its id). */
  value: (row: Row) => string;
  /** The box's accessible name («Elegir el pedido YT-100018»). */
  label: (row: Row) => string;
  /** The id of the bulk `<form>` when the table is not inside it. */
  form?: string;
  /** The values ticked when the page is drawn. */
  checked?: readonly string[];
  /**
   * The head's box that ticks every row («Elegir todos»), drawn when given.
   * It needs the page's script; without it the rows' own boxes still work.
   */
  allLabel?: string;
}

export type CarretaDataTableProps<Row> = RootProps & {
  /** Always present: read by screen readers, shown when `captionVisible`. */
  caption: string;
  captionVisible?: boolean;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** T7a (default) or T7b. */
  layout?: "cards" | "compare";
  sort?: DataTableSort;
  selectable?: DataTableSelection<Row>;
  /** The bulk bar (§5.14), drawn above the table; it shows itself when a row is chosen. */
  bulk?: ReactNode;
  /** What shows instead of the table when there are no rows. */
  empty: ReactNode;
  /** T7b: the one-line hint above the table («Toque un nombre…; deslice la tabla…»). */
  slideHint?: string;
};

export interface LegacyDataTableProps {
  /** Read by screen readers; not shown. */
  caption: string;
  head: string[];
  children: ReactNode;
  columns?: undefined;
}

export type DataTableProps<Row> = CarretaDataTableProps<Row> | LegacyDataTableProps;

// ── Classes ─────────────────────────────────────────────────────────────────
// Literal strings, so Tailwind finds them (next-kit base.css `@source "../src"`).
// Every colour is a Carreta custom property (§2.1), right before and after an
// app moves. `cards:` is the 40em container of T7a, `cmp:` the 36em one of T7b.

const FRAME_CARDS = "@container/cards relative min-w-0";
const FRAME_COMPARE = "@container/cmp relative min-w-0";

const TABLE = cx(
  "w-full border-collapse border-[1.5px] border-(--yt-edge) bg-(--yt-page) text-left text-(--yt-ink)",
  TYPE.table,
);
const TABLE_CARDS = "@max-[40em]/cards:block @max-[40em]/cards:border-0";
const THEAD_CARDS = "@max-[40em]/cards:hidden";
const TBODY_CARDS = "@max-[40em]/cards:block";

/** `table.t th`: 0 12 px, the row's 56 px gives the height. */
const TH = cx(
  "sticky top-0 z-[2] border-b-2 border-(--yt-ink) bg-(--yt-band) px-3 py-0 align-middle font-semibold",
  KEEP.words,
);
const TR = "h-14 border-b border-(--yt-rule) last:border-b-0";
/** `tr.sel`: a chosen row (its box ticked, now or from the page) is banded with a 4 px ink edge. */
const TR_CHOSEN = cx(
  "[&:has(>td>label>input:checked)]:bg-(--yt-band) [&:has(>td>label>input:checked)>td]:bg-(--yt-band)",
  "[&:has(>td>label>input:checked)>td:first-child]:shadow-[inset_4px_0_0_var(--yt-ink)]",
);
/** A visible caption spans the card list (a block table would squeeze it to one word a line). */
const CAPTION_CARDS = "@max-[40em]/cards:block @max-[40em]/cards:w-full";
const TR_CARDS = cx(
  "@max-[40em]/cards:grid @max-[40em]/cards:h-auto @max-[40em]/cards:grid-cols-[minmax(0,1fr)_auto]",
  "@max-[40em]/cards:gap-x-3 @max-[40em]/cards:gap-y-1 @max-[40em]/cards:border-t @max-[40em]/cards:border-b-0 @max-[40em]/cards:border-(--yt-rule) @max-[40em]/cards:py-3",
);
const TD = "px-3 py-2 align-middle [overflow-wrap:break-word]";
const TD_CARDS =
  "@max-[40em]/cards:col-start-1 @max-[40em]/cards:block @max-[40em]/cards:min-w-0 @max-[40em]/cards:p-0";
/** The column's name before the value in a card (not on the title cell). */
const TD_LABEL = cx(
  "@max-[40em]/cards:before:mr-1 @max-[40em]/cards:before:text-(--yt-ink-muted) @max-[40em]/cards:before:content-[attr(data-label)]",
  // The column's name in the `small` step (`table.t.cards td::before`, 14/20).
  "@max-[40em]/cards:before:font-normal @max-[40em]/cards:before:text-[14px]/[20px]",
  // A labelled cell takes the card's whole width; only the title shares its row with the money.
  "@max-[40em]/cards:col-span-full",
);
const TD_MONEY = cx(
  "text-right whitespace-nowrap tabular-nums",
  "@max-[40em]/cards:col-start-2 @max-[40em]/cards:row-start-1 @max-[40em]/cards:self-start",
  "@max-[40em]/cards:font-(family-name:--yt-font-title) @max-[40em]/cards:text-[20px]/[23px] @max-[40em]/cards:font-bold",
);
const TD_STATUS = "min-w-[8.5em] @max-[40em]/cards:min-w-0";
const TD_ACTIONS = "@max-[40em]/cards:col-span-full";

// T7b (compare): frozen key columns under 36em of frame. The frozen part is
// the row's box (52 px, when the rows can be chosen) and the name column:
// 9em, 6.5em under 22em, and never more than 60 % of the frame with the box
// (§9.2), so the sliding part always keeps 40 % of the frame for a cell. The
// frame's scroll padding is that width plus 8 px (§2.3); `SlideFrame` then
// sets it from the frozen cells' real width (a long word can widen them),
// never above what leaves room for a cell.
const WRAP_COMPARE = cx(
  "@max-[36em]/cmp:overflow-x-auto @max-[36em]/cmp:[scroll-padding-right:24px]",
  // Controls in a frame that clips draw their ring inside (§2.3).
  "[&_a:focus-visible]:-outline-offset-4 [&_button:focus-visible]:-outline-offset-4 [&_input:focus-visible]:-outline-offset-4",
);
const PAD_WITH_BOX = cx(
  "@max-[36em]/cmp:[scroll-padding-left:calc(52px+min(9em,calc(60cqi-52px))+8px)]",
  "@max-[22em]/cmp:[scroll-padding-left:calc(52px+min(6.5em,calc(60cqi-52px))+8px)]",
);
const PAD_NAME_ONLY = cx(
  "@max-[36em]/cmp:[scroll-padding-left:calc(min(9em,60cqi)+8px)]",
  "@max-[22em]/cmp:[scroll-padding-left:calc(min(6.5em,60cqi)+8px)]",
);
/** The row's box: 52 px at the left edge. */
const FROZEN_BOX =
  "@max-[36em]/cmp:sticky @max-[36em]/cmp:left-0 @max-[36em]/cmp:z-[2] @max-[36em]/cmp:w-[52px] @max-[36em]/cmp:min-w-[52px] @max-[36em]/cmp:bg-(--yt-page)";
const FROZEN_NAME = cx(
  "@max-[36em]/cmp:sticky @max-[36em]/cmp:z-[2] @max-[36em]/cmp:bg-(--yt-page) @max-[36em]/cmp:shadow-[inset_-2px_0_0_var(--yt-ink)]",
);
/** The name column after the box. */
const FROZEN_NAME_AFTER_BOX = cx(
  FROZEN_NAME,
  "@max-[36em]/cmp:left-[52px]",
  "@max-[36em]/cmp:w-[min(9em,calc(60cqi-52px))] @max-[36em]/cmp:min-w-[min(9em,calc(60cqi-52px))] @max-[36em]/cmp:max-w-[min(9em,calc(60cqi-52px))]",
  "@max-[22em]/cmp:w-[min(6.5em,calc(60cqi-52px))] @max-[22em]/cmp:min-w-[min(6.5em,calc(60cqi-52px))] @max-[22em]/cmp:max-w-[min(6.5em,calc(60cqi-52px))]",
);
/** The name column at the left edge (rows that cannot be chosen). */
const FROZEN_NAME_FIRST = cx(
  FROZEN_NAME,
  "@max-[36em]/cmp:left-0",
  "@max-[36em]/cmp:w-[min(9em,60cqi)] @max-[36em]/cmp:min-w-[min(9em,60cqi)] @max-[36em]/cmp:max-w-[min(9em,60cqi)]",
  "@max-[22em]/cmp:w-[min(6.5em,60cqi)] @max-[22em]/cmp:min-w-[min(6.5em,60cqi)] @max-[22em]/cmp:max-w-[min(6.5em,60cqi)]",
);
const FROZEN_HEAD = "@max-[36em]/cmp:z-[3] @max-[36em]/cmp:bg-(--yt-band)";
const NARROW_HIDE = "@max-[36em]/cmp:hidden";
const NARROW_ONLY = "hidden @max-[36em]/cmp:mt-1 @max-[36em]/cmp:block";
const CUT_SHADE =
  "pointer-events-none absolute top-0.5 right-0.5 bottom-0.5 hidden w-6 bg-linear-to-r from-transparent to-[rgba(30,26,22,.28)] @max-[36em]/cmp:block";

/** §2.3: sortable head links draw their ring 4 px inside, clear of the order glyph. */
const SORT_LINK =
  "inline-flex min-h-11 min-w-11 items-center gap-1 px-1 text-(--yt-ink) underline underline-offset-3 focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-4 focus-visible:outline-(--yt-ring)";

/**
 * The legacy frame slides sideways only from 40em of frame (the card layout
 * never needs it), and controls inside it draw their ring inside (§2.3), so
 * the frame never clips a side of it.
 */
const LEGACY_SLIDE = cx(
  "@min-[40em]/cards:overflow-x-auto",
  "[&_a:focus-visible]:-outline-offset-4 [&_button:focus-visible]:-outline-offset-4 [&_input:focus-visible]:-outline-offset-4 [&_select:focus-visible]:-outline-offset-4",
);

/** The whole 44 px cell is the box's target (its label), not the 24 px box alone. */
const CHECK_CELL = "flex min-h-11 min-w-11 cursor-pointer items-center justify-center";
const CHECKBOX =
  "size-6 cursor-pointer accent-(--yt-primary) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--yt-ring)";

// ── The table of §5.13 ──────────────────────────────────────────────────────

function SortHead<Row>({ column, sort }: { column: DataTableColumn<Row>; sort?: DataTableSort }) {
  if (!column.sort || !sort) return <>{column.label}</>;
  const current = sort.key === column.key;
  return (
    <a href={sort.href(column.key)} className={SORT_LINK}>
      {column.label}
      {current ? (
        <span className="sr-only">
          {", "}
          {sort.dir === "asc" ? sort.words.ascending : sort.words.descending}
        </span>
      ) : null}
      <span aria-hidden="true" className={cx(TYPE.fine, "no-underline")}>
        {current ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
      </span>
    </a>
  );
}

function CarretaDataTable<Row>({
  caption,
  captionVisible = false,
  columns,
  rows,
  rowKey,
  layout = "cards",
  sort,
  selectable,
  bulk,
  empty,
  slideHint,
  className,
  ...root
}: CarretaDataTableProps<Row>) {
  if (rows.length === 0) {
    return (
      <div className={className} {...rootAttrs(root)}>
        {empty}
      </div>
    );
  }
  const cards = layout === "cards";
  const frozen = columns.filter((c) => c.frozen).map((c) => c.key);
  const riders = (key: string) => columns.filter((c) => c.under === key);
  const lead = columns.find((c) => !c.actions)?.key;
  const choices = sort ? sortChoices(columns, sort) : [];
  // On a narrow frame only the first frozen column (the name) is held, beside the box.
  const name = frozen[0];
  /** A column that rides under the held name on a narrow frame (its own column hides there). */
  const rides = (column: DataTableColumn<Row>) =>
    !cards && name !== undefined && column.under === name;
  const position = (key: string) => {
    if (cards || key !== name) return "";
    return selectable ? FROZEN_NAME_AFTER_BOX : FROZEN_NAME_FIRST;
  };
  return (
    <div
      className={cx("flex flex-col gap-2", cards ? FRAME_CARDS : FRAME_COMPARE, className)}
      data-layout={layout}
      {...rootAttrs(root)}
    >
      {bulk}
      {!cards && slideHint ? (
        <p className={cx(TYPE.small, "hidden text-(--yt-ink-muted) @max-[36em]/cmp:block")}>
          {slideHint}
        </p>
      ) : null}
      {cards && sort && choices.length > 0 ? (
        // The card layout draws no head: its sortable columns are a field (§9.1).
        <div className="hidden @max-[40em]/cards:block">
          <SortChoice
            label={sort.words.sortBy}
            apply={sort.words.apply}
            choices={choices}
            current={sort.key}
          />
        </div>
      ) : null}
      {cards && selectable?.allLabel ? (
        // The card layout draws no head: its «Elegir todos» stands above the cards.
        <div className={cx(TYPE.label, "hidden @max-[40em]/cards:flex")}>
          <SelectAll
            name={selectable.name}
            form={selectable.form}
            label={selectable.allLabel}
            visibleLabel={selectable.allLabel}
            cellClass={cx(CHECK_CELL, "justify-start gap-3 pr-2")}
            boxClass={CHECKBOX}
          />
        </div>
      ) : null}
      <SlideFrame
        className={cx(
          "relative",
          cards ? null : WRAP_COMPARE,
          cards ? null : selectable ? PAD_WITH_BOX : PAD_NAME_ONLY,
        )}
      >
        <table className={cx(TABLE, cards && TABLE_CARDS)}>
          <caption
            className={
              captionVisible
                ? cx(TYPE.h3, "pb-2 text-left text-(--yt-ink)", cards && CAPTION_CARDS)
                : "sr-only"
            }
          >
            {caption}
          </caption>
          <thead className={cards ? THEAD_CARDS : undefined}>
            <tr>
              {selectable ? (
                <th
                  scope="col"
                  className={cx(TH, !cards && FROZEN_BOX, !cards && FROZEN_HEAD)}
                  data-frozen={cards ? undefined : ""}
                >
                  {selectable.allLabel ? (
                    <SelectAll
                      name={selectable.name}
                      form={selectable.form}
                      label={selectable.allLabel}
                      cellClass={CHECK_CELL}
                      boxClass={CHECKBOX}
                    />
                  ) : (
                    <span className="sr-only">{caption}</span>
                  )}
                </th>
              ) : null}
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    sort && column.sort && sort.key === column.key
                      ? sort.dir === "asc"
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                  className={cx(
                    TH,
                    column.align === "end" && "text-right",
                    column.status && TD_STATUS,
                    position(column.key),
                    !cards && column.key === name && FROZEN_HEAD,
                    rides(column) && NARROW_HIDE,
                  )}
                  data-frozen={!cards && column.key === name ? "" : undefined}
                >
                  <SortHead column={column} sort={sort} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={cards ? TBODY_CARDS : undefined}>
            {rows.map((row) => {
              const key = rowKey(row);
              const ticked = selectable?.checked?.includes(selectable.value(row)) ?? false;
              return (
                <tr key={key} className={cx(TR, cards && TR_CARDS, selectable && TR_CHOSEN)}>
                  {selectable ? (
                    <td
                      className={cx(TD, cards && TD_CARDS, !cards && FROZEN_BOX)}
                      data-frozen={cards ? undefined : ""}
                    >
                      <label className={CHECK_CELL}>
                        <input
                          type="checkbox"
                          name={selectable.name}
                          value={selectable.value(row)}
                          form={selectable.form}
                          defaultChecked={ticked}
                          className={CHECKBOX}
                        />
                        <span className="sr-only">{selectable.label(row)}</span>
                      </label>
                    </td>
                  ) : null}
                  {columns.map((column) => {
                    const isLead = column.key === lead;
                    return (
                      <td
                        key={column.key}
                        data-label={isLead || column.actions ? undefined : column.label}
                        className={cx(
                          TD,
                          cards && TD_CARDS,
                          cards && !isLead && !column.actions && column.align !== "end" && TD_LABEL,
                          column.align === "end" && TD_MONEY,
                          column.status && TD_STATUS,
                          column.actions && TD_ACTIONS,
                          position(column.key),
                          rides(column) && NARROW_HIDE,
                        )}
                        data-frozen={!cards && column.key === name ? "" : undefined}
                      >
                        {column.render(row)}
                        {!cards && column.key === name
                          ? riders(column.key).map((rider) => (
                              <span
                                key={rider.key}
                                // A total under the name never breaks (§3 rule 8): it widens the column instead.
                                className={cx(
                                  NARROW_ONLY,
                                  rider.align === "end" && "whitespace-nowrap tabular-nums",
                                )}
                              >
                                {rider.render(row)}
                              </span>
                            ))
                          : null}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {cards ? null : <span aria-hidden="true" className={CUT_SHADE} />}
      </SlideFrame>
    </div>
  );
}

// ── The adapter of §2.5.6: DataTable({caption, head, children}) ────────────

type CellProps = { className?: string; "data-label"?: string; children?: ReactNode };
type RowProps = { className?: string; children?: ReactNode };

/**
 * Gives every `<td>` of the caller's rows the card layout's classes and its
 * column's name as `data-label`, and every `<tr>` the card row's classes.
 *
 * Rows and cells must be written as literal `<tr>` and `<td>` elements
 * (fragments are opened). A row or cell drawn by a component of the caller
 * is left as it is: it keeps working, but it gets no label and does not turn
 * into a card under 40em, so in development the adapter says so in the
 * console. All 17 callers in apps/ write their rows inline.
 */
/**
 * The children with every fragment opened (`<>{rows}</>` and keyed
 * `<Fragment>`s), as one keyed list: a row or cell inside a fragment gets the
 * card layout like any other.
 */
function flatten(children: ReactNode, prefix = ""): ReactNode[] {
  const out: ReactNode[] = [];
  Children.forEach(children, (child, index) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      out.push(...flatten(child.props.children, `${prefix}${child.key ?? index}.`));
    } else if (isValidElement(child)) {
      out.push(cloneElement(child, { key: `${prefix}${child.key ?? index}` }));
    } else if (child !== null && child !== undefined && typeof child !== "boolean") {
      out.push(child);
    }
  });
  return out;
}

/** In development: a row or cell the adapter cannot reach (a caller's component). */
function warnUnreached(element: ReactNode, what: "<tr>" | "<td>") {
  if (process.env.NODE_ENV === "production" || !isValidElement(element)) return;
  if (typeof element.type === "string") return;
  console.warn(
    `DataTable({caption, head, children}): a ${what} drawn by a component gets no card layout; write ${what} inline (next-kit table.tsx).`,
  );
}

function legacyRows(children: ReactNode, head: readonly string[]): ReactNode {
  return flatten(children).map((row) => {
    if (!isValidElement<RowProps>(row) || row.type !== "tr") {
      warnUnreached(row, "<tr>");
      return row;
    }
    let index = 0;
    const cells = flatten(row.props.children).map((cell) => {
      if (!isValidElement<CellProps>(cell) || cell.type !== "td") {
        warnUnreached(cell, "<td>");
        return cell;
      }
      const column = index;
      index += 1;
      const label = head[column];
      return cloneElement(cell as ReactElement<CellProps>, {
        "data-label": column === 0 ? undefined : (cell.props["data-label"] ?? label),
        className: cx(TD, TD_CARDS, column > 0 && TD_LABEL, cell.props.className),
      });
    });
    return cloneElement(row as ReactElement<RowProps>, {
      className: cx(TR, TR_CARDS, row.props.className),
      children: cells,
    });
  });
}

function LegacyDataTable({ caption, head, children }: LegacyDataTableProps) {
  return (
    // The callers' cells were written for a scrolling frame: on a frame of
    // 40em or more the table may still be wider than the page, so it slides
    // inside its own frame there instead of widening the page.
    <div className={FRAME_CARDS} data-layout="cards">
      <SlideFrame className={LEGACY_SLIDE}>
        <table className={cx(TABLE, TABLE_CARDS)}>
          <caption className="sr-only">{caption}</caption>
          <thead className={THEAD_CARDS}>
            <tr>
              {head.map((label) => (
                <th key={label} scope="col" className={TH}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={TBODY_CARDS}>{legacyRows(children, head)}</tbody>
        </table>
      </SlideFrame>
    </div>
  );
}

/**
 * The data table of §5.13. With `columns` and `rows` it is the Carreta table;
 * with today's `{caption, head, children}` it is the adapter (card layout on a
 * narrow frame, the head as each cell's label, no sorting).
 */
export function DataTable<Row>(props: DataTableProps<Row>) {
  if (props.columns === undefined) return <LegacyDataTable {...props} />;
  return <CarretaDataTable {...props} />;
}
