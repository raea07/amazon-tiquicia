/**
 * §4.3 and §5.3: the status stamp and the count badge. Shape + word, never
 * colour alone, never a pill: 2 px radius, Fira 600 13/18, wraps between
 * words only (carreta.css `.tag`, `.count-badge`).
 */

import {
  type StatusKind,
  type StatusTone,
  type StatusValue,
  type StatusViewer,
  type StatusWordOptions,
  statusWord,
} from "@yuntera/core";
import type { AriaRole, ReactNode } from "react";
import { keepCodesWhole } from "./codes";
import { type Locale, type RootProps, rootAttrs } from "./root";
import { cx, KEEP, stepWithWeight } from "./style";

/**
 * The look of a stamp (`.tag` classes of carreta.css):
 * - `notYet` ○ hollow disc, `half` ◐ half disc, `done` ✓ on primary,
 *   `ok` ✓ on success, `warn` ! on maíz, `err` ! on rojo, `ended` – bar;
 * - `plain`: no sign (a fact such as «Hecho en Costa Rica»);
 * - `brand`: no sign, achiote edge and text («Llega antes», §4.2);
 * - `discount`: no sign, on primary («−18 %»).
 */
export type TagTone =
  | "notYet"
  | "half"
  | "done"
  | "ok"
  | "warn"
  | "err"
  | "ended"
  | "plain"
  | "brand"
  | "discount";

export const TAG_TONES: readonly TagTone[] = [
  "notYet",
  "half",
  "done",
  "ok",
  "warn",
  "err",
  "ended",
  "plain",
  "brand",
  "discount",
];

/** The stamp tone of a status tone from packages/core (`plain` there is ○, `notYet` here). */
export function tagToneOfStatus(tone: StatusTone): TagTone {
  return tone === "plain" ? "notYet" : tone;
}

/**
 * The sign each tone draws before the word (§4.3, carreta.css `.tag::before`).
 * It is drawn with shapes, never with a character, so the stamp's text (what
 * a journey or a screen reader reads) is the word alone.
 */
type SignShape = "disc" | "half" | "check" | "bang" | "bar";

const SIGN: Record<TagTone, SignShape | null> = {
  notYet: "disc",
  half: "half",
  done: "check",
  ok: "check",
  warn: "bang",
  err: "bang",
  ended: "bar",
  plain: null,
  brand: null,
  discount: null,
};

const SIGN_CLASS: Record<Exclude<SignShape, "bang">, string> = {
  disc: "size-2 rounded-(--yt-radius-round) border-2 border-current",
  half: "size-2 rounded-(--yt-radius-round) border-2 border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]",
  check: "h-1.5 w-2.5 -translate-y-px -rotate-45 border-b-[2.5px] border-l-[2.5px] border-current",
  bar: "h-[2.5px] w-2.5 bg-current",
};

/** One sign, hidden from assistive technology: the word beside it says it. */
function Sign({ shape }: { shape: SignShape }) {
  if (shape === "bang") {
    return (
      <svg
        viewBox="0 0 4 12"
        width="4"
        height="12"
        aria-hidden="true"
        focusable="false"
        className="shrink-0"
        data-sign="bang"
      >
        <rect x="0.6" y="0" width="2.8" height="8" rx="1.2" fill="currentColor" />
        <circle cx="2" cy="10.5" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <span aria-hidden="true" className={cx("shrink-0", SIGN_CLASS[shape])} data-sign={shape} />
  );
}

const TONE_CLASS: Record<TagTone, string> = {
  notYet: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
  half: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
  done: "border-(--yt-primary) bg-(--yt-primary) text-(--yt-on-primary)",
  ok: "border-(--yt-success) bg-(--yt-success) text-(--yt-on-success)",
  warn: "border-(--yt-warning) bg-(--yt-warning) text-(--yt-on-warning)",
  err: "border-(--yt-danger) bg-(--yt-danger) text-(--yt-on-danger)",
  ended: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
  plain: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
  brand: "border-(--yt-brand) bg-(--yt-page) text-(--yt-brand)",
  discount: "border-(--yt-primary) bg-(--yt-primary) text-(--yt-on-primary)",
};

/** Tones whose stamp is already filled; `solid` puts the others on primary. */
const FILLED: ReadonlySet<TagTone> = new Set(["done", "ok", "warn", "err", "discount"]);

const SOLID_CLASS = "border-(--yt-primary) bg-(--yt-primary) text-(--yt-on-primary)";

export type TagProps = RootProps & {
  /** §4.3: the sign and colour of the stamp. */
  tone: TagTone;
  /** §4.3: `.tag.solid`, the headline state of a page (`.half.solid`): the stamp on primary. */
  solid?: boolean;
  /** §4.3: the word, required («Por preparar»). Never a code. */
  children: ReactNode;
  /** A tooltip a caller of today's `Badge` set (kept by the adapter); never the only place of a word. */
  title?: string;
  /** A role a caller of today's `Badge` set (e.g. "status"); a stamp has none by default. */
  role?: AriaRole;
};

/** A stamp: a sign and its word (§4.3). Prefer `StatusTag` for a database status. */
export function Tag({ tone, solid = false, children, title, role, className, ...root }: TagProps) {
  const sign = SIGN[tone];
  const isSolid = solid && !FILLED.has(tone);
  return (
    <span
      className={cx(
        "inline-flex max-w-full items-center gap-1.5 rounded-(--yt-radius-tag) border-[1.5px] px-2 py-0.5 align-middle",
        stepWithWeight("fine", "font-semibold"),
        KEEP.words,
        isSolid ? SOLID_CLASS : TONE_CLASS[tone],
        className,
      )}
      data-tone={tone}
      data-solid={isSolid ? "" : undefined}
      // A filled stamp: next-kit base.css draws it hollow inside a dimmed row.
      data-stamp-fill={isSolid || FILLED.has(tone) ? "" : undefined}
      title={title}
      role={role}
      {...rootAttrs(root)}
    >
      {sign ? <Sign shape={sign} /> : null}
      <span>{keepCodesWhole(children)}</span>
    </span>
  );
}

export type StatusTagProps<K extends StatusKind = StatusKind> = RootProps & {
  /** §4.3: which status table («order_status», «shipment_status», «invoice_status» …). */
  kind: K;
  /** §4.3: the database value. */
  value: StatusValue<K>;
  /** §4.3: who is looking; the word differs by viewer. */
  viewer: StatusViewer;
  /** §19.2: the language of the word. */
  locale: Locale;
  /** §4.3 derived rows: attempt count, stock, payment method, pin attempts, expiry, difference. */
  details?: Omit<StatusWordOptions, "viewer" | "locale">;
  /** §4.3: the headline state of a page (`.half.solid`). */
  solid?: boolean;
};

/** The stamp of a database status: the sign and the word come from packages/core (§4.3). */
export function StatusTag<K extends StatusKind>({
  kind,
  value,
  viewer,
  locale,
  details,
  solid,
  ...root
}: StatusTagProps<K>) {
  const word = statusWord(kind, value, { ...details, viewer, locale });
  return (
    <Tag tone={tagToneOfStatus(word.tone)} solid={solid} {...root}>
      {word.word}
    </Tag>
  );
}

export type CountBadgeProps = RootProps & {
  /** §5.3: the number shown (only actionable counts: cart, orders to pack, items to decide). */
  count: number;
  /** §5.3: the full words for assistive technology, «3 productos en el carrito». */
  label: string;
};

/** A noche square with a number (§5.3). The number is shown; the label is read. */
export function CountBadge({ count, label, className, ...root }: CountBadgeProps) {
  return (
    <span
      className={cx(
        "inline-grid h-6 min-w-6 place-items-center rounded-(--yt-radius-tag) bg-(--yt-primary) px-1.5 text-(--yt-on-primary) tabular-nums",
        stepWithWeight("small", "font-bold"),
        className,
      )}
      {...rootAttrs(root)}
    >
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
