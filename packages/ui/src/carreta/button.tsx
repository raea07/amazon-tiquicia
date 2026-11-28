/**
 * §5.1: the Carreta button, as classes (for a link that looks like a button)
 * and as a `<button>` (carreta.css `.btn`, `.btn-outline`, `.btn-danger`,
 * `.btn-on-band`, `.btn-ghost-band`, `.link-btn`, `.btn-sm/-lg/-xl`).
 * `Button` and `buttonClass` in primitives.tsx render this when they are
 * given a `kind`, and, with the button adapter on, for today's `variant`.
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { keepCodesWhole } from "./codes";
import { BAND_RING, cx, FOCUS_RING, KEEP, stepWithWeight, TYPE } from "./style";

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

/**
 * §5.1 sizes of a web button: `default` 48 px (16/20), `sm` 44 px (15/20,
 * work tools and secondary). The web field app (drivers and the warehouse)
 * also uses `lg` 56 px (17/22, every driver action) and `xl` 64 px (20/24,
 * the full width, the driver's fixed action). Never under 44, also with a mouse.
 * A `linkButton` is always 44 px, Fira 500 15/20 (`.link-btn`).
 */
export type CarretaButtonSize = "default" | "sm" | "lg" | "xl";

export const CARRETA_BUTTON_SIZES: readonly CarretaButtonSize[] = ["default", "sm", "lg", "xl"];

export interface CarretaButtonOptions {
  /** §5.1: what the button is. */
  kind: ButtonKind;
  /** §5.1: 48 (default), 44 (sm), 56 (lg, driver actions in the field app), 64 (xl, the driver's fixed action, full width). */
  size?: CarretaButtonSize;
  /** §5.1 `.btn-block`: the full width of its column. */
  block?: boolean;
  className?: string;
}

/** What every kind shares: the box, the words, the ring, hover, pressed, disabled and busy. */
const BASE = cx(
  "relative inline-flex max-w-full min-w-11 cursor-pointer items-center justify-center gap-2 rounded-(--yt-radius-control) text-center no-underline",
  "transition-[translate,background-color] duration-100 ease-out motion-reduce:transition-none",
  KEEP.words,
  FOCUS_RING,
  "hover:underline hover:underline-offset-3",
  "active:translate-y-px active:shadow-[inset_0_3px_0_rgba(0,0,0,.25)]",
  "disabled:cursor-not-allowed disabled:border-2 disabled:border-dashed disabled:border-(--yt-edge) disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted) disabled:no-underline disabled:translate-y-0 disabled:shadow-none",
  "aria-disabled:cursor-not-allowed aria-disabled:border-2 aria-disabled:border-dashed aria-disabled:border-(--yt-edge) aria-disabled:bg-(--yt-band) aria-disabled:text-(--yt-ink-muted) aria-disabled:no-underline aria-disabled:translate-y-0 aria-disabled:shadow-none",
  "aria-busy:cursor-progress",
);

const KIND: Record<ButtonKind, string> = {
  primary: "border-2 border-(--yt-primary) bg-(--yt-primary) px-4 text-(--yt-on-primary)",
  outline:
    "border-2 border-(--yt-edge) bg-(--yt-page) px-4 text-(--yt-ink) hover:border-(--yt-ink)",
  danger: "border-2 border-(--yt-danger) bg-(--yt-danger) px-4 text-(--yt-on-danger)",
  onBand: cx(
    "border-2 border-(--yt-on-app) bg-(--yt-on-app) px-4 text-(--yt-ink-fixed)",
    BAND_RING.app,
  ),
  ghostBand: cx(
    "border-2 border-(--yt-on-app) bg-transparent px-4 text-(--yt-on-app)",
    BAND_RING.app,
  ),
  linkButton:
    "border-0 bg-transparent px-1 text-(--yt-link) underline underline-offset-3 active:shadow-none",
};

/** Each size carries its own type step, so no two font sizes compete in the built CSS. */
const SIZE: Record<CarretaButtonSize, string> = {
  default: cx("min-h-12", TYPE.button),
  sm: cx("min-h-11", TYPE.label),
  lg: cx("min-h-14", TYPE.buttonApp),
  xl: cx("min-h-16 w-full", TYPE.buttonXl),
};

/** `.link-btn`: 44 px, Fira 500 15/20, at every size. */
const LINK_SIZE = cx("min-h-11", stepWithWeight("label", "font-medium"));

/** Classes of a Carreta button (§5.1), for a `<button>` or a link that acts as one. */
export function carretaButtonClass({
  kind,
  size = "default",
  block = false,
  className,
}: CarretaButtonOptions): string {
  return cx(
    BASE,
    KIND[kind],
    kind === "linkButton" ? LINK_SIZE : SIZE[size],
    block && "w-full",
    className,
  );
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
      data-size={size ?? "default"}
      {...props}
      aria-busy={loading ? true : props["aria-busy"]}
    >
      {icon}
      <span>{loading ?? keepCodesWhole(children)}</span>
      {loading ? (
        <span
          aria-hidden="true"
          data-loading-bar=""
          className="pointer-events-none absolute inset-x-3 bottom-1.5 h-0.5 animate-pulse bg-current opacity-70 motion-reduce:animate-none"
        />
      ) : null}
    </button>
  );
}
