/**
 * The adapters of SISTEMA.md §2.5.5 and §2.5.6 that live in packages/ui:
 * today's props in, the Carreta component's props out. Pure functions, one
 * test per row of the two tables (test/adapters.test.ts).
 *
 * Each of today's exports renders exactly today's HTML until its switch is
 * set to `true` below. The ui owner fills the Carreta component, flips the
 * switch, rewrites test/legacy-html.json (`UPDATE_LEGACY_HTML=1`) and reads
 * the diff: that is everything the switch changes on screen. The adapters
 * and the switches are deleted in step 6 (§2.5 phase C).
 */

import type {
  OrderStatus,
  ShipmentStatus,
  StatusKind,
  StatusValue,
  StatusViewer,
} from "@yuntera/core";
import { formatQuantity } from "@yuntera/core";
import type { ReactNode } from "react";
import type { ButtonKind, CarretaButtonSize } from "./carreta/button";
import type { CarretaPriceProps } from "./carreta/money";
import type { NoticeKind } from "./carreta/notice";
import type { StatusTagProps, TagTone } from "./carreta/tag";

/** Today's names (primitives.tsx). */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "promo";
export type AlertTone = Exclude<Tone, "neutral" | "promo">;

/** Which of today's exports render the Carreta component. All off in the API commit. */
export const SWITCHES: Record<"button" | "badge" | "statusBadges" | "alert" | "price", boolean> = {
  /** `Button` and `buttonClass` with `variant` (§2.5.5). */
  button: true,
  /** `Badge({tone})` → `Tag` (§2.5.6). */
  badge: true,
  /** `OrderStatusBadge`, `ShipmentStatusBadge` → `StatusTag` (§2.5.6); next-kit's `InvoiceStatusBadge` uses `invoiceStatusTagProps`. */
  statusBadges: true,
  /** `Alert({tone, title})` → `Notice` (§2.5.6). */
  alert: true,
  /** `Price({amountMinor, listAmountMinor, size})` without `locale` → the Carreta price (§5.12). */
  price: true,
};

// ── §2.5.5 Button kinds and sizes (web rows) ────────────────────────────────

const KIND_OF_VARIANT: Record<ButtonVariant, ButtonKind> = {
  primary: "primary",
  secondary: "outline",
  ghost: "linkButton",
  danger: "danger",
};

const SIZE_OF_SIZE: Record<ButtonSize, CarretaButtonSize> = {
  sm: "sm",
  md: "default",
  lg: "default",
};

/** web variant primary → primary, secondary → outline, ghost → link-button, danger → danger. */
export function buttonKindOf(variant: ButtonVariant = "primary"): ButtonKind {
  return KIND_OF_VARIANT[variant];
}

/** web size sm (36 px with a mouse) → sm 44 everywhere; md → default 48; lg → default 48. */
export function buttonSizeOf(size: ButtonSize = "md"): CarretaButtonSize {
  return SIZE_OF_SIZE[size];
}

/** `buttonClass({variant, size})` / `Button({variant, size})` → `{kind, size}`. */
export function buttonPropsOf(old: { variant?: ButtonVariant; size?: ButtonSize }): {
  kind: ButtonKind;
  size: CarretaButtonSize;
} {
  return { kind: buttonKindOf(old.variant), size: buttonSizeOf(old.size) };
}

// ── §2.5.6 Badge → Tag ──────────────────────────────────────────────────────

const TAG_OF_TONE: Record<Tone, TagTone> = {
  neutral: "notYet",
  info: "half",
  success: "ok",
  warning: "warn",
  danger: "err",
  promo: "plain",
};

/** tone → sign: neutral ○, info ◐, success ✓ ok, warning ! warn, danger ! err, promo plain. */
export function tagToneOfBadge(tone: Tone = "neutral"): TagTone {
  return TAG_OF_TONE[tone];
}

/** `Badge({tone, children})` → `Tag({tone, children})`. */
export function tagPropsOfBadge(old: { tone?: Tone; children?: ReactNode }): {
  tone: TagTone;
  children: ReactNode;
} {
  return { tone: tagToneOfBadge(old.tone), children: old.children };
}

// ── §2.5.6 status badges → StatusTag ────────────────────────────────────────

/** `OrderStatusBadge({status, viewer = "shopper"})` → `StatusTag` of order_status. */
export function orderStatusTagProps(old: {
  status: OrderStatus;
  viewer?: StatusViewer;
}): StatusTagProps<"order_status"> {
  return {
    kind: "order_status",
    value: old.status,
    viewer: old.viewer ?? "shopper",
    locale: "es",
  };
}

/** `ShipmentStatusBadge({status, viewer = "staff"})` → `StatusTag` of shipment_status. */
export function shipmentStatusTagProps(old: {
  status: ShipmentStatus;
  viewer?: StatusViewer;
}): StatusTagProps<"shipment_status"> {
  return {
    kind: "shipment_status",
    value: old.status,
    viewer: old.viewer ?? "staff",
    locale: "es",
  };
}

/** next-kit `InvoiceStatusBadge({status})` (staff words today) → `StatusTag` of invoice_status. */
export function invoiceStatusTagProps(old: {
  status: StatusValue<"invoice_status">;
}): StatusTagProps<"invoice_status"> {
  return { kind: "invoice_status", value: old.status, viewer: "staff", locale: "es" };
}

/** The kinds the three status adapters cover. */
export const STATUS_ADAPTER_KINDS: readonly StatusKind[] = [
  "order_status",
  "shipment_status",
  "invoice_status",
];

// ── §2.5.6 Alert → Notice ───────────────────────────────────────────────────

const NOTICE_OF_TONE: Record<AlertTone, NoticeKind> = {
  success: "ok",
  info: "info",
  warning: "warn",
  danger: "err",
};

/** tone → kind: success ok, info info, warning warn, danger err. */
export function noticeKindOfAlert(tone: AlertTone = "info"): NoticeKind {
  return NOTICE_OF_TONE[tone];
}

/** `Alert({tone, title, children})` → `Notice({kind, title, children})`. */
export function noticePropsOfAlert(old: {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
}): { kind: NoticeKind; title?: string; children?: ReactNode } {
  return {
    kind: noticeKindOfAlert(old.tone),
    ...(old.title ? { title: old.title } : {}),
    ...(old.children !== undefined ? { children: old.children } : {}),
  };
}

// ── §5.12 today's Price → the Carreta price ─────────────────────────────────

/** The words today's Price writes for assistive technology before a struck price. */
export const LEGACY_REGULAR_PRICE_LABEL = "Precio regular:";

/**
 * `Price({amountMinor, listAmountMinor, size})` → `CarretaPrice`: lg → xl,
 * sm and md → default; a higher list price → `regular` with today's words.
 * Today's discount Badge is not a price prop: `legacyDiscountWords` gives its
 * words, and the switched `Price` draws them as `Tag tone="discount"` beside
 * the price (§5.7), so no screen loses the stamp.
 */
export function priceProps(old: {
  amountMinor: number;
  listAmountMinor?: number | null;
  size?: "sm" | "md" | "lg";
}): CarretaPriceProps {
  const list = old.listAmountMinor;
  return {
    amountMinor: old.amountMinor,
    locale: "es",
    size: old.size === "lg" ? "xl" : "default",
    ...(typeof list === "number" && list > old.amountMinor
      ? { regular: { amountMinor: list, label: LEGACY_REGULAR_PRICE_LABEL } }
      : {}),
  };
}

/**
 * The words of today's discount Badge, or null: «−20 %» when the list price is
 * higher by 5 % or more (rounded as today), null otherwise. The number and
 * its sign are joined by a no-break space, written by core `formatQuantity`
 * (§3 rule 8, §5.7 «−18 %»). The switched
 * `Price` draws them in a `Tag tone="discount"`. Step 3 callers pass the
 * stamp themselves (`ProductCard` `discount`, written with core
 * `formatQuantity`), and this adapter goes in step 6.
 */
export function legacyDiscountWords(old: {
  amountMinor: number;
  listAmountMinor?: number | null;
}): string | null {
  const list = old.listAmountMinor;
  if (typeof list !== "number" || list <= old.amountMinor) return null;
  const percentOff = Math.round((1 - old.amountMinor / list) * 100);
  return percentOff >= 5 ? `\u2212${formatQuantity(percentOff, "%")}` : null;
}
