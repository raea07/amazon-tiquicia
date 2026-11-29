"use client";

import type { WebMessages } from "@yuntera/i18n";
import type { ActionState } from "@yuntera/next-kit/client";
import { Choice, carretaButtonClass, cx, Fieldset, KEEP, Notice, TYPE } from "@yuntera/ui";
import { useActionState } from "react";
import { placeOrderWithInvoice } from "@/app/invoice-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import Link from "@/components/shell/link";
import { InvoiceRequestFields, type InvoiceWords } from "./invoice-request-fields";

const initial: ActionState = {};

const METHODS = ["sinpe_movil", "card", "cash_on_delivery"] as const;
type Method = (typeof METHODS)[number];

/** The words of the form, as plain strings: the server page writes every sentence. */
export interface CheckoutFormWords {
  /** §5.4: «Revise 1 dato para continuar», the error summary's title. */
  fixOne: string;
  addressLegend: string;
  notServed: string;
  otherAddress: string;
  paymentLegend: string;
  methods: Record<Method, { title: string; text: string }>;
  notForThisAmount: string;
  /** The SINPE Móvil daily-limit warning, when the total is above it. */
  sinpeLimit: string | null;
  invoice: InvoiceWords &
    Pick<WebMessages["purchase"]["checkout"]["invoice"], "freeLegend" | "freeBody">;
  /** «Confirmar pedido por ₡29 400». */
  confirm: string;
  confirming: string;
  terms: string;
}

/** A saved address, with its words written by the server page. */
export interface CheckoutAddress {
  id: string;
  isDefault: boolean;
  /** In a zone that is delivered to now. */
  deliverable: boolean;
  /** «Casa · María Pérez». */
  title: string;
  /** «De la iglesia 200 m norte. San Pedro, Montes de Oca.» */
  place: string;
}

/**
 * The last step of a purchase (pago.html): choose where and how, see the
 * total, confirm. Nothing is pre-selected except the shopper's own default
 * address — in particular no payment method and no extras — so every choice
 * is theirs. The result of a refused try sits at the top of the form (§5.26)
 * and the form comes back with what was chosen.
 */
export function CheckoutForm({
  words,
  addresses,
  totalMinor,
  codAvailable,
  idempotencyKey,
  shippingMinor,
}: {
  words: CheckoutFormWords;
  addresses: CheckoutAddress[];
  totalMinor: number;
  codAvailable: boolean;
  idempotencyKey: string;
  /** The delivery fee: Yuntera's only charge to the shopper, so the only thing it invoices them. */
  shippingMinor: number;
}) {
  const [state, action] = useActionState(placeOrderWithInvoice, initial);
  const deliverable = addresses.filter((address) => address.deliverable);
  // After a refused try, what was chosen comes back; the first time, only the default address.
  const preferred =
    deliverable.find((address) => address.id === state.values?.addressId) ??
    deliverable.find((address) => address.isDefault) ??
    deliverable[0];
  // A new set of inputs whenever the form comes back, so they show what was chosen
  // (the browser resets the form once its action finishes).
  const stamp = JSON.stringify(state.values ?? {});
  // A refusal that names a field (§5.4, §10.2): its sentence at the field and
  // in the error summary at the top, whose link moves to that field.
  const field = state.error ? state.data?.field : undefined;
  const errorAt = (name: string) => (field === name ? state.error : undefined);
  const fieldId =
    field === "addressId"
      ? `direccion-${(preferred ?? addresses[0])?.id ?? ""}`
      : field === "paymentMethod"
        ? `pago-${METHODS[0]}`
        : field;
  const summary =
    state.error && fieldId
      ? { title: words.fixOne, errors: [{ fieldId, message: state.error }] }
      : undefined;

  return (
    <form action={action} className="flex flex-col gap-8">
      <FormResult state={state} summary={summary} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="expectedTotalMinor" value={totalMinor} />

      <div className="flex flex-col gap-2">
        <Fieldset legend={words.addressLegend} size="section" error={errorAt("addressId")}>
          {addresses.map((address) => (
            <Choice
              key={`${address.id}-${stamp}`}
              id={`direccion-${address.id}`}
              name="addressId"
              value={address.id}
              defaultChecked={address.id === preferred?.id}
              disabled={!address.deliverable}
              required
              title={address.title}
              sentence={
                <>
                  {address.place}
                  {address.deliverable ? null : (
                    <span className="mt-1 block font-semibold text-(--yt-ink)">
                      {words.notServed}
                    </span>
                  )}
                </>
              }
              className={KEEP.anywhere}
            />
          ))}
        </Fieldset>
        <Link
          href="/cuenta#direcciones"
          className={carretaButtonClass({ kind: "linkButton", className: "self-start" })}
        >
          {words.otherAddress}
        </Link>
      </div>

      <Fieldset legend={words.paymentLegend} size="section" error={errorAt("paymentMethod")}>
        {METHODS.map((method) => {
          const disabled = method === "cash_on_delivery" && !codAvailable;
          return (
            <Choice
              key={`${method}-${stamp}`}
              id={`pago-${method}`}
              name="paymentMethod"
              value={method}
              defaultChecked={!disabled && state.values?.paymentMethod === method}
              disabled={disabled}
              required
              title={words.methods[method].title}
              sentence={
                <>
                  {disabled ? words.notForThisAmount : words.methods[method].text}
                  {method === "sinpe_movil" && words.sinpeLimit ? (
                    <span className="mt-1 block font-semibold text-(--yt-ink)">
                      {words.sinpeLimit}
                    </span>
                  ) : null}
                </>
              }
            />
          );
        })}
      </Fieldset>

      {shippingMinor > 0 ? (
        <InvoiceRequestFields
          words={words.invoice}
          values={state.values}
          errorField={field}
          error={state.error}
        />
      ) : (
        <section aria-labelledby="facturas-gratis" className="flex flex-col gap-2">
          <h2 id="facturas-gratis" className={TYPE.section}>
            {words.invoice.freeLegend}
          </h2>
          <Notice kind="info" announce="none">
            {words.invoice.freeBody}
          </Notice>
        </section>
      )}

      <div className="flex flex-col gap-3">
        <ShopSubmit block pendingLabel={words.confirming} data-testid="checkout-confirm">
          {words.confirm}
        </ShopSubmit>
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.terms}</p>
      </div>
    </form>
  );
}
