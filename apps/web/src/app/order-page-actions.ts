"use server";

/**
 * What a shopper does on one of their orders, as Server Actions: the sandbox
 * payment, cancelling, a review and a return. Owned by the order pages. Each
 * action re-reads the session itself, validates its input, calls the API and
 * redraws the order page (refresh) when the order changed. Every word comes
 * from the shop's messages in the language of the page that posted.
 */

import { tagsForProducts } from "@yuntera/next-kit/cache-tags";
import { type ActionState, isRedirect, typed } from "@yuntera/next-kit/server";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { returnRequested } from "@/components/orders/core-words";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

const ORDER_NUMBER = /^YT-\d{4,12}$/;

/** Runs an order action for the signed-in shopper and reports the outcome as form state. */
async function orderAction(
  orderNumber: string,
  run: (api: Awaited<ReturnType<typeof sessionApi>>) => Promise<string>,
): Promise<ActionState> {
  const locale = await actionLocale();
  const back = ORDER_NUMBER.test(orderNumber) ? `/pedidos/${orderNumber}` : "/pedidos";
  if (!(await getViewer())) redirect(signInUrl(back, locale));
  try {
    const ok = await run(await sessionApi());
    refresh(); // the page behind the form shows the order: redraw it with the new state
    return { ok };
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: actionMessage(locale, error) };
  }
}

const orderFields = z.object({ orderId: z.uuid(), orderNumber: z.string().regex(ORDER_NUMBER) });

export async function simulatePayment(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const words = wordsFor(locale).orders;
  const fields = orderFields.safeParse({
    orderId: formData.get("orderId"),
    orderNumber: formData.get("orderNumber"),
  });
  if (!fields.success) return { error: words.payment.errors.order };
  return orderAction(fields.data.orderNumber, async (api) => {
    await api.confirmSandboxPayment(fields.data.orderId);
    return words.payment.simulated;
  });
}

export async function cancelOrder(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const words = wordsFor(await actionLocale()).orders;
  const fields = orderFields.safeParse({
    orderId: formData.get("orderId"),
    orderNumber: formData.get("orderNumber"),
  });
  if (!fields.success) return { error: words.payment.errors.order };
  const state = await orderAction(fields.data.orderNumber, async (api) => {
    // The fixed reason the order page reads back (core CANCEL_REASON.shopper).
    const result = await api.cancelOrder(fields.data.orderId, "Cancelado por el cliente");
    return result.status === "refunded" ? words.cancel.doneRefund : words.cancel.doneNothing;
  });
  if (state.ok) await forgetProductsOf(fields.data.orderNumber);
  return state;
}

/**
 * The stock or the reviews of an order's products changed: drop those
 * product pages only (WEB-3). Best effort: they refresh within the minute anyway.
 */
async function forgetProductsOf(orderNumber: string, itemId?: string): Promise<void> {
  try {
    const order = await (await sessionApi()).getOrder(orderNumber);
    const items = itemId ? order.items.filter((item) => item.id === itemId) : order.items;
    for (const tag of tagsForProducts(items.map((item) => item.product_slug))) updateTag(tag);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
  }
}

export async function submitReview(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const words = wordsFor(await actionLocale()).orders;
  const values = typed(formData, "rating", "body");
  const parsed = z
    .object({
      orderItemId: z.uuid(),
      orderNumber: z.string().regex(ORDER_NUMBER),
      rating: z.coerce.number().int().min(1).max(5),
      body: z.string().trim().max(4000).optional(),
    })
    .safeParse({
      orderItemId: formData.get("orderItemId"),
      orderNumber: formData.get("orderNumber"),
      rating: formData.get("rating"),
      body: formData.get("body") ?? undefined,
    });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return {
      error:
        field === "body"
          ? words.review.errors.body
          : field === "rating"
            ? words.review.errors.rating
            : words.payment.errors.order,
      values,
    };
  }

  const { orderNumber, ...review } = parsed.data;
  const state = await orderAction(orderNumber, async (api) => {
    await api.submitReview({ ...review, body: review.body || null });
    return words.review.done;
  });
  if (state.ok) await forgetProductsOf(orderNumber, review.orderItemId);
  return state.error ? { ...state, values } : state;
}

export async function requestReturn(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const words = wordsFor(await actionLocale()).orders;
  const values = typed(formData, "kind", "quantity", "reason");
  const parsed = z
    .object({
      orderItemId: z.uuid(),
      orderNumber: z.string().regex(ORDER_NUMBER),
      kind: z.enum(["withdrawal", "warranty", "damaged", "wrong_item"]),
      quantity: z.coerce.number().int().min(1),
      reason: z.string().trim().max(2000).optional(),
    })
    .safeParse({
      orderItemId: formData.get("orderItemId"),
      orderNumber: formData.get("orderNumber"),
      kind: formData.get("kind"),
      quantity: formData.get("quantity") ?? 1,
      reason: formData.get("reason") ?? undefined,
    });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const error =
      field === "kind" || field === "quantity" || field === "reason"
        ? words.returns.errors[field]
        : words.payment.errors.order;
    return { error, values };
  }

  const { orderNumber, ...request } = parsed.data;
  const state = await orderAction(orderNumber, async (api) => {
    await api.requestReturn({ ...request, reason: request.reason || null });
    return request.kind === "withdrawal"
      ? words.returns.withdrawalDone
      : returnRequested(words, request.kind);
  });
  return state.error ? { ...state, values } : state;
}
