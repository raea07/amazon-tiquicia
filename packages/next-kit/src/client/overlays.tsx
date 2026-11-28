"use client";

/**
 * The overlays of SISTEMA.md §5.19: dialog, sheet (from the bottom on a
 * phone), drawer (from the side) and menu. 10 px corners on the open side,
 * the overlay shadow, a 55 % noche scrim, a «Cerrar» button with its word.
 *
 * Dialog, sheet and drawer are the native `<dialog>` opened with
 * `showModal()`: the browser keeps focus inside (the rest of the page is
 * inert) and Escape closes it; focus goes back to the control that opened
 * it. Every word is a prop (§19.6).
 */

import {
  type ButtonKind,
  CarretaButton,
  type CarretaButtonSize,
  cx,
  FieldTextArea,
  FOCUS_RING,
  FOCUS_RING_INSET,
  type RootProps,
  rootAttrs,
  TYPE,
} from "@yuntera/ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

export type OverlayForm = "dialog" | "sheet" | "drawer";

export const OVERLAY_FORMS: readonly OverlayForm[] = ["dialog", "sheet", "drawer"];

const FORM_CLASS: Record<OverlayForm, string> = {
  dialog: "m-auto w-[calc(100%-32px)] max-w-[480px] rounded-(--yt-radius-overlay)",
  sheet: "mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-[640px] rounded-t-(--yt-radius-overlay)",
  drawer:
    "my-0 mr-auto ml-0 h-dvh max-h-none w-[min(320px,calc(100%-56px))] rounded-r-(--yt-radius-overlay)",
};

export type OverlayProps = RootProps & {
  /** Whether it is open. The caller keeps the state (or uses `OverlayTrigger`). */
  open: boolean;
  /** Called on «Cerrar», on Escape and on a tap on the scrim. */
  onClose: () => void;
  form: OverlayForm;
  /** The overlay's heading (its accessible name). */
  title: string;
  /** §5.19: «Cerrar». */
  closeLabel: string;
  children: ReactNode;
  /** Buttons at the end, right-aligned; they wrap on a phone. */
  actions?: ReactNode;
};

/** A dialog, sheet or drawer (§5.19). */
export function Overlay({
  open,
  onClose,
  form,
  title,
  closeLabel,
  children,
  actions,
  className,
  ...root
}: OverlayProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      opener.current = document.activeElement;
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  // Focus goes back to what opened it, also when the browser closed it.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const restore = () => {
      const target = opener.current;
      if (target instanceof HTMLElement && target.isConnected) target.focus();
    };
    element.addEventListener("close", restore);
    return () => element.removeEventListener("close", restore);
  }, []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click is on the scrim; Escape closes it through the cancel event.
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      data-form={form}
      // Escape: the state closes it, so React and the element agree.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A tap on the scrim (the dialog element itself, outside its box) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cx(
        "border-0 bg-(--yt-page) p-0 text-(--yt-ink) shadow-(--yt-elevation-overlay) backdrop:bg-[rgba(30,26,22,.55)]",
        FORM_CLASS[form],
        className,
      )}
      {...rootAttrs(root)}
    >
      <div className="flex flex-col gap-3 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2
            id={titleId}
            className={cx(TYPE.section, "min-w-0 flex-[1_1_12em] [overflow-wrap:break-word]")}
          >
            {title}
          </h2>
          <CarretaButton kind="outline" size="sm" onClick={onClose}>
            {closeLabel}
          </CarretaButton>
        </div>
        <div className={cx(TYPE.body, "flex flex-col gap-3")}>{children}</div>
        {actions ? <div className="flex flex-wrap justify-end gap-2">{actions}</div> : null}
      </div>
    </dialog>
  );
}

export type OverlayTriggerProps = Omit<OverlayProps, "open" | "onClose"> & {
  /** The button that opens it: its words and kind. */
  trigger: { label: string; kind?: ButtonKind; size?: CarretaButtonSize; "data-testid"?: string };
};

/** A button and the overlay it opens, with the open state kept inside. */
export function OverlayTrigger({ trigger, ...overlay }: OverlayTriggerProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CarretaButton
        kind={trigger.kind ?? "outline"}
        size={trigger.size}
        aria-haspopup="dialog"
        data-testid={trigger["data-testid"]}
        onClick={() => setOpen(true)}
      >
        {trigger.label}
      </CarretaButton>
      <Overlay {...overlay} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** A dialog with its trigger (§5.19). */
export function Dialog(props: Omit<OverlayTriggerProps, "form">) {
  return <OverlayTrigger {...props} form="dialog" />;
}

/** A sheet with its trigger: from the bottom (§5.19). */
export function Sheet(props: Omit<OverlayTriggerProps, "form">) {
  return <OverlayTrigger {...props} form="sheet" />;
}

/** A drawer with its trigger: from the side (§5.19). */
export function Drawer(props: Omit<OverlayTriggerProps, "form">) {
  return <OverlayTrigger {...props} form="drawer" />;
}

// ── The confirmation dialog (§5.19, `confirmar.html`) ───────────────────────

export type ConfirmDialogProps = {
  /** The button that opens it: «Cancelar el pedido YT-100018». */
  trigger: { label: string; kind: "outline" | "danger"; "data-testid"?: string };
  /** The question: «¿Cancelar el pedido YT-100018?». */
  title: string;
  /** The consequence in one sentence, with the amount. */
  sentence: ReactNode;
  /** The reason field: optional for the shopper, required (and sent to the shopper) for staff. */
  reason?: { name: string; label: string; hint?: string; required: boolean; optionalMark?: string };
  /** «No, mantener el pedido» (outline; closes). */
  keepLabel: string;
  /** The final button, repeating the action. */
  confirmLabel: string;
  /** primary for the shopper, danger for staff. */
  confirmKind: "primary" | "danger";
  /** The words of the final button while it is sent («Cancelando…»). */
  pendingLabel?: string;
  /** The Server Action (or address) the final button sends to. */
  action: string | ((formData: FormData) => void | Promise<void>);
  /** Hidden fields that say what is being confirmed. */
  children?: ReactNode;
  /** «Cerrar». */
  closeLabel: string;
};

/** The confirmation of an action that cannot be undone (§5.19, §5.28). */
export function ConfirmDialog({
  trigger,
  title,
  sentence,
  reason,
  keepLabel,
  confirmLabel,
  confirmKind,
  pendingLabel,
  action,
  children,
  closeLabel,
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const reasonId = useId();
  return (
    <>
      <CarretaButton
        kind={trigger.kind}
        aria-haspopup="dialog"
        data-testid={trigger["data-testid"]}
        onClick={() => setOpen(true)}
      >
        {trigger.label}
      </CarretaButton>
      <Overlay
        form="dialog"
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        closeLabel={closeLabel}
      >
        <form action={action} onSubmit={() => setSending(true)} className="flex flex-col gap-4">
          {children}
          <p>{sentence}</p>
          {reason ? (
            <FieldTextArea
              id={reasonId}
              name={reason.name}
              label={reason.label}
              hint={reason.hint}
              optionalMark={reason.required ? undefined : reason.optionalMark}
              rows={3}
            />
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <CarretaButton kind="outline" onClick={() => setOpen(false)}>
              {keepLabel}
            </CarretaButton>
            <CarretaButton
              type="submit"
              kind={confirmKind}
              loading={sending ? pendingLabel : undefined}
              disabled={sending}
            >
              {confirmLabel}
            </CarretaButton>
          </div>
        </form>
      </Overlay>
    </>
  );
}

// ── Menu (§5.19) ────────────────────────────────────────────────────────────

export interface MenuItem {
  key: string;
  label: string;
  /** A link… */
  href?: string;
  /** …or an action. */
  onSelect?: () => void;
}

export type MenuProps = RootProps & {
  /** The button's words («Más acciones»). */
  label: string;
  items: readonly MenuItem[];
};

const MENU_ITEM = cx(
  "flex min-h-11 w-full items-center px-4 text-left text-(--yt-ink) underline-offset-3 hover:underline",
  FOCUS_RING_INSET,
);

/**
 * A short list of actions under a button. A disclosure, not an ARIA menu:
 * Tab moves through the items, Escape closes and gives focus back, a click
 * outside closes it.
 */
export function Menu({ label, items, className, ...root }: MenuProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={box} className={cx("relative inline-block", className)} {...rootAttrs(root)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((was) => !was)}
        className={cx(
          "inline-flex min-h-11 min-w-11 items-center gap-2 rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) px-4 text-(--yt-ink) hover:border-(--yt-ink)",
          TYPE.label,
          FOCUS_RING,
        )}
      >
        {label}
        <span aria-hidden="true">▾</span>
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute right-0 z-40 mt-1 min-w-48 rounded-(--yt-radius-overlay) bg-(--yt-page) py-2 shadow-(--yt-elevation-overlay)"
      >
        {items.map((item) => (
          <li key={item.key}>
            {item.href ? (
              <a href={item.href} className={MENU_ITEM}>
                {item.label}
              </a>
            ) : (
              <button
                type="button"
                className={MENU_ITEM}
                onClick={() => {
                  item.onSelect?.();
                  setOpen(false);
                  button.current?.focus();
                }}
              >
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
