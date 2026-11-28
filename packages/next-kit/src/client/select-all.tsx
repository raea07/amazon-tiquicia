"use client";

import { useEffect, useRef } from "react";

/**
 * The head's box of a selectable table («Elegir todos», `consola.html`): it
 * ticks or clears every row's box of the same `name` in the same form, and
 * shows itself half-ticked when only some are. It posts nothing (no `name`).
 * It tells the form, so the bulk bar counts again (§5.14).
 */
export function SelectAll({
  name,
  form,
  label,
  cellClass,
  boxClass,
  visibleLabel,
}: {
  /** The rows' boxes' `name`. */
  name: string;
  /** The id of the bulk form when the table is not inside it. */
  form?: string;
  /** «Elegir todos». */
  label: string;
  cellClass: string;
  boxClass: string;
  /**
   * The card layout has no head, so there the box stands above the cards
   * with its words beside it, visible.
   */
  visibleLabel?: string;
}) {
  const box = useRef<HTMLInputElement>(null);

  const owner = (): HTMLFormElement | null =>
    form
      ? (document.getElementById(form) as HTMLFormElement | null)
      : (box.current?.closest("form") ?? null);
  const rows = (from: HTMLFormElement) =>
    [...from.elements].filter(
      (el): el is HTMLInputElement =>
        el instanceof HTMLInputElement &&
        el.type === "checkbox" &&
        el.name === name &&
        el !== box.current,
    );

  // biome-ignore lint/correctness/useExhaustiveDependencies: owner and rows read only name and form.
  useEffect(() => {
    const from = owner();
    const self = box.current;
    if (!from || !self) return;
    const sync = () => {
      const all = rows(from);
      const ticked = all.filter((el) => el.checked).length;
      self.checked = all.length > 0 && ticked === all.length;
      self.indeterminate = ticked > 0 && ticked < all.length;
    };
    const onReset = () => setTimeout(sync);
    sync();
    from.addEventListener("change", sync);
    from.addEventListener("reset", onReset);
    return () => {
      from.removeEventListener("change", sync);
      from.removeEventListener("reset", onReset);
    };
  }, [name, form]);

  return (
    <label className={cellClass}>
      <input
        ref={box}
        type="checkbox"
        // Outside the bulk form when the table names one, so it is never posted.
        form={form}
        className={boxClass}
        onChange={(event) => {
          const from = owner();
          if (!from) return;
          for (const el of rows(from)) el.checked = event.currentTarget.checked;
          // The form's listeners (the bulk bar) count again; this box's own
          // change event already bubbled before the rows changed.
          from.dispatchEvent(new Event("change", { bubbles: true }));
        }}
      />
      {visibleLabel ? <span>{visibleLabel}</span> : <span className="sr-only">{label}</span>}
    </label>
  );
}
