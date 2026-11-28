"use client";

import { carretaButtonClass, cx } from "@yuntera/ui";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { HeaderHeight } from "./measure";

/** Where the side bar stops being a drawer and becomes a column (§7). */
const COLUMN_FROM = "(min-width: 900px)";

/**
 * The moving part of `ToolShell` (§7): a side bar that is a column from
 * 900 px, and under it the same sections in a drawer. The drawer is a native
 * `<dialog>` opened with `showModal()`, so everything else on the page,
 * the skip link included, is inert while it is open; Escape closes it, and
 * focus goes back to «Secciones». Choosing a section closes it, and so does
 * the screen growing to 900 px.
 */
export function ToolFrame({
  band,
  headerId,
  openLabel,
  closeLabel,
  bar,
  side,
  children,
  specimen = false,
}: {
  /** The band classes of the app colour (background, text, ring). */
  band: string;
  /** The phone bar's id, measured into `--yt-header-h`. */
  headerId: string;
  openLabel: string;
  closeLabel: string;
  bar: ReactNode;
  side: ReactNode;
  children: ReactNode;
  /**
   * The story pages only: drawn inside a page that already has its frame, so
   * the content is a plain block (no second `main`), the bar does not stick
   * and nothing is measured.
   */
  specimen?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const drawerId = useId();
  const pathname = usePathname();

  // A chosen section closes the drawer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the address changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const element = drawer.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      close.current?.focus();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  // Focus goes back to «Secciones», also when the browser closed the drawer.
  useEffect(() => {
    const element = drawer.current;
    if (!element) return;
    const restore = () => {
      setOpen(false);
      if (opener.current?.isConnected) opener.current.focus();
    };
    element.addEventListener("close", restore);
    return () => element.removeEventListener("close", restore);
  }, []);

  // From 900 px the sections are the column again: the drawer closes.
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia(COLUMN_FROM);
    const onChange = () => {
      if (query.matches) setOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [open]);

  const Content = specimen ? "div" : "main";
  return (
    <div
      className={cx(
        "min-[900px]:grid min-[900px]:grid-cols-[248px_minmax(0,1fr)]",
        specimen ? "min-[900px]:min-h-[480px]" : "min-[900px]:min-h-dvh",
      )}
    >
      <div
        id={headerId}
        className={cx(
          "flex min-h-14 flex-wrap items-center justify-between gap-2 py-1 pr-2 pl-4 min-[900px]:hidden",
          specimen ? null : "sticky top-0 z-20",
          band,
        )}
      >
        {bar}
        <button
          ref={opener}
          type="button"
          className={carretaButtonClass({ kind: "ghostBand", size: "sm" })}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={drawerId}
          onClick={() => setOpen(true)}
        >
          {openLabel}
        </button>
      </div>
      {specimen ? null : <HeaderHeight id={headerId} />}
      <div className={cx("hidden flex-col pt-4 pb-6 min-[900px]:flex", band)}>{side}</div>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click is on the scrim; Escape closes it through the cancel event. */}
      <dialog
        ref={drawer}
        id={drawerId}
        aria-label={openLabel}
        // Escape: the state closes it, so React and the element agree.
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        // A tap on the scrim (the dialog element itself, outside its box) closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className={cx(
          "my-0 mr-auto ml-0 h-dvh max-h-none w-[min(320px,calc(100%-56px))] max-w-none flex-col overflow-auto border-0 p-0 pt-4 pb-6 open:flex",
          "rounded-r-(--yt-radius-overlay) shadow-(--yt-elevation-overlay) backdrop:bg-[rgba(30,26,22,.55)]",
          band,
        )}
      >
        {open ? (
          <>
            <button
              ref={close}
              type="button"
              className={carretaButtonClass({
                kind: "ghostBand",
                size: "sm",
                className: "mx-4 mb-2 self-start",
              })}
              onClick={() => setOpen(false)}
            >
              {closeLabel}
            </button>
            {side}
          </>
        ) : null}
      </dialog>
      <Content
        id={specimen ? undefined : "contenido"}
        className="min-w-0 px-4 pt-3 pb-12 min-[900px]:px-8 min-[900px]:pt-6"
      >
        {children}
      </Content>
    </div>
  );
}
