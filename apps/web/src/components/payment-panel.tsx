import { formatDay, formatPrice } from "@yuntera/core";
import type { OrderDetailWithRecall, OrderPayment } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import {
  BAND_RING,
  CarretaPrice,
  carretaButtonClass,
  cx,
  Icon,
  Notice,
  Tag,
  TYPE,
} from "@yuntera/ui";
import type { ReactNode } from "react";
import { SimulatePaymentForm } from "./order-actions";
import {
  AutoRefresh,
  type SinpeFormWords,
  StartCardPaymentForm,
  StartSinpeForm,
} from "./payment-forms";

/** +50670196686 → 7019-6686 */
const localPhone = (e164: string | null | undefined) =>
  e164 ? `${e164.slice(-8, -4)}-${e164.slice(-4)}` : "";

type Words = WebMessages["orders"];

/**
 * The payment of an unpaid order is the page's one notice while it is unpaid
 * (SISTEMA.md §8.1, T5): a maíz band with the amount, the next step and the
 * deadline in words; a rojo border when the payment failed. Never achiote.
 */
function PaymentFrame({
  tone,
  title,
  children,
  testId,
}: {
  tone: "pay" | "problem";
  title: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section
      aria-labelledby="pago"
      data-testid={testId}
      className={cx(
        "flex flex-col gap-3 p-4 desk:p-6",
        tone === "problem"
          ? "rounded-(--yt-radius-control) border-3 border-(--yt-danger) text-(--yt-ink)"
          : cx("bg-(--yt-warning) text-(--yt-on-warning)", BAND_RING.warning),
      )}
    >
      <h2 id="pago" className={cx(TYPE.h3, "flex items-start gap-2")}>
        <Icon name="alerta" size={24} className="mt-px" />
        <span className="min-w-0 [overflow-wrap:break-word]">{title}</span>
      </h2>
      <div className={cx(TYPE.body, "flex flex-col gap-3")}>{children}</div>
    </section>
  );
}

function sinpeWords(words: Words, pending: string): SinpeFormWords {
  return {
    kind: words.payment.payerKind,
    choose: words.returns.choose,
    kinds: words.payment.payerKinds,
    number: words.payment.payerNumber,
    numberHint: words.payment.payerNumberHint,
    phone: words.payment.payerPhone,
    phoneHint: words.payment.payerPhoneHint,
    pending,
  };
}

/**
 * The payment of an order that goes through the gateway (test and live):
 * one clear next step for each stage, so the shopper always knows whether
 * they have paid. Sandbox and hand-confirmed transfers use PaymentInstructions.
 */
export function PaymentPanel({
  payment,
  words,
  locale,
}: {
  payment: OrderPayment;
  words: Words;
  locale: Locale;
}) {
  const w = words.payment;
  const amount = formatPrice(payment.amount_minor);
  const until = w.until(formatDay(payment.expires_at, { form: "long", time: true, locale }));
  const card = payment.method === "card";
  const attempt = payment.attempt;
  const refresh = { running: w.autoRefresh, stopped: w.autoRefreshStopped };
  const muted = <p className={TYPE.small}>{until}</p>;

  switch (payment.stage) {
    case "start":
      return (
        <PaymentFrame tone="pay" title={w.due(amount)} testId="payment-due">
          <p>{card ? w.cardIntro : w.sinpeIntro}</p>
          {card ? (
            <StartCardPaymentForm
              orderId={payment.order_id}
              orderNumber={payment.order_number}
              label={w.payByCard(amount)}
              pendingLabel={w.opening}
            />
          ) : (
            <StartSinpeForm
              orderId={payment.order_id}
              orderNumber={payment.order_number}
              submit={w.sinpeShow}
              words={sinpeWords(words, w.preparingTransfer)}
            />
          )}
          {muted}
        </PaymentFrame>
      );

    case "preparing":
      return (
        <PaymentFrame tone="pay" title={w.preparingTitle}>
          <p>{w.preparingBody}</p>
          <AutoRefresh seconds={2} forMinutes={2} words={refresh} />
        </PaymentFrame>
      );

    case "pay":
      return (
        <PaymentFrame tone="pay" title={w.due(amount)} testId="payment-due">
          <p>{w.payReady}</p>
          {attempt?.checkout_url ? (
            <div>
              <a
                href={attempt.checkout_url}
                className={carretaButtonClass({ kind: "primary" })}
                data-testid="go-to-gateway"
              >
                {w.goPay(amount)}
              </a>
            </div>
          ) : null}
          {muted}
        </PaymentFrame>
      );

    case "confirming":
      return (
        <PaymentFrame tone="pay" title={w.confirmingTitle}>
          <p>
            {w.confirmingBody} <strong>{w.doNotPayAgain}</strong>
          </p>
          <AutoRefresh seconds={2} forMinutes={5} words={refresh} />
          {card && attempt?.checkout_url ? (
            <p>
              {w.closedEarly}{" "}
              <a
                href={attempt.checkout_url}
                className="inline-flex min-h-(--yt-target) items-center font-semibold underline underline-offset-3"
              >
                {w.backToGateway}
              </a>
            </p>
          ) : null}
        </PaymentFrame>
      );

    case "transfer":
      return (
        <PaymentFrame tone="pay" title={w.transferTitle}>
          <ol className="flex list-decimal flex-col gap-2 pl-6">
            <li>{w.transferSteps.open}</li>
            <li>
              {w.transferSteps.sendLead}{" "}
              <strong className="whitespace-nowrap" data-testid="sinpe-amount">
                {amount}
              </strong>{" "}
              {w.transferSteps.sendMiddle}{" "}
              <strong className="whitespace-nowrap tabular-nums" data-testid="sinpe-number">
                {localPhone(attempt?.sinpe_destination)}
              </strong>
              {w.transferSteps.sendEnd}
            </li>
            <li>{w.transferSteps.payee}</li>
            <li>{w.transferSteps.detail(attempt?.suggested_description ?? "")}</li>
          </ol>
          <p>{w.transferAfter}</p>
          <AutoRefresh seconds={3} forMinutes={30} words={refresh} />
          {muted}
        </PaymentFrame>
      );

    case "failed":
    case "error": {
      const declined =
        w.decline[(attempt?.failure_code ?? "other") as keyof typeof w.decline] ?? w.decline.other;
      return (
        <PaymentFrame
          tone="problem"
          title={payment.stage === "failed" ? w.failedTitle : w.errorTitle}
        >
          <p>{payment.stage === "failed" ? `${declined} ${w.notCharged}` : w.gatewayProblem}</p>
          {payment.can_start ? (
            <>
              <p>
                {w.retry(card)} {w.attemptsLeft(payment.attempts_left)}
              </p>
              {card ? (
                <StartCardPaymentForm
                  orderId={payment.order_id}
                  orderNumber={payment.order_number}
                  label={w.retryCard(amount)}
                  pendingLabel={w.opening}
                />
              ) : (
                <StartSinpeForm
                  orderId={payment.order_id}
                  orderNumber={payment.order_number}
                  submit={w.retrySinpe}
                  words={sinpeWords(words, w.preparingTransfer)}
                />
              )}
            </>
          ) : (
            <p>{w.noMoreTries}</p>
          )}
          {muted}
        </PaymentFrame>
      );
    }

    case "review":
      return <MoneyInReview payment={payment} words={words} />;

    default:
      return null;
  }
}

/**
 * The sandbox and hand-confirmed orders' payment: what is due and how to pay
 * it, the simulation button while the site has no gateway.
 */
export function PaymentInstructions({
  order,
  payment,
  words,
}: {
  order: OrderDetailWithRecall;
  payment: OrderPayment;
  words: Words;
}) {
  const w = words.payment;
  // The simulation only while the site is in sandbox mode, whatever mode the order was placed in.
  const sandbox = payment.stage === "simulated";
  if (order.payment_method === "card" && !sandbox) {
    // A card order no gateway can take any more (placed before the payments set-up changed).
    return (
      <PaymentFrame tone="pay" title={w.cannotPayOnlineTitle}>
        <p>{w.cannotPayOnlineBody}</p>
      </PaymentFrame>
    );
  }
  const amount = formatPrice(order.total_minor);
  return (
    <PaymentFrame tone="pay" title={w.due(amount)} testId="payment-due">
      {order.payment_method === "sinpe_movil" ? (
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          <li>{w.sinpeOpen}</li>
          <li>{w.sinpeSend(amount)}</li>
          <li>{w.sinpeCode(order.payment?.sinpe_reference ?? "")}</li>
        </ol>
      ) : (
        <p>{w.cardElsewhere}</p>
      )}
      <p className={TYPE.small}>{w.hold}</p>
      {sandbox ? (
        <div className="flex flex-col gap-3 border-t-2 border-(--yt-on-warning) pt-4">
          <p>
            <strong>{w.sandboxLead}</strong> {w.sandbox}
          </p>
          <SimulatePaymentForm
            orderId={order.id}
            orderNumber={order.order_number}
            label={w.simulate}
            pendingLabel={w.simulating}
          />
        </div>
      ) : null}
    </PaymentFrame>
  );
}

/** What happened to money the gateway took that was not applied as the order's payment. */
export function moneyInReviewText(
  payment: OrderPayment,
  words: Words,
): { title: string; text: string } {
  const review = payment.money_in_review;
  const amount = formatPrice(review?.amount_minor ?? payment.amount_minor);
  if (review?.status === "refunding") {
    return { title: words.money.refundingTitle(amount), text: words.money.refundingBody };
  }
  if (review?.status === "refunded") {
    return { title: words.money.refundedTitle(amount), text: words.money.refundedBody };
  }
  return {
    title: words.money.reviewTitle,
    text: `${words.money.reviewWhy(review?.kind ?? "", amount)} ${words.money.reviewNext}`,
  };
}

/** Money that arrived and waits for finance, or goes back: shown whatever the order's status. */
export function MoneyInReview({ payment, words }: { payment: OrderPayment; words: Words }) {
  const { title, text } = moneyInReviewText(payment, words);
  return (
    <Notice kind="warn" title={title} announce="none" data-testid="money-in-review">
      {text}
    </Notice>
  );
}

/** Refunds of the order: on their way until the gateway (or finance) confirms each. */
export function RefundList({
  payment,
  words,
  locale,
}: {
  payment: OrderPayment;
  words: Words;
  locale: Locale;
}) {
  if (payment.refunds.length === 0) return null;
  const moment = (at: string) => formatDay(at, { form: "long", time: true, locale });
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {payment.refunds.map((refund) => {
        const done = refund.status === "succeeded";
        const problem = refund.status === "failed";
        return (
          <li
            key={refund.id}
            className="flex flex-col gap-2 border-b border-(--yt-rule) py-3"
            data-testid="refund"
          >
            <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Tag tone={done ? "ok" : problem ? "warn" : "half"}>
                {done
                  ? words.money.refundDone
                  : problem
                    ? words.money.refundProblem
                    : words.money.refundOnItsWay}
              </Tag>
              <CarretaPrice amountMinor={refund.amount_minor} locale={locale} />
            </span>
            <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
              {done
                ? words.money.completed(
                    moment(refund.completed_at ?? refund.requested_at),
                    refund.channel === "transfer"
                      ? "transfer"
                      : refund.channel === "gateway"
                        ? "gateway"
                        : "other",
                  )
                : problem
                  ? words.money.failed
                  : words.money.requested(
                      moment(refund.requested_at),
                      refund.channel === "transfer",
                    )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
