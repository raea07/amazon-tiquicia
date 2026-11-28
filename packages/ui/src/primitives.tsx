/**
 * Shared interface primitives for the web apps.
 *
 * Rules these components enforce so individual screens do not have to:
 *   - Every interactive control is at least 44 px tall and shows a visible
 *     focus ring (WCAG 2.2 AA; most shoppers are on a phone).
 *   - Colour is never the only signal: statuses carry text, errors carry text.
 *   - Form fields are always labelled, and errors are announced.
 * Colours and type come from @yuntera/brand tokens via Tailwind utilities.
 */

import type {
  AriaAttributes,
  ButtonHTMLAttributes,
  ComponentProps,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useId } from "react";
import {
  type AlertTone,
  type ButtonSize,
  type ButtonVariant,
  buttonPropsOf,
  noticePropsOfAlert,
  SWITCHES,
  type Tone,
  tagPropsOfBadge,
} from "./adapters";
import {
  CarretaButton,
  type CarretaButtonOptions,
  type CarretaButtonProps,
  carretaButtonClass,
} from "./carreta/button";
import { Icon } from "./carreta/icon";
import { Notice } from "./carreta/notice";
import { rootAttrs } from "./carreta/root";
import { cx, FOCUS_RING, TYPE } from "./carreta/style";
import { Tag } from "./carreta/tag";

export type { ButtonSize, ButtonVariant, Tone };
export { cx };

// ── Buttons ─────────────────────────────────────────────────────────────────

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-border-strong bg-surface text-ink hover:bg-surface-muted",
  ghost: "text-link hover:bg-brand-soft",
  danger: "bg-danger text-white hover:bg-achiote-700",
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  // 36 px with a mouse; a full 44 px wherever the pointer is a finger.
  sm: "min-h-9 px-3 text-sm pointer-coarse:min-h-11",
  md: "min-h-11 px-4 text-base",
  lg: "min-h-12 px-6 text-lg",
};

/**
 * A text link that is still a 44 px target for a finger: the back links at
 * the top of a page ("← Pedidos") and a short link at the end of a sentence
 * ("Presente un reclamo"). For a link in text-sm (20 px lines): it is 44 px
 * tall, and its negative margin keeps the line, and so the layout, where it
 * was.
 */
export function touchLinkClass(className?: string): string {
  return cx(
    "inline-flex min-h-11 -my-3 items-center text-(--yt-link) underline underline-offset-3",
    className,
  );
}

/** Today's options of `buttonClass` (§2.5.5 maps them; accepted until step 4 ends). */
export interface LegacyButtonOptions {
  /** @deprecated §2.5.5: use `kind`. */
  variant?: ButtonVariant;
  /** @deprecated §2.5.5: sm → "sm", md and lg → "default". */
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  kind?: undefined;
}

/**
 * Class names for anything that should look like a button (a link, for
 * instance). With `kind` (§5.1) it gives the Carreta button; with today's
 * `variant` it gives today's look until the button adapter is switched on.
 */
export function buttonClass(options: CarretaButtonOptions | LegacyButtonOptions = {}): string {
  if (options.kind) return carretaButtonClass(options);
  const { variant = "primary", size = "md", block = false, className } = options;
  if (SWITCHES.button) {
    return carretaButtonClass({ ...buttonPropsOf({ variant, size }), block, className });
  }
  return cx(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], block && "w-full", className);
}

/** Today's `Button` props (accepted until step 4 ends). */
export interface LegacyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** @deprecated §2.5.5: use `kind`. */
  variant?: ButtonVariant;
  /** @deprecated §2.5.5: sm → "sm", md and lg → "default". */
  size?: ButtonSize;
  block?: boolean;
  kind?: undefined;
  "data-testid"?: string;
}

/** `Button` takes the Carreta props (§5.1, `kind` required) or today's (`variant`). */
export type ButtonProps = CarretaButtonProps | LegacyButtonProps;

export function Button(props: ButtonProps) {
  if (props.kind) return <CarretaButton {...props} />;
  const { variant, size, block, className, type = "button", kind: _kind, ...rest } = props;
  if (SWITCHES.button) {
    return (
      <CarretaButton
        {...rest}
        {...buttonPropsOf({ variant, size })}
        block={block}
        className={className}
        type={type}
      >
        {rest.children ?? null}
      </CarretaButton>
    );
  }
  return (
    <button type={type} className={buttonClass({ variant, size, block, className })} {...rest} />
  );
}

// ── Form fields ─────────────────────────────────────────────────────────────

/**
 * Today's fields keep their props and their DOM, and take the Carreta look
 * of §5.2 (carreta.css `.input`): 48 px, a 2 px edge, Fira 16, hover ink
 * edge, the ring, a dashed band when disabled, 3 px rojo with aria-invalid.
 */
const CONTROL = cx(
  "block w-full min-w-0 min-h-12 rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) px-3 text-(--yt-ink)",
  TYPE.body,
  FOCUS_RING,
  "placeholder:text-(--yt-ink-muted) hover:border-(--yt-ink)",
  "aria-invalid:border-3 aria-invalid:border-(--yt-danger)",
  "disabled:border-dashed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted)",
  "[&[readonly]]:border-(--yt-band) [&[readonly]]:bg-(--yt-band)",
);

interface FieldShellProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  /** Shown beside the label for optional fields. Required is the default and unmarked. */
  optional?: boolean;
  className?: string;
}

function FieldShell({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: FieldShellProps & { id: string; children: ReactNode }) {
  return (
    // §5.2: label above, the hint under the label, the error ABOVE the input.
    <div className={cx("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className={cx(TYPE.label, "text-(--yt-ink)")}>
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-(--yt-ink-muted)">(opcional)</span>
        ) : null}
      </label>
      {hint && !error ? (
        <p id={`${id}-hint`} className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className={cx(TYPE.label, "flex items-start gap-2 text-(--yt-danger)")}
        >
          <Icon name="alerta" size={20} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      ) : null}
      {children}
    </div>
  );
}

const describedBy = (id: string, hint: ReactNode, error?: string | null) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  label,
  hint,
  error,
  optional,
  className,
  id: idProp,
  ...props
}: FieldShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <input
        id={id}
        className={CONTROL}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        required={!optional}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  optional,
  className,
  id: idProp,
  children,
  ...props
}: FieldShellProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <select
        id={id}
        className={CONTROL}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        required={!optional}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  optional,
  className,
  id: idProp,
  rows = 3,
  ...props
}: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <textarea
        id={id}
        rows={rows}
        className={cx(CONTROL, "resize-y py-3")}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        required={!optional}
        {...props}
      />
    </FieldShell>
  );
}

// ── Feedback ────────────────────────────────────────────────────────────────

const BADGE_TONE: Record<Tone, string> = {
  neutral: "bg-anil-100 text-anil-800",
  info: "bg-celeste-100 text-celeste-900",
  success: "bg-selva-100 text-selva-900",
  warning: "bg-maiz-100 text-maiz-900",
  danger: "bg-achiote-100 text-achiote-900",
  promo: "bg-guaria-100 text-guaria-900",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  if (SWITCHES.badge) {
    const { children, id, title, role } = props;
    // id, data-testid and every aria-* pass through (Tag's rootAttrs), and title and role too.
    const passed = Object.fromEntries(
      Object.entries(props).filter(([key]) => key.startsWith("aria-") || key === "data-testid"),
    );
    return (
      <Tag
        {...passed}
        {...tagPropsOfBadge({ tone, children })}
        id={id}
        title={title}
        role={role}
        className={className}
      />
    );
  }
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        BADGE_TONE[tone],
        className,
      )}
      {...props}
    />
  );
}

const ALERT_TONE: Record<AlertTone, string> = {
  info: "border-celeste-300 bg-celeste-50 text-celeste-950",
  success: "border-selva-300 bg-selva-50 text-selva-900",
  warning: "border-maiz-300 bg-maiz-50 text-maiz-900",
  danger: "border-achiote-300 bg-achiote-50 text-achiote-900",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
  "data-testid": testId,
  ...root
}: AriaAttributes & {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  className?: string;
  /** A stable hook for the browser journeys (SISTEMA §20.5). */
  "data-testid"?: string;
  /** An anchor (an error summary link, a form result that takes the focus). */
  id?: string;
}) {
  // id and every aria-* reach the root, like data-testid (§20.5: find a message without its words).
  const passed = rootAttrs(root);
  if (SWITCHES.alert) {
    return (
      <Notice
        {...passed}
        {...noticePropsOfAlert({ tone, title, children })}
        className={className}
        data-testid={testId}
      />
    );
  }
  return (
    <div
      // Errors interrupt; everything else is announced politely.
      role={tone === "danger" ? "alert" : "status"}
      className={cx("rounded-md border px-4 py-3 text-sm", ALERT_TONE[tone], className)}
      data-testid={testId}
      {...passed}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? "mt-1" : undefined}>{children}</div> : null}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("border border-(--yt-rule) bg-(--yt-page)", className)} {...props} />;
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 border-t border-(--yt-rule) px-6 py-12 text-center text-(--yt-ink)">
      <WheelGlyph className="size-12 text-(--yt-wheel-rim)" />
      <h2 className={cx(TYPE.section, "text-(--yt-ink) [overflow-wrap:break-word]")}>{title}</h2>
      {children ? (
        <p className={cx(TYPE.body, "max-w-md text-(--yt-ink-muted)")}>{children}</p>
      ) : null}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "animate-pulse rounded-(--yt-radius-tag) bg-(--yt-band) motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/**
 * The brand's secondary glyph: a cart wheel with eight spokes, after the
 * painted oxcart wheels of Sarchí. Used for empty states and loading.
 */
export function WheelGlyph({ className, spin = false }: { className?: string; spin?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cx(spin && "animate-spin [animation-duration:1.4s]", className)}
    >
      <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" />
      <circle cx="24" cy="24" r="5" fill="currentColor" />
      <path
        d="M24 4v40M4 24h40M9.9 9.9l28.2 28.2M38.1 9.9 9.9 38.1"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Spinner({ label = "Cargando…" }: { label?: string }) {
  return (
    <span
      role="status"
      className={cx("inline-flex items-center gap-2 text-(--yt-ink-muted)", TYPE.body)}
    >
      <WheelGlyph spin className="size-5 text-(--yt-ink)" />
      <span>{label}</span>
    </span>
  );
}
