"use server";

/**
 * What a shopper does on one of their orders, as Server Actions: the sandbox
 * payment, cancelling, a review and a return. Owned by the order pages. Each
 * action re-reads the session itself, validates its input, calls the API and
 * redraws the order page (refresh) when the order changed.
 */

import { returnRequestedText } from "@yuntera/core";
import { tagsForProducts } from "@yuntera/next-kit/cache-tags";
import {
  type ActionState,
  GENERIC_ERROR,
  isRedirect,
  messageOf,
  typed,
} from "@yuntera/next-kit/server";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale } from "@/lib/words";

const GENERIC = GENERIC_ERROR;

/** Runs an order action for the signed-in shopper and reports the outcome as form state. */
async function orderAction(
  orderNumber: string,
  run: (api: Awaited<ReturnType<typeof sessionApi>>) => Promise<string>,
): Promise<ActionState> {
  if (!(await getViewer())) redirect(signInUrl(`/pedidos/${orderNumber}`, await actionLocale()));
  try {
    const ok = await run(await sessionApi());
    refresh(); // the page behind the form shows the order: redraw it with the new state
    return { ok };
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: messageOf(error) };
  }
}

export async function simulatePayment(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const orderId = z.uuid().safeParse(formData.get("orderId"));
  if (!orderId.success) return { error: GENERIC };
  return orderAction(orderNumber, async (api) => {
    await api.confirmSandboxPayment(orderId.data);
    return "Pago de prueba registrado. Ya estamos preparando su pedido.";
  });
}

export async function cancelOrder(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const orderId = z.uuid().safeParse(formData.get("orderId"));
  if (!orderId.success) return { error: GENERIC };
  const state = await orderAction(orderNumber, async (api) => {
    const result = await api.cancelOrder(orderId.data, "Cancelado por el cliente");
    return result.status === "refunded"
      ? "Pedido cancelado. El reembolso va por el mismo medio con el que usted pagó."
      : "Pedido cancelado. No se le cobró nada.";
  });
  if (state.ok) await forgetProductsOf(orderNumber);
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
  const parsed = z
    .object({
      orderItemId: z.uuid(),
      rating: z.coerce.number().int().min(1, "Elija de 1 a 5 estrellas.").max(5),
      body: z.string().trim().max(4000).optional(),
    })
    .safeParse({
      orderItemId: formData.get("orderItemId"),
      rating: formData.get("rating"),
      body: formData.get("body") ?? undefined,
    });
  const values = typed(formData, "rating", "body");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? GENERIC, values };

  const orderNumber = String(formData.get("orderNumber") ?? "");
  const state = await orderAction(orderNumber, async (api) => {
    await api.submitReview({ ...parsed.data, body: parsed.data.body || null });
    return "Gracias por su reseña. Ya está publicada.";
  });
  if (state.ok) await forgetProductsOf(orderNumber, parsed.data.orderItemId);
  return state.error ? { ...state, values } : state;
}

export async function requestReturn(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = z
    .object({
      orderItemId: z.uuid(),
      kind: z.enum(["withdrawal", "warranty", "damaged", "wrong_item"], "Elija el motivo."),
      quantity: z.coerce.number().int().min(1),
      reason: z.string().trim().max(2000).optional(),
    })
    .safeParse({
      orderItemId: formData.get("orderItemId"),
      kind: formData.get("kind"),
      quantity: formData.get("quantity") ?? 1,
      reason: formData.get("reason") ?? undefined,
    });
  const values = typed(formData, "kind", "quantity", "reason");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? GENERIC, values };

  const state = await orderAction(String(formData.get("orderNumber") ?? ""), async (api) => {
    await api.requestReturn({ ...parsed.data, reason: parsed.data.reason || null });
    return parsed.data.kind === "withdrawal"
      ? "Devolución aprobada. Le contactaremos para recoger el producto, sin costo para usted; cuando llegue a nuestra bodega le reembolsamos por el mismo medio de pago."
      : returnRequestedText(parsed.data.kind);
  });
  return state.error ? { ...state, values } : state;
}
