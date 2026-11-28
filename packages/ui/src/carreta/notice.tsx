/**
 * §5.4: the notice and the error summary. The first line says what happened
 * (bold), the second what to do. No pastel fills: a rule, a maíz fill, a
 * rojo border or a band.
 */

import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import { type RootProps, rootAttrs } from "./root";
import { BAND_RING, cx, FOCUS_RING, KEEP, stepWithWeight } from "./style";

export type NoticeKind = "ok" | "info" | "warn" | "err" | "offline";

export const NOTICE_KINDS: readonly NoticeKind[] = ["ok", "info", "warn", "err", "offline"];

const KIND_CLASS: Record<NoticeKind, string> = {
  ok: "border-t-3 border-(--yt-success) py-4 text-(--yt-ink)",
  info: "border-t-3 border-(--yt-ink) py-4 text-(--yt-ink)",
  warn: cx("bg-(--yt-warning) p-4 text-(--yt-on-warning)", BAND_RING.warning),
  err: "rounded-(--yt-radius-control) border-3 border-(--yt-danger) p-4 text-(--yt-ink)",
  offline: "border-t-3 border-(--yt-ink-muted) bg-(--yt-band) p-4 text-(--yt-ink)",
};

const KIND_ICON: Record<NoticeKind, IconName> = {
  ok: "check",
  info: "ayuda",
  warn: "alerta",
  err: "alerta",
  offline: "sin-red",
};

export type NoticeProps = RootProps & {
  /** §5.4: ok (selva rule + check), info (ink rule), warn (maíz fill), err (rojo border, !), offline (band, cut signal). */
  kind: NoticeKind;
  /** §5.4: the first line, what happened, in bold. Optional only for a one-sentence notice. */
  title?: string;
  /** §5.4: the second line, what to do. */
  children?: ReactNode;
  /** §5.28: one action under the text, such as «Deshacer» (a link-button) or «Intentar de nuevo». */
  action?: ReactNode;
  /**
   * §5.26: how it is announced. `alert` interrupts (errors), `status` waits.
   * Default: `alert` for err, `status` otherwise. `none` for a notice that is
   * part of the page from the start (an unpaid order's payment panel).
   */
  announce?: "alert" | "status" | "none";
  /** §5.26: -1 so focus can move to it after a form is sent. */
  tabIndex?: -1;
};

/** One notice (§5.4). A page shows at most one (§5.15); a form's result sits at its top (§5.26). */
export function Notice({
  kind,
  title,
  children,
  action,
  announce,
  tabIndex,
  className,
  ...root
}: NoticeProps) {
  const role = (announce ?? (kind === "err" ? "alert" : "status")) as string;
  return (
    <div
      role={role === "none" ? undefined : role}
      tabIndex={tabIndex}
      data-kind={kind}
      className={cx(
        "flex gap-3",
        stepWithWeight("label", "font-normal"),
        KIND_CLASS[kind],
        className,
      )}
      {...rootAttrs(root)}
    >
      <Icon
        name={KIND_ICON[kind]}
        size={24}
        className={cx(
          "-mt-px",
          kind === "ok" && "text-(--yt-success)",
          kind === "err" && "text-(--yt-danger)",
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {title ? (
          <p className={cx("font-bold", kind === "err" && "text-(--yt-danger)")}>{title}</p>
        ) : null}
        {children ? <div>{children}</div> : null}
        {action ? <div className="mt-1">{action}</div> : null}
      </div>
    </div>
  );
}

export interface ErrorSummaryItem {
  /** The `id` of the field the link moves to. */
  fieldId: string;
  /** §10.2: the same words as the message at the field. */
  message: string;
}

export type ErrorSummaryProps = RootProps & {
  /** §5.4: «Revise 2 datos para continuar» (the caller counts and words it). */
  title: string;
  /** §5.4: one 44 px link per field with an error, in the order of the form. */
  errors: readonly ErrorSummaryItem[];
  /** §10.3: -1, so the form can move focus to it on submit (next-kit does the moving). */
  tabIndex?: -1;
};

/** The error summary at the top of a form with errors (§5.4, §10). */
export function ErrorSummary({
  title,
  errors,
  tabIndex = -1,
  className,
  ...root
}: ErrorSummaryProps) {
  return (
    <div
      role="alert"
      tabIndex={tabIndex}
      className={cx(
        "flex flex-col gap-1 rounded-(--yt-radius-control) border-3 border-(--yt-danger) p-4",
        className,
      )}
      {...rootAttrs(root)}
    >
      <h2
        className={cx(
          "flex items-center gap-2 text-(--yt-danger)",
          stepWithWeight("h3", "font-bold"),
          KEEP.breakWord,
        )}
      >
        <Icon name="alerta" size={24} />
        {title}
      </h2>
      <ul className="flex flex-col">
        {errors.map((error) => (
          <li key={error.fieldId}>
            <a
              href={`#${error.fieldId}`}
              className={cx(
                "inline-flex min-h-11 max-w-full items-center font-semibold text-(--yt-danger) underline underline-offset-3",
                // A message may quote an address («nombre@ejemplo.com»): it breaks
                // inside rather than widen the page at 200 % text.
                "[overflow-wrap:anywhere]",
                FOCUS_RING,
              )}
            >
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
