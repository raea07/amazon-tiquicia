"use server";

/**
 * Paying an order through the payment gateway (test and live modes).
 *
 * The shop never talks to the gateway: it asks the database to start an
 * attempt (the amount is the order's own), the server-side payments worker
 * creates it at the gateway, and the shop then sends the shopper to the
 * gateway's own page (card) or shows where to transfer (SINPE Móvil). The
 * order is paid when the gateway's signed notification says so; nothing the
 * browser does or says makes it paid. Every word comes from the shop's
 * messages in the language of the page that posted.
 */

import type { OrderPayment } from "@yuntera/db";
import { localePath } from "@yuntera/i18n";
import { type ActionState, isRedirect, typed } from "@yuntera/next-kit/server";
import type { Route } from "next";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PAYMENT_RETURN_COOKIE, paymentReturnCookieOptions } from "@/lib/language";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

const orderFields = z.object({
  orderId: z.uuid(),
  orderNumber: z.string().regex(/^YT-\d{4,12}$/),
});

const sinpeFields = z.object({
  kind: z.enum(["national", "resident", "legal_entity"]),
  number: z
    .string()
    .trim()
    .regex(/^[0-9\s-]{9,16}$/),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?506)?[\s-]?[5-8]\d{3}[\s-]?\d{4}$/),
});

/** Gives the worker a moment to prepare the attempt at the gateway (about a second locally). */
async function waitFor(
  api: Awaited<ReturnType<typeof sessionApi>>,
  orderNumber: string,
  ready: (payment: OrderPayment) => boolean,
): Promise<OrderPayment> {
  let payment = await api.orderPayment(orderNumber);
  for (let i = 0; i < 16 && !ready(payment); i++) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    payment = await api.orderPayment(orderNumber);
  }
  return payment;
}

/** Only an address of the gateway's own page, never one taken from the request. */
function gatewayPage(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.hostname === "127.0.0.1"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export async function startCardPayment(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const words = wordsFor(locale).orders.payment;
  const parsed = orderFields.safeParse({
    orderId: formData.get("orderId"),
    orderNumber: formData.get("orderNumber"),
  });
  if (!parsed.success) return { error: words.errors.order };
  if (!(await getViewer())) redirect(signInUrl(`/pedidos/${parsed.data.orderNumber}`, locale));

  let page: string | null = null;
  let stage: OrderPayment["stage"] | null = null;
  try {
    const api = await sessionApi();
    await api.startPayment(parsed.data.orderId, { returnTo: "web" });
    const payment = await waitFor(api, parsed.data.orderNumber, (p) => p.stage !== "preparing");
    page = gatewayPage(payment.attempt?.checkout_url);
    stage = payment.stage;
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: actionMessage(locale, error) };
  }
  // The gateway's own page (an absolute address: localePath leaves it as it is).
  // The way back comes to the Spanish address: the cookie tells it this page's language.
  if (page) {
    (await cookies()).set(
      PAYMENT_RETURN_COOKIE,
      locale,
      paymentReturnCookieOptions(parsed.data.orderNumber),
    );
    redirect(localePath(locale, page) as Route);
  }
  refresh();
  if (stage === "error") return { error: words.errors.gateway };
  return { ok: words.preparingPage };
}

export async function startSinpePayment(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const words = wordsFor(locale).orders.payment;
  const values = typed(formData, "kind", "number", "phone");
  const order = orderFields.safeParse({
    orderId: formData.get("orderId"),
    orderNumber: formData.get("orderNumber"),
  });
  if (!order.success) return { error: words.errors.order, values };
  const payer = sinpeFields.safeParse({
    kind: formData.get("kind") || undefined,
    number: formData.get("number"),
    phone: formData.get("phone"),
  });
  if (!payer.success) {
    const field = payer.error.issues[0]?.path[0];
    const error =
      field === "kind" || field === "number" || field === "phone"
        ? words.errors[field]
        : words.errors.order;
    return { error, values };
  }
  if (!(await getViewer())) redirect(signInUrl(`/pedidos/${order.data.orderNumber}`, locale));

  try {
    const api = await sessionApi();
    await api.startPayment(order.data.orderId, { payer: payer.data, returnTo: "web" });
    await waitFor(api, order.data.orderNumber, (p) => p.stage !== "preparing");
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: actionMessage(locale, error), values };
  }
  refresh();
  return { ok: words.transferReady };
}
