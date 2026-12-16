import "server-only";
import {
  deliveryFeeComesBack,
  formatPrice,
  orderAwaitingNewAttempt,
  orderComingBack,
  toCostaRicaTime,
} from "@yuntera/core";
import {
  ApiError,
  type MyCase,
  type MyOrderReturn,
  type MyOrderReview,
  type OrderDetailWithRecall as OrderDetail,
  type OrderPayment,
} from "@yuntera/db";
import type { WebMessages } from "@yuntera/i18n";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { sessionApi } from "@/lib/supabase";
import { cancellation, feeKeptLine } from "./core-words";

export type { OrderDetail };

/** The payment stages that go through the gateway (the payment panel draws them). */
const GATEWAY_STAGES = new Set([
  "start",
  "preparing",
  "pay",
  "transfer",
  "confirming",
  "failed",
  "error",
  "review",
]);

/**
 * Everything the shopper's order page shows, read for the signed-in shopper
 * (the caller has checked the session) and the facts derived from it. The
 * database decides what the shopper may see: someone else's order and one
 * that does not exist both answer «not found».
 */
export async function loadOrder(numero: string, words: WebMessages["orders"]) {
  const api = await sessionApi();
  let order: OrderDetail;
  try {
    order = await api.getOrder(numero);
  } catch (error) {
    if (error instanceof ApiError && error.code === "order_not_found") notFound();
    throw error;
  }
  const [returns, payment, reviewStates, cases]: [
    MyOrderReturn[],
    OrderPayment,
    MyOrderReview[],
    MyCase[],
  ] = await Promise.all([
    // Where each return stands, so the page can say what happens next.
    api.myOrderReturns(numero),
    // How its payment stands at the gateway, and its refunds on their way.
    api.orderPayment(numero),
    // Which of the shopper's reviews on this order staff hid, and why.
    api.myOrderReviews(numero),
    // The shopper's complaints, returns and contacts about this order, with the answers.
    api.myCases(numero),
  ]);

  await connection();
  const now = new Date();
  const today = toCostaRicaTime(now).date;
  const delivered = order.status === "delivered" || order.status === "completed";
  const ended = order.status === "cancelled" || order.status === "refunded";
  const awaitingPayment = order.status === "pending_payment";
  // Every parcel still to deliver is on its way back to the warehouse
  // (stopped by staff, or sent back after a route): nothing reaches the
  // shopper, so no "En camino", no date and no delivery code.
  const back = orderComingBack(order.status, order.shipments);
  // Or every parcel left waits in the warehouse to go out again.
  const waiting = back ? null : orderAwaitingNewAttempt(order.status, order.shipments);
  // Money held for the shopper, so a cancellation gives some back.
  const paid = ["captured", "partially_refunded"].includes(order.payment?.status ?? "");
  const refundedSoFar = payment.refunds.reduce((sum, refund) => sum + refund.amount_minor, 0);
  const feeBack = deliveryFeeComesBack(order.shipments);
  // What comes back when the warehouse receives them: what is left of the
  // payment, less the delivery fee when someone went to the door.
  const comesBack = Math.max(
    0,
    (order.payment?.amount_minor ?? 0) - refundedSoFar - (feeBack ? 0 : order.shipping_minor),
  );
  // Why the delivery fee stays charged, when the order is (being) cancelled
  // after a real attempt at the door.
  const feeKept =
    back?.cancels || (order.status === "cancelled" && refundedSoFar > 0)
      ? feeKeptLine(words, {
          shipments: order.shipments,
          shippingMinor: order.shipping_minor,
          paid: paid || refundedSoFar > 0,
          fee: formatPrice(order.shipping_minor),
        })
      : null;
  // Why it was cancelled, and what to do next (the reason stored on the order).
  const why =
    order.cancelled_at !== null && ended && !back
      ? cancellation(
          words,
          order.cancel_reason,
          paid || refundedSoFar > 0 || order.payment?.status === "refunded",
          feeKept,
        )
      : null;

  return {
    order,
    returns,
    payment,
    reviewStates,
    cases,
    now,
    facts: {
      delivered,
      ended,
      awaitingPayment,
      throughGateway: GATEWAY_STAGES.has(payment.stage),
      withdrawalOpen: delivered && today <= order.withdrawal_deadline,
      warrantyOpen: delivered && order.warranty_until !== null && today <= order.warranty_until,
      back,
      waiting,
      paid,
      refundedSoFar,
      feeBack,
      comesBack,
      feeKept,
      why,
    },
  };
}

export type OrderView = Awaited<ReturnType<typeof loadOrder>>;
