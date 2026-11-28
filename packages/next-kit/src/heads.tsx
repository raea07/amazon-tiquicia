/**
 * The page-level pieces of next-kit that need no client state: the field
 * app's identity bar, and the adapters of §2.5.6 for today's page header and
 * dashboard figure. Re-exported from `@yuntera/next-kit/shell`.
 */

import {
  BAND_RING,
  cx,
  FOCUS_RING_INSET,
  KeyValue,
  PageHead,
  type RootProps,
  rootAttrs,
  Tag,
  TYPE,
} from "@yuntera/ui";
import type { ReactNode } from "react";
import { HeaderHeight } from "./client/measure";

/** The id of the page's sticky header, measured into `--yt-header-h` (§2.1, §2.3). */
export const HEADER_ID = "yt-cabecera";

/** A link or a button in the side bar's foot or the field bar's end: 44/48 px, ring inside (§2.3). */
export const BAR_LINK = cx(
  "inline-flex min-h-11 min-w-11 items-center px-2 text-current underline-offset-3 hover:underline",
  FOCUS_RING_INSET,
);

// ── The field app's identity bar (§7 field, `ruta.html`, `bodega.html`) ─────

export type AppBarProps = RootProps & {
  /** ruta (añil) or bodega (cal with a 3 px ink rule). */
  app: "driver" | "warehouse";
  /** The page's H1, Fira 600 18/24 (§3 rule 4). */
  title: string;
  /** A back link: chevron + the previous screen's word. */
  back?: { href: string; label: string };
  /** At the end: «Cambiar», «Cuenta». */
  end?: ReactNode;
  /**
   * The page's own bar is measured into `--yt-header-h` (default). A bar drawn
   * as a specimen (the story pages) passes false.
   */
  measured?: boolean;
};

/** The bar that holds a field-app page's H1. */
export function AppBar({
  app,
  title,
  back,
  end,
  measured = true,
  className,
  ...root
}: AppBarProps) {
  return (
    <header
      id={measured ? HEADER_ID : undefined}
      className={cx(
        "sticky top-0 z-20 flex min-h-14 flex-wrap items-center gap-x-2 px-2 py-1",
        app === "driver"
          ? cx("bg-(--yt-app-driver) text-(--yt-on-app)", BAND_RING.app)
          : "border-b-3 border-(--yt-ink) bg-(--yt-app-warehouse) text-(--yt-ink)",
        className,
      )}
      {...rootAttrs(root)}
    >
      {back ? (
        <a
          href={back.href}
          className={cx(BAR_LINK, "min-h-12 min-w-12 flex-none gap-1 font-medium")}
        >
          <span aria-hidden="true">‹</span>
          {back.label}
        </a>
      ) : null}
      <h1 className={cx(TYPE.h3, "min-w-0 p-2 [overflow-wrap:break-word]")}>{title}</h1>
      {end ? <div className="ml-auto flex flex-wrap gap-1">{end}</div> : null}
      {measured ? <HeaderHeight id={HEADER_ID} /> : null}
    </header>
  );
}

// ── Page head, figures (adapters of §2.5.6) ─────────────────────────────────

/**
 * A page's title row: heading, optional explanation, optional actions on the
 * right. The adapter of §2.5.6: it renders the Carreta `PageHead` at the
 * work-tool level (`section` step, no eyebrow, no capitals).
 */
export function PageHeader({
  title,
  children,
  actions,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <PageHead level="tool" title={title} actions={actions}>
      {children}
    </PageHead>
  );
}

/**
 * One number with its label, for the top of a dashboard. The adapter of
 * §2.5.6: it renders a `KeyValue` row (§5.17). A `warning` or `danger` tone,
 * which used to be a coloured border only, puts the value in a stamp with
 * the `!` sign (`Tag` warn or err), so the state is a shape and not colour
 * alone.
 */
export function Stat({
  label,
  value,
  hint,
  tone,
  "data-testid": testId,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "warning" | "danger";
  /** A stable hook for the browser journeys (SISTEMA §20.5). */
  "data-testid"?: string;
}) {
  return (
    <KeyValue
      term={label}
      value={tone ? <Tag tone={tone === "danger" ? "err" : "warn"}>{value}</Tag> : value}
      hint={hint}
      data-testid={testId}
    />
  );
}
