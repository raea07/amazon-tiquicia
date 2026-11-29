import { formatPrice, statusWordOf } from "@yuntera/core";
import type { MyOrderReturn } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { StatusTag, stepWithWeight, TYPE } from "@yuntera/ui";
import { WithdrawReturnForm } from "./order-actions";
import { returnRequested } from "./orders/core-words";
import { OrderDisclosure } from "./orders/disclosure";

type Words = WebMessages["orders"];

/** What happens next, in the shopper's words, for each step of a return. */
function nextStep(item: MyOrderReturn, words: Words): string {
  const w = words.returns;
  switch (item.status) {
    case "requested":
      return returnRequested(words, item.kind);
    case "approved":
      return w.approved;
    case "received":
      return w.received;
    case "refunded":
      return w.refunded(item.refund_minor ? formatPrice(item.refund_minor) : null);
    case "rejected":
      if (item.withdrawn_at) return w.withdrawn;
      return w.closed(item.resolution_note);
  }
}

/**
 * The shopper's returns on one line of their order: each request's name, its
 * stamp in the shopper's words (§4.3) and what it waits for, with
 * «Retirar la solicitud» while nobody has decided it yet.
 */
export function ReturnStatusList({
  returns,
  orderNumber,
  words,
  locale,
}: {
  returns: MyOrderReturn[];
  orderNumber: string;
  words: Words;
  locale: Locale;
}) {
  if (returns.length === 0) return null;
  const w = words.returns;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {returns.map((item) => {
        // A request the shopper withdrew is theirs to close: shown as ended, not «Rechazada».
        const known = statusWordOf("return_requests", item.status, { viewer: "shopper", locale });
        return (
          <li
            key={item.id}
            className="flex flex-col gap-2 bg-(--yt-band) p-4"
            data-testid="return-request"
          >
            <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className={stepWithWeight("body", "font-semibold")}>
                {w.title(item.kind, w.units(item.quantity))}
              </span>
              {known && !item.withdrawn_at ? (
                <StatusTag
                  kind="return_requests"
                  value={item.status}
                  viewer="shopper"
                  locale={locale}
                />
              ) : null}
            </p>
            <p className={TYPE.body}>{nextStep(item, words)}</p>
            {item.can_withdraw ? (
              <OrderDisclosure summary={w.withdrawOpen} summaryTestId="return-withdraw">
                <WithdrawReturnForm
                  returnId={item.id}
                  orderNumber={orderNumber}
                  words={{
                    sentence: w.withdrawSentence,
                    submit: w.withdraw,
                    pending: w.withdrawing,
                  }}
                />
              </OrderDisclosure>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
