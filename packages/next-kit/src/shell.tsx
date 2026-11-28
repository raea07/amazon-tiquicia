import { type AppId, apps, brand } from "@yuntera/brand";
import { BAND_RING, cx, Lockup, type LockupProps, SkipLink, TYPE } from "@yuntera/ui";
import type { ReactNode } from "react";
import { HeaderHeight } from "./client/measure";
import { ToolFrame } from "./client/tool-frame";
import { HEADER_ID } from "./heads";

export { AppBar, type AppBarProps, BAR_LINK, HEADER_ID, PageHeader, Stat } from "./heads";
export { SystemStories, type SystemStoriesProps } from "./stories/book";
export {
  type CarretaDataTableProps,
  DataTable,
  type DataTableColumn,
  type DataTableProps,
  type DataTableSelection,
  type DataTableSort,
  type LegacyDataTableProps,
  sortChoices,
} from "./table";

/**
 * The frame every back-office app shares today: skip link, a header with the
 * app's lockup, a slot for who is signed in, a row of sections, then the page.
 * Its layout stays until each app moves to `ToolShell` (step 3); the skip
 * link is the Carreta `SkipLink`, and the header's height is measured into
 * `--yt-header-h` so a focused control never hides under it (§2.3).
 *
 * `account` and `nav` usually depend on the signed-in person, so pass them
 * already wrapped in <Suspense>; the frame itself is static.
 *
 * The two words keep today's Spanish defaults; a moved app passes them from
 * its messages (§19.6).
 */
export function AppShell({
  app,
  account,
  nav,
  children,
  skipLabel = "Saltar al contenido",
  navLabel = "Secciones",
}: {
  app: AppId;
  account?: ReactNode;
  nav?: ReactNode;
  children: ReactNode;
  skipLabel?: string;
  navLabel?: string;
}) {
  return (
    <>
      <SkipLink href="#contenido" label={skipLabel} />
      <header id={HEADER_ID} className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="shell flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          {/* §5.22: the interface lockup. Its descriptor follows a real space,
              so at 200 % text it wraps under the wordmark instead of
              widening the page. */}
          <Lockup
            wordmark={brand.slug}
            descriptor={apps[app].descriptor ? apps[app].descriptor.toLowerCase() : null}
            href="/"
            label={apps[app].name}
            className="max-w-full -ml-2"
          />
          <div className="flex min-h-11 items-center gap-3 text-sm">{account}</div>
        </div>
        {nav ? (
          <nav aria-label={navLabel} className="shell overflow-x-auto">
            {nav}
          </nav>
        ) : null}
      </header>
      <HeaderHeight id={HEADER_ID} />
      <main id="contenido" className="flex-1">
        {children}
      </main>
    </>
  );
}

// ── The Carreta frame of the seller centre and the console (§7) ─────────────

export type ToolShellProps = {
  /** vende (cacao) or central (noche). */
  app: "seller" | "ops";
  /** §19.6: «Saltar al contenido». */
  skipLabel: string;
  /** The lockup in the bar (descriptor «vende» or «central»), drawn on the band. */
  lockup: Omit<LockupProps, "onBand">;
  /** Under the lockup: the shop name and «Cambiar de tienda», or the person and their role. */
  who?: ReactNode;
  /** The sections: a `SideNav`. */
  nav: ReactNode;
  /** The end of the side bar: «Su cuenta · Salir». */
  foot?: ReactNode;
  /** The phone bar's button that opens the sections («Secciones»). */
  openLabel: string;
  /** The drawer's «Cerrar». */
  closeLabel: string;
  children: ReactNode;
  /**
   * The story pages only (`/sistema-interno`): drawn inside a page that has
   * its own frame, so there is no second skip link, `main` or measured bar.
   */
  specimen?: boolean;
  /** The phone bar's id; `HEADER_ID` unless a story page shows the frame. */
  headerId?: string;
};

const APP_BAND: Record<ToolShellProps["app"], string> = {
  seller: "bg-(--yt-app-seller)",
  ops: "bg-(--yt-app-ops)",
};

/**
 * The work tools' frame (§7, `consola.html`, `vende-inicio.html`): from 900 px
 * a 248 px side bar in the app's colour with the lockup, who is signed in,
 * the grouped sections and the account at the bottom; under 900 px a top bar
 * in the app's colour with the lockup and «Secciones», which opens the same
 * side bar as a drawer (focus kept inside, Escape closes, focus returned).
 */
export function ToolShell({
  app,
  skipLabel,
  lockup,
  who,
  nav,
  foot,
  openLabel,
  closeLabel,
  children,
  specimen = false,
  headerId = HEADER_ID,
}: ToolShellProps) {
  return (
    <>
      {specimen ? null : <SkipLink href="#contenido" label={skipLabel} />}
      <ToolFrame
        specimen={specimen}
        band={cx(APP_BAND[app], "text-(--yt-on-app)", BAND_RING.app)}
        headerId={headerId}
        openLabel={openLabel}
        closeLabel={closeLabel}
        bar={<Lockup {...lockup} onBand />}
        side={
          <>
            <div className="hidden px-3 min-[900px]:block">
              <Lockup {...lockup} onBand />
            </div>
            {who ? (
              <div className={cx(TYPE.small, "border-b border-(--yt-on-app)/25 px-6 pt-1 pb-3")}>
                {who}
              </div>
            ) : null}
            {nav}
            {foot ? (
              <div className="mt-auto flex flex-wrap items-center gap-x-2 border-t border-(--yt-on-app)/25 px-6 pt-4">
                {foot}
              </div>
            ) : null}
          </>
        }
      >
        {children}
      </ToolFrame>
    </>
  );
}
