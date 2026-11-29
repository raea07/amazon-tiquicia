"use server";

/**
 * What a shopper changes in the cart and at checkout, as Server Actions:
 * a cart line's quantity and placing the order. Owned by the purchase pages
 * (the catalogue's, the account's, the address's and the order page's actions
 * are in their own files beside this one).
 *
 * Each action re-reads the session itself rather than trusting the page that
 * rendered the form, validates its input, and calls the API. Authorization
 * proper happens in the database; these checks exist to give a good message
 * and a sensible redirect. Errors come back as text safe to show the user,
 * in the language of the page that sent the form.
 */

import { ApiError } from "@yuntera/db";
import { localePath } from "@yuntera/i18n";
import { tagsForOffers } from "@yuntera/next-kit/cache-tags";
import type { ActionState } from "@yuntera/next-kit/server";
import type { Route } from "next";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MAX_UNITS_PER_LINE, readCart, writeCart } from "@/lib/cart";
import { clearRemovedLine, describeCartProblem, writeRemovedLine } from "@/lib/cart-problems";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

export async function updateCartLine(formData: FormData): Promise<void> {
  const parsed = z
    .object({ offerId: z.uuid(), quantity: z.coerce.number().int().min(0).max(MAX_UNITS_PER_LINE) })
    .safeParse({ offerId: formData.get("offerId"), quantity: formData.get("quantity") });
  if (!parsed.success) return;

  const cart = await readCart();
  const index = cart.findIndex((line) => line.offerId === parsed.data.offerId);
  if (parsed.data.quantity === 0) {
    await writeCart(cart.filter((line) => line.offerId !== parsed.data.offerId));
    // §5.28: removed at once, and the cart offers «Deshacer» (undoCartRemoval).
    const removed = cart[index];
    if (removed) await writeRemovedLine({ ...removed, index });
  } else {
    await writeCart(
      cart.map((line) =>
        line.offerId === parsed.data.offerId ? { ...line, quantity: parsed.data.quantity } : line,
      ),
    );
  }
  // The cart page behind the form shows the new quantity, total and date.
  refresh();
}

// Each field's failure is mapped to a word of the page's language in
// placeOrder; zod's own messages are never shown.
const orderSchema = z.object({
  addressId: z.uuid(),
  paymentMethod: z.enum(["sinpe_movil", "card", "cash_on_delivery"]),
  // Generated when the checkout page was rendered: a double click or a retry
  // after a timeout resends the same key and gets the same order back.
  idempotencyKey: z.string().min(8).max(80),
  expectedTotalMinor: z.coerce.number().int().positive(),
});

export async function placeOrder(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const locale = await actionLocale();
  if (!(await getViewer())) redirect(signInUrl("/pagar", locale));
  const words = wordsFor(locale).purchase.actions;

  const parsed = orderSchema.safeParse({
    addressId: formData.get("addressId"),
    paymentMethod: formData.get("paymentMethod"),
    idempotencyKey: formData.get("idempotencyKey"),
    expectedTotalMinor: formData.get("expectedTotalMinor"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    // §5.4, §10.2: a missing choice is shown at its group and in the error summary.
    if (field === "addressId") return { error: words.chooseAddress, data: { field } };
    if (field === "paymentMethod") return { error: words.choosePayment, data: { field } };
    return { error: words.pageExpired };
  }

  const cart = await readCart();
  if (cart.length === 0) return { error: words.cartEmpty };

  let orderNumber: string;
  try {
    const api = await sessionApi();
    const order = await api.placeOrder({ items: cart, ...parsed.data });
    orderNumber = order.order_number;
  } catch (error) {
    // Which product ran out, and what to do, rather than "one of the products".
    if (
      error instanceof ApiError &&
      (error.code === "insufficient_stock" || error.code === "offer_unavailable")
    ) {
      const named = await describeCartProblem(cart, locale);
      if (named) return { error: named };
    }
    return { error: actionMessage(locale, error) };
  }

  await writeCart([]);
  // Nothing removed earlier comes back into an empty cart after an order.
  await clearRemovedLine();
  // Stock changed for the offers bought: those product pages, nothing else
  // (WEB-3: an action any shopper can repeat must not empty the whole cache).
  for (const tag of tagsForOffers(cart.map((line) => line.offerId))) updateTag(tag);
  redirect(localePath(locale, `/pedidos/${orderNumber}?nuevo=1`) as Route);
}
