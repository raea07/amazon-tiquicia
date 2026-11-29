"use client";

import type { ActionState } from "@yuntera/next-kit/client";
import {
  carretaButtonClass,
  cx,
  FieldSelect,
  FieldTextArea,
  stepWithWeight,
  TYPE,
} from "@yuntera/ui";
import { useActionState, useEffect, useRef } from "react";
import {
  cancelOrder,
  requestReturn,
  simulatePayment,
  submitReview,
} from "@/app/order-page-actions";
import { withdrawReturn } from "@/app/return-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";

const initial: ActionState = {};

/** The hidden fields every order form sends. */
function OrderFields({ orderId, orderNumber }: { orderId?: string; orderNumber: string }) {
  return (
    <>
      {orderId ? <input type="hidden" name="orderId" value={orderId} /> : null}
      <input type="hidden" name="orderNumber" value={orderNumber} />
    </>
  );
}

/** The sandbox's «Simular pago»: only while the site has no payment processor. */
export function SimulatePaymentForm({
  orderId,
  orderNumber,
  label,
  pendingLabel,
}: {
  orderId: string;
  orderNumber: string;
  label: string;
  pendingLabel: string;
}) {
  const [state, action] = useActionState(simulatePayment, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormResult state={state} />
      <OrderFields orderId={orderId} orderNumber={orderNumber} />
      <div>
        <ShopSubmit pendingLabel={pendingLabel}>{label}</ShopSubmit>
      </div>
    </form>
  );
}

export interface CancelWords {
  open: string;
  question: string;
  consequence: string;
  keep: string;
  confirm: string;
  pending: string;
}

/**
 * Cancelling the shopper's own order (§5.1: an outline button, a service, not
 * a danger) opens the confirmation dialog of §5.19: the question as its
 * title, the consequence with the amount, «No, mantener el pedido» and the
 * final button that repeats the action. No reason is asked: the order stores
 * the fixed reason «Cancelado por el cliente», which its page reads back.
 */
export function CancelOrder({
  orderId,
  orderNumber,
  words,
}: {
  orderId: string;
  orderNumber: string;
  words: CancelWords;
}) {
  const [state, action] = useActionState(cancelOrder, initial);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  // An answer closes the dialog; the page behind shows it (§5.26).
  useEffect(() => {
    if (state.ok || state.error) dialog.current?.close();
  }, [state]);
  return (
    <div className="flex flex-col gap-3">
      <FormResult state={state} />
      <div>
        <button
          ref={opener}
          type="button"
          className={carretaButtonClass({ kind: "outline" })}
          onClick={() => dialog.current?.showModal()}
          aria-haspopup="dialog"
        >
          {words.open}
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={`cancel-${orderId}`}
        onClose={() => opener.current?.focus()}
        className={cx(
          "m-auto w-11/12 max-w-xl rounded-(--yt-radius-overlay) bg-(--yt-page) p-6 text-(--yt-ink) shadow-(--yt-elevation-overlay)",
          // §5.19: a 55 % noche scrim under the dialog.
          "backdrop:bg-[rgba(30,26,22,0.55)]",
        )}
      >
        <form action={action} className="flex flex-col gap-4">
          <OrderFields orderId={orderId} orderNumber={orderNumber} />
          <h2 id={`cancel-${orderId}`} className={cx(TYPE.section, "[overflow-wrap:break-word]")}>
            {words.question}
          </h2>
          <p className={TYPE.body}>{words.consequence}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={carretaButtonClass({ kind: "outline" })}
              onClick={() => dialog.current?.close()}
            >
              {words.keep}
            </button>
            <ShopSubmit pendingLabel={words.pending}>{words.confirm}</ShopSubmit>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export interface ReviewWords {
  rating: string;
  choose: string;
  stars: Readonly<Record<"1" | "2" | "3" | "4" | "5", string>>;
  body: string;
  bodyHint: string;
  optional: string;
  submit: string;
  pending: string;
}

/** A review of one delivered line (published at once, with first name and initial). */
export function ReviewForm({
  orderItemId,
  orderNumber,
  words,
}: {
  orderItemId: string;
  orderNumber: string;
  words: ReviewWords;
}) {
  const [state, action] = useActionState(submitReview, initial);
  if (state.ok) return <FormResult state={state} />;
  return (
    // noValidate: the action's worded refusal shows at the top, in the page's
    // language, instead of the browser's own bubble (§5.26).
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormResult state={state} />
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <OrderFields orderNumber={orderNumber} />
      {/* Remounted with what was typed after a refusal: React resets the form after an action. */}
      <div key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-4">
        <FieldSelect
          id={`review-rating-${orderItemId}`}
          label={words.rating}
          name="rating"
          defaultValue={state.values?.rating ?? ""}
        >
          <option value="" disabled>
            {words.choose}
          </option>
          {(["5", "4", "3", "2", "1"] as const).map((n) => (
            <option key={n} value={n}>
              {words.stars[n]}
            </option>
          ))}
        </FieldSelect>
        <FieldTextArea
          id={`review-body-${orderItemId}`}
          label={words.body}
          name="body"
          optionalMark={words.optional}
          rows={3}
          defaultValue={state.values?.body}
          hint={words.bodyHint}
        />
      </div>
      <div>
        <ShopSubmit kind="outline" pendingLabel={words.pending}>
          {words.submit}
        </ShopSubmit>
      </div>
    </form>
  );
}

export interface ReturnWords {
  kind: string;
  choose: string;
  kinds: Readonly<Record<"withdrawal" | "damaged" | "wrong_item" | "warranty", string>>;
  quantity: string;
  reason: string;
  reasonHint: string;
  optional: string;
  submit: string;
  pending: string;
}

/** Asking to return a delivered line (or to claim its warranty). */
export function ReturnForm({
  orderItemId,
  orderNumber,
  maxQuantity,
  withdrawalOpen,
  words,
}: {
  orderItemId: string;
  orderNumber: string;
  maxQuantity: number;
  withdrawalOpen: boolean;
  words: ReturnWords;
}) {
  const [state, action] = useActionState(requestReturn, initial);
  if (state.ok) return <FormResult state={state} />;
  return (
    // noValidate: the action's worded refusal shows at the top (§5.26).
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormResult state={state} />
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <OrderFields orderNumber={orderNumber} />
      {/* Remounted with what was typed after a refusal: React resets the form after an action. */}
      <div key={JSON.stringify(state.values ?? null)} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <FieldSelect
            id={`return-kind-${orderItemId}`}
            label={words.kind}
            name="kind"
            // Nothing chosen for the shopper: the withdrawal is offered first while it is open.
            defaultValue={state.values?.kind ?? ""}
          >
            <option value="" disabled>
              {words.choose}
            </option>
            {withdrawalOpen ? <option value="withdrawal">{words.kinds.withdrawal}</option> : null}
            <option value="damaged">{words.kinds.damaged}</option>
            <option value="wrong_item">{words.kinds.wrong_item}</option>
            <option value="warranty">{words.kinds.warranty}</option>
          </FieldSelect>
          <FieldSelect
            id={`return-quantity-${orderItemId}`}
            label={words.quantity}
            name="quantity"
            defaultValue={state.values?.quantity ?? "1"}
          >
            {Array.from({ length: maxQuantity }, (_, index) => index + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </FieldSelect>
        </div>
        <FieldTextArea
          id={`return-reason-${orderItemId}`}
          label={words.reason}
          name="reason"
          optionalMark={words.optional}
          rows={2}
          defaultValue={state.values?.reason}
          hint={words.reasonHint}
        />
      </div>
      <div>
        <ShopSubmit kind="outline" pendingLabel={words.pending}>
          {words.submit}
        </ShopSubmit>
      </div>
    </form>
  );
}

/** Withdrawing a return request still waiting for a decision. */
export function WithdrawReturnForm({
  returnId,
  orderNumber,
  words,
}: {
  returnId: string;
  orderNumber: string;
  words: { sentence: string; submit: string; pending: string };
}) {
  const [state, action] = useActionState(withdrawReturn, initial);
  if (state.ok) return <FormResult state={state} />;
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormResult state={state} />
      <input type="hidden" name="returnId" value={returnId} />
      <OrderFields orderNumber={orderNumber} />
      <p className={cx(stepWithWeight("small", "font-normal"), "text-(--yt-ink-muted)")}>
        {words.sentence}
      </p>
      <div>
        <ShopSubmit kind="outline" size="sm" pendingLabel={words.pending}>
          {words.submit}
        </ShopSubmit>
      </div>
    </form>
  );
}
