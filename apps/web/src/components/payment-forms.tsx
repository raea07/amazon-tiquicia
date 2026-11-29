"use client";

import type { ActionState } from "@yuntera/next-kit/client";
import { cx, FieldInput, FieldSelect, TYPE } from "@yuntera/ui";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { startCardPayment, startSinpePayment } from "@/app/payment-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";

const initial: ActionState = {};

/** Sends the shopper to the payment gateway's own page, where the card is typed. */
export function StartCardPaymentForm({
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
  const [state, action] = useActionState(startCardPayment, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormResult state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <div>
        <ShopSubmit pendingLabel={pendingLabel}>{label}</ShopSubmit>
      </div>
    </form>
  );
}

/** The words of the SINPE Móvil form, from the page's messages. */
export interface SinpeFormWords {
  kind: string;
  choose: string;
  kinds: { national: string; resident: string; legal_entity: string };
  number: string;
  numberHint: string;
  phone: string;
  phoneHint: string;
  pending: string;
}

/**
 * Whose account pays the SINPE Móvil transfer. The gateway accepts only a
 * transfer from that identification for the exact amount, so it must be the
 * account the money leaves from (a relative's or a company's, if so).
 * Nothing is chosen for the shopper.
 */
export function StartSinpeForm({
  orderId,
  orderNumber,
  submit,
  words,
}: {
  orderId: string;
  orderNumber: string;
  submit: string;
  words: SinpeFormWords;
}) {
  const [state, action] = useActionState(startSinpePayment, initial);
  return (
    // noValidate: the action's worded refusal shows at the top, in the page's
    // language, instead of the browser's own bubble (§5.26).
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormResult state={state} />
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="orderNumber" value={orderNumber} />
      {/* Remounted with what was typed after a refusal: React resets the form after an action. */}
      <div
        key={JSON.stringify(state.values ?? null)}
        className="grid grid-cols-1 gap-4 desk:grid-cols-2"
      >
        <FieldSelect
          id={`payer-kind-${orderId}`}
          label={words.kind}
          name="kind"
          defaultValue={state.values?.kind ?? ""}
        >
          <option value="" disabled>
            {words.choose}
          </option>
          <option value="national">{words.kinds.national}</option>
          <option value="resident">{words.kinds.resident}</option>
          <option value="legal_entity">{words.kinds.legal_entity}</option>
        </FieldSelect>
        <FieldInput
          id={`payer-number-${orderId}`}
          label={words.number}
          name="number"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={state.values?.number}
          hint={words.numberHint}
        />
        <FieldInput
          id={`payer-phone-${orderId}`}
          className="desk:col-span-2"
          label={words.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          defaultValue={state.values?.phone}
          hint={words.phoneHint}
        />
      </div>
      <div>
        <ShopSubmit pendingLabel={words.pending}>{submit}</ShopSubmit>
      </div>
    </form>
  );
}

/**
 * Redraws the page every few seconds while it waits for the gateway, for at
 * most a few minutes, and says so. The order page itself decides when to
 * stop showing it.
 */
export function AutoRefresh({
  seconds = 3,
  forMinutes = 5,
  words,
}: {
  seconds?: number;
  forMinutes?: number;
  words: { running: string; stopped: string };
}) {
  const router = useRouter();
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - started > forMinutes * 60_000) {
        clearInterval(timer);
        setStopped(true);
        return;
      }
      router.refresh();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds, forMinutes]);
  return (
    <p className={cx(TYPE.small)} aria-live="polite">
      {stopped ? words.stopped : words.running}
    </p>
  );
}
