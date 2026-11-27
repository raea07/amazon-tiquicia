/**
 * §5.1: the Carreta button, as classes (for a link that looks like a button)
 * and as a `<button>`. `Button` and `buttonClass` in primitives.tsx render
 * this when they are given a `kind`; with today's `variant` they keep today's
 * look until the ui owner switches the adapter on (adapters.ts).
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { BAND_RING, cx, FOCUS_RING, KEEP, TYPE } from "./style";

/** §5.1 kinds. `danger` only inside a danger zone (§5.15); `onBand` / `ghostBand` on a coloured bar. */
export type ButtonKind = "primary" | "outline" | "danger" | "onBand" | "ghostBand" | "linkButton";

export const BUTTON_KINDS: readonly ButtonKind[] = [
  "primary",
  "outline",
  "danger",
  "onBand",
  "ghostBand",
  "linkButton",
];

/** §5.1 web sizes: `default` 48 px, `sm` 44 px (work tools, secondary). Never under 44, also with a mouse. */
export type CarretaButtonSize = "default" | "sm";

export interface CarretaButtonOptions {
  /** §5.1: what the button is. */
  kind: ButtonKind;
  /** §5.1: 48 (default) or 44 (sm). */
  size?: CarretaButtonSize;
  /** §5.1 `.btn-block`: the full width of its column. */
  block?: boolean;
  className?: string;
}

const BASE = cx(
  "relative inline-flex min-w-11 items-center justify-center gap-2 rounded-(--yt-radius-control) border-2 px-4 text-center",
  TYPE.button,
  KEEP.words,
  FOCUS_RING,
  "hover:underline hover:underline-offset-3",
  "active:translate-y-px active:shadow-[inset_0_3px_0_rgba(0,0,0,.25)]",
  "disabled:cursor-not-allowed disabled:border-dashed disabled:border-(--yt-edge) disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted) disabled:no-underline disabled:translate-y-0 disabled:shadow-none",
  "aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:border-(--yt-edge) aria-disabled:bg-(--yt-band) aria-disabled:text-(--yt-ink-muted) aria-disabled:no-underline aria-disabled:translate-y-0 aria-disabled:shadow-none",
  "aria-busy:cursor-progress",
);

const KIND: Record<ButtonKind, string> = {
  primary: "border-(--yt-primary) bg-(--yt-primary) text-(--yt-on-primary)",
  outline: "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink) hover:border-(--yt-ink)",
  danger: "border-(--yt-danger) bg-(--yt-danger) text-(--yt-on-danger)",
  onBand: cx("border-(--yt-on-app) bg-(--yt-on-app) text-(--yt-ink-fixed)", BAND_RING.app),
  ghostBand: cx("border-(--yt-on-app) bg-transparent text-(--yt-on-app)", BAND_RING.app),
  linkButton: "border-transparent bg-transparent px-2 text-(--yt-link) underline",
};

const SIZE: Record<CarretaButtonSize, string> = {
  default: "min-h-12",
  sm: "min-h-11 text-[15px]/[20px]",
};

/** Classes of a Carreta button (§5.1), for a `<button>` or a link that acts as one. */
export function carretaButtonClass({
  kind,
  size = "default",
  block = false,
  className,
}: CarretaButtonOptions): string {
  return cx(BASE, KIND[kind], SIZE[size], block && "w-full", className);
}

export type CarretaButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> &
  CarretaButtonOptions & {
    /** §5.1: the verb label («Guardar avisos»). Required: a button always says what it does. */
    children: ReactNode;
    /** §5.1 loading: the words of what is happening («Agregando…»); sets aria-busy, keeps the width. */
    loading?: string;
    /** §5.1: an optional 20 px icon before the label (an `Icon`). */
    icon?: ReactNode;
    /** A stable hook for the journeys (§20.5). */
    "data-testid"?: string;
  };

/** The Carreta `<button>` (§5.1). `type` is "button" unless said otherwise. */
export function CarretaButton({
  kind,
  size,
  block,
  className,
  loading,
  icon,
  children,
  type = "button",
  ...props
}: CarretaButtonProps) {
  return (
    <button
      type={type}
      className={carretaButtonClass({ kind, size, block, className })}
      data-kind={kind}
      {...props}
      aria-busy={loading ? true : props["aria-busy"]}
    >
      {icon}
      <span>{loading ?? children}</span>
      {loading ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-1.5 h-0.5 bg-current opacity-70"
        />
      ) : null}
    </button>
  );
}
