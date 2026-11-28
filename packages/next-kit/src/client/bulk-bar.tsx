"use client";

import { BAND_RING, cx, type RootProps, rootAttrs, TYPE } from "@yuntera/ui";
import { type ReactNode, useEffect, useRef, useState } from "react";

export type BulkBarProps = RootProps & {
  /** The `name` of the table's checkboxes (DataTable `selectable.name`). */
  name: string;
  /** The id of the form the boxes belong to; by default the bar's own form. */
  form?: string;
  /** §5.14: «{n} pedido elegido» and «{n} pedidos elegidos»; «{n}» becomes the count (words from the app). */
  chosen: { one: string; many: string };
  /** «Quitar la selección». */
  clearLabel: string;
  /** The actions: on-band and ghost-band `CarretaButton`s (submit buttons of the bulk form). */
  children: ReactNode;
};

/**
 * The bulk bar of §5.14, the table's one client island: it counts the ticked
 * boxes and shows itself when one row or more is chosen. The boxes are plain
 * `<input type="checkbox">` inside the bulk `<form>`, so the Server Action
 * reads them with or without JavaScript; without JavaScript the bar stays
 * visible with its actions.
 */
export function BulkBar({
  name,
  form,
  chosen,
  clearLabel,
  children,
  className,
  ...root
}: BulkBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const owner: HTMLFormElement | null = form
      ? (document.getElementById(form) as HTMLFormElement | null)
      : (bar.current?.closest("form") ?? null);
    if (!owner) return;
    const boxes = () =>
      [...owner.elements].filter(
        (el): el is HTMLInputElement =>
          el instanceof HTMLInputElement && el.type === "checkbox" && el.name === name,
      );
    const recount = () => setCount(boxes().filter((box) => box.checked).length);
    recount();
    owner.addEventListener("change", recount);
    owner.addEventListener("reset", () => setTimeout(recount));
    return () => owner.removeEventListener("change", recount);
  }, [name, form]);

  const clear = () => {
    const owner = form
      ? (document.getElementById(form) as HTMLFormElement | null)
      : (bar.current?.closest("form") ?? null);
    if (!owner) return;
    for (const el of owner.elements) {
      if (el instanceof HTMLInputElement && el.type === "checkbox" && el.name === name) {
        el.checked = false;
      }
    }
    setCount(0);
  };

  // Before the script runs (count null) the bar is shown, so it works without it.
  const hidden = count === 0;
  return (
    <div
      ref={bar}
      hidden={hidden}
      className={cx(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-(--yt-radius-control) bg-(--yt-app-ops) px-3 py-2 text-(--yt-on-app)",
        BAND_RING.app,
        className,
      )}
      {...rootAttrs(root)}
    >
      <p role="status" className={cx(TYPE.label)}>
        {count === null
          ? null
          : (count === 1 ? chosen.one : chosen.many).replace("{n}", String(count))}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
      <button
        type="button"
        onClick={clear}
        className={cx(
          "ml-auto inline-flex min-h-11 min-w-11 items-center px-1 text-(--yt-on-app) underline underline-offset-3",
          TYPE.label,
          "font-medium",
          "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-(--yt-ring)",
        )}
      >
        {clearLabel}
      </button>
    </div>
  );
}
