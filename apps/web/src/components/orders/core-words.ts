import {
  awaitingNewAttemptLine,
  COMPLAINT_PROMISE,
  cancellationWords,
  cancelReasonKind,
  deliveryFeeKeptLine,
  returnRequestedText,
  type ShipmentStatus,
  serviceTarget,
} from "@yuntera/core";
import type { WebMessages } from "@yuntera/i18n";

/**
 * The sentences packages/core writes for both shopper apps, in the page's
 * language: core's own Spanish, passed through `words.orders.fromCore`, whose
 * English twin writes the same facts (packages/i18n web/orders). Pure
 * functions: no request, no cache.
 */
type OrderWords = WebMessages["orders"];

/** Why an order was cancelled: the notice's title and body, and the history line. */
export function cancellation(
  words: OrderWords,
  reason: string | null | undefined,
  paid: boolean,
  feeKept: string | null,
) {
  const es = cancellationWords(reason, paid, feeKept);
  const kind = cancelReasonKind(reason);
  return {
    title: words.fromCore.cancelTitle(es.title, kind),
    body: words.fromCore.cancelBody(es.body, kind, paid, feeKept ?? ""),
    history: words.fromCore.cancelHistory(es.history, kind),
  };
}

/** The line of an order whose parcels wait to go out again. */
export function awaitingLine(words: OrderWords, failedAttempt: boolean): string {
  return words.fromCore.awaiting(awaitingNewAttemptLine(failedAttempt), failedAttempt);
}

/** Why the delivery fee stays charged, or null (deliveryFeeKeptLine). */
export function feeKeptLine(
  words: OrderWords,
  input: {
    shipments: ReadonlyArray<{ status: ShipmentStatus; attempt_count: number }>;
    shippingMinor: number;
    paid: boolean;
    fee: string;
  },
): string | null {
  const es = deliveryFeeKeptLine(input);
  return es === null ? null : words.fromCore.feeKept(es, input.fee);
}

/** What the shopper reads once a return request waits for staff. */
export function returnRequested(words: OrderWords, kind: string): string {
  const time = serviceTarget("return", kind).firstResponse;
  return keepTogether(
    words.fromCore.returnRequested(returnRequestedText(kind), time.amount, time.unit),
  );
}

/** What the complaint form promises: the times of the acknowledgement and of the answer. */
export function complaintPromise(words: OrderWords): string {
  const target = serviceTarget("complaint", "*");
  return keepTogether(
    words.fromCore.complaintPromise(
      COMPLAINT_PROMISE,
      target.firstResponse.amount,
      target.firstResponse.unit,
      target.resolution.amount,
      target.resolution.unit,
    ),
  );
}

const TOGETHER =
  /(\d) (?=(?:g|kg|mg|ml|L|cm|mm|m|km|W|V|%|d[ií]as?|horas?|unidad(?:es)?|days?|hours?|units?)(?![\p{L}\d]))/gu;

/**
 * §3 rule 8 for text the shop did not write itself (a product's name, a
 * sentence of core's): a number and the unit or counted word right after it
 * joined by U+00A0, so «1 kg» or «5 días» never splits at a line end.
 */
export function keepTogether(text: string): string {
  return text.replace(TOGETHER, "$1 ");
}
