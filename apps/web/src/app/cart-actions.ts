"use server";

/**
 * A cart line whose offer can no longer be bought (sold out, paused, its shop
 * no longer selling) swapped for another shop's offer of the same variant,
 * the one the cart page proposed. The cookie holds only offer ids and
 * quantities, so this changes the id and keeps the quantity; prices and
 * stock are read fresh when the cart is shown and again when the order is
 * placed, so the swap cannot change what anything costs.
 */

import { refresh } from "next/cache";
import { z } from "zod";
import { MAX_LINES, MAX_UNITS_PER_LINE, readCart, writeCart } from "@/lib/cart";
import { clearRemovedLine, readRemovedLine } from "@/lib/cart-problems";

const swapSchema = z.object({ from: z.uuid(), to: z.uuid() });

export async function swapCartOffer(formData: FormData): Promise<void> {
  const parsed = swapSchema.safeParse({ from: formData.get("from"), to: formData.get("to") });
  if (!parsed.success || parsed.data.from === parsed.data.to) return;
  const { from, to } = parsed.data;

  const cart = await readCart();
  const line = cart.find((item) => item.offerId === from);
  if (!line) return;
  const existing = cart.find((item) => item.offerId === to);
  // The other shop's offer already in the cart: the two lines become one.
  const next = existing
    ? cart
        .filter((item) => item.offerId !== from)
        .map((item) =>
          item.offerId === to
            ? { ...item, quantity: Math.min(item.quantity + line.quantity, MAX_UNITS_PER_LINE) }
            : item,
        )
    : cart.map((item) => (item.offerId === from ? { ...item, offerId: to } : item));
  await writeCart(next);
  // The cart page behind the form names the new shop, price and date.
  refresh();
}

/**
 * «Deshacer» after «Quitar» (§5.28): the line removed last comes back with
 * its quantity, in its place. What comes back is read from the shopper's own
 * cookie, not from the form, so the button cannot add anything else. A line
 * that is already back in the cart (added again from its product page) is
 * left as it is.
 */
export async function undoCartRemoval(): Promise<void> {
  const removed = await readRemovedLine();
  await clearRemovedLine();
  if (!removed) return;
  const cart = await readCart();
  if (cart.length < MAX_LINES && !cart.some((item) => item.offerId === removed.offerId)) {
    const next = [...cart];
    next.splice(Math.min(removed.index, next.length), 0, {
      offerId: removed.offerId,
      quantity: removed.quantity,
    });
    await writeCart(next);
  }
  // The cart page behind the button shows the line again, with the total and date.
  refresh();
}
