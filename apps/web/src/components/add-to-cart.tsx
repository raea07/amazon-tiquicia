"use client";

import { type ActionState, StickyBar } from "@yuntera/next-kit/client";
import { carretaButtonClass, cx, FieldSelect, stepWithWeight } from "@yuntera/ui";
import type { Route } from "next";
import { type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { addToCart } from "@/app/catalogue-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import Link from "@/components/shell/link";

const initial: ActionState = {};

/** The words the purchase forms show, passed by the server page (lib/words.ts). */
export interface AddToCartWords {
  quantity: string;
  addToCart: string;
  addOffer: string;
  adding: string;
  goToCart: string;
}

/**
 * Putting an offer in the cart (T3, SISTEMA.md §8): an ordinary form posting
 * to a Server Action, so it works before (or without) JavaScript; with it,
 * the result appears in place, at the top of the form (§5.26).
 *
 * `box`: the buy box's form, with the quantity and «Agregar al carrito», the
 * page's only primary button. `offer`: one of the other offers, one unit,
 * «Agregar esta oferta al carrito» as an outline button.
 */
export function AddToCart({
  offerId,
  available,
  form = "box",
  formId,
  words,
}: {
  offerId: string;
  available: number;
  form?: "box" | "offer";
  /** The form's id, so the phone's buy bar can send it (`StickyBuy`). */
  formId?: string;
  words: AddToCartWords;
}) {
  const [state, action] = useActionState(addToCart, initial);
  const max = Math.min(available, 10);

  return (
    <form id={formId} action={action} className="flex flex-col gap-3">
      <FormResult state={state} />
      {state.ok ? (
        <Link
          href={"/carrito" as Route}
          className={cx(carretaButtonClass({ kind: "linkButton" }), "self-start")}
        >
          {words.goToCart}
        </Link>
      ) : null}
      <input type="hidden" name="offerId" value={offerId} />
      <input type="hidden" name="intent" value="add" />
      {form === "box" ? (
        <>
          <FieldSelect
            id={`cantidad-${offerId}`}
            name="quantity"
            label={words.quantity}
            defaultValue="1"
            className="max-w-40"
          >
            {Array.from({ length: max }, (_, index) => index + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </FieldSelect>
          <ShopSubmit block pendingLabel={words.adding}>
            {words.addToCart}
          </ShopSubmit>
        </>
      ) : (
        <>
          <input type="hidden" name="quantity" value="1" />
          <ShopSubmit kind="outline" block pendingLabel={words.adding}>
            {words.addOffer}
          </ShopSubmit>
        </>
      )}
    </form>
  );
}

/**
 * The phone's buy bar (T3): once the buy box has scrolled up out of sight,
 * a bar fixed to the bottom shows the price and «Agregar al carrito», which
 * sends the buy box's own form (so the quantity chosen there counts). The
 * bar is next-kit's StickyBar (a 1 px rule on top, its height measured into
 * `--bar-h`, which `scroll-padding-bottom` reads). While it shows, the end
 * of the document (after the footer) is padded by the same height, so the
 * last link of the page can scroll clear of it and nothing focused hides
 * under it (§2.3, WCAG 2.4.11). From 900 px the buy box stays beside the
 * content and there is no bar.
 */
export function StickyBuy({
  boxId,
  formId,
  price,
  label,
  button,
}: {
  boxId: string;
  formId: string;
  /** The price as a figure, drawn by the server page (ShopPrice). */
  price: ReactNode;
  /** The bar's accessible name. */
  label: string;
  button: string;
}) {
  const [shown, setShown] = useState(false);
  const shownRef = useRef(false);
  shownRef.current = shown;

  useEffect(() => {
    const box = document.getElementById(boxId);
    if (!box || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      // Shown only when the box has gone up past the top of the screen.
      setShown(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.bottom < 0));
    });
    observer.observe(box);
    // The observer answers a frame or more after a scroll. When the keyboard
    // moves the focus past the box, the bar is settled at once instead, and a
    // control it would now cover is brought clear of it (WCAG 2.4.11).
    const onFocusIn = (event: FocusEvent) => {
      const show = box.getBoundingClientRect().bottom < 0;
      if (show !== shownRef.current) flushSync(() => setShown(show));
      const focused = event.target;
      const bar = document.getElementById(`${boxId}-bar`);
      if (!show || !bar || !(focused instanceof Element) || bar.contains(focused)) return;
      const barTop = bar.getBoundingClientRect().top;
      if (focused.getBoundingClientRect().bottom > barTop) {
        focused.scrollIntoView({ block: "nearest" });
      }
    };
    document.addEventListener("focusin", onFocusIn);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [boxId]);

  useEffect(() => {
    if (!shown) return;
    // The page's real end (the body, after the footer) makes room for the bar.
    const body = document.body;
    body.style.setProperty("padding-bottom", "var(--bar-h, 0px)");
    return () => {
      body.style.removeProperty("padding-bottom");
    };
  }, [shown]);

  return (
    <section
      id={`${boxId}-bar`}
      aria-label={label}
      hidden={!shown}
      className="fixed inset-x-0 bottom-0 z-20 bg-(--yt-page) desk:hidden"
    >
      {/* Mounted only while shown, so it measures --bar-h then and clears it on hiding. */}
      {shown ? (
        <StickyBar className="shell justify-between">
          <span className="shrink-0">{price}</span>
          <button
            type="submit"
            form={formId}
            className={cx(carretaButtonClass({ kind: "primary" }), "flex-1")}
          >
            <span className={stepWithWeight("button", "font-semibold")}>{button}</span>
          </button>
        </StickyBar>
      ) : null}
    </section>
  );
}
