"use client";

import { carretaButtonClass, cx } from "@yuntera/ui";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { HeaderHeight } from "./measure";

/**
 * The moving part of `ToolShell` (§7): one side bar that is a column from
 * 900 px and a drawer under it. The drawer keeps focus inside (the rest of
 * the page is inert while it is open), Escape closes it, and focus goes back
 * to «Secciones». Choosing a section closes it.
 */
export function ToolFrame({
  band,
  headerId,
  openLabel,
  closeLabel,
  bar,
  side,
  children,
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
}) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const sideId = useId();
  const pathname = usePathname();

  // A chosen section closes the drawer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the address changes.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener.current?.focus();
    };
  }, [open]);

  return (
    <div className="min-[900px]:grid min-[900px]:min-h-dvh min-[900px]:grid-cols-[248px_minmax(0,1fr)]">
      <div
        id={headerId}
        inert={open}
        className={cx(
          "sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 py-1 pr-2 pl-4 min-[900px]:hidden",
          band,
        )}
      >
        {bar}
        <button
          ref={opener}
          type="button"
          className={carretaButtonClass({ kind: "ghostBand", size: "sm" })}
          aria-expanded={open}
          aria-controls={sideId}
          onClick={() => setOpen(true)}
        >
          {openLabel}
        </button>
      </div>
      <HeaderHeight id={headerId} />
      <div
        id={sideId}
        // While open on a phone it is a modal drawer (§5.19).
        {...(open ? { role: "dialog", "aria-modal": true, "aria-label": openLabel } : {})}
        className={cx(
          "flex-col pt-4 pb-6",
          band,
          open
            ? "fixed inset-y-0 left-0 z-50 flex w-[min(320px,calc(100%-56px))] overflow-auto rounded-r-(--yt-radius-overlay) shadow-(--yt-elevation-overlay)"
            : "hidden",
          "min-[900px]:static min-[900px]:z-auto min-[900px]:flex min-[900px]:w-auto min-[900px]:rounded-none min-[900px]:shadow-none",
        )}
      >
        {open ? (
          <button
            ref={close}
            type="button"
            className={carretaButtonClass({
              kind: "ghostBand",
              size: "sm",
              className: "mx-4 mb-2 self-start min-[900px]:hidden",
            })}
            onClick={() => setOpen(false)}
          >
            {closeLabel}
          </button>
        ) : null}
        {side}
      </div>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[rgba(30,26,22,.55)] min-[900px]:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <main
        id="contenido"
        inert={open}
        className="min-w-0 px-4 pt-3 pb-12 min-[900px]:px-8 min-[900px]:pt-6"
      >
        {children}
      </main>
    </div>
  );
}
