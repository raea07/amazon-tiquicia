"use server";

/**
 * Placing an order with, optionally, a factura in the shopper's name for the
 * delivery fee. The identification is checked here with the same rules as
 * packages/core and again in the database; it is saved against the order's
 * idempotency key before the order is placed, and used when the payment is
 * confirmed. Unticked (the default), nothing is saved and the shopper gets a
 * tiquete, as the law allows for a final consumer.
 */

import { HACIENDA_ID_CODE, type IdentificationType, parseIdentification } from "@yuntera/core";
import { cleanText, HACIENDA_EMAIL } from "@yuntera/next-kit/fiscal-document";
import { type ActionState, isRedirect, typed } from "@yuntera/next-kit/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { placeOrder } from "@/app/actions";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

const FIELDS = [
  // Kept so a refused try comes back with the address and payment method chosen.
  "addressId",
  "paymentMethod",
  "factura",
  "facturaTipo",
  "facturaNumero",
  "facturaNombre",
  "facturaCorreo",
] as const;

/** The factura fields a refusal can point at (the form's ids are these names). */
const INVOICE_FIELDS = ["facturaTipo", "facturaNumero", "facturaNombre", "facturaCorreo"] as const;

const ID_KINDS = Object.keys(HACIENDA_ID_CODE) as [IdentificationType, ...IdentificationType[]];

/**
 * The receiver of the factura. Each check carries a key of the purchase
 * words (`actions.invoice.*`) as its message, which the action turns into the
 * sentence of the page's language; zod's own messages are never shown.
 */
const receiverSchema = z
  .object({
    facturaTipo: z.enum(ID_KINDS, "kind"),
    facturaNumero: z.string().trim().min(1, "number"),
    // Cleaned as the XML will carry it, so what passes here is what Hacienda receives.
    facturaNombre: z
      .string()
      .max(1000, "nameLong")
      .transform((name) => cleanText(name, 1000))
      .pipe(z.string().min(3, "nameShort").max(100, "nameLong")),
    facturaCorreo: z
      .union([z.literal(""), z.string().trim().max(160, "email").regex(HACIENDA_EMAIL, "email")])
      .optional(),
  })
  .refine((v) => parseIdentification(v.facturaNumero, v.facturaTipo) !== null, {
    message: "mismatch",
    path: ["facturaNumero"],
  });

type InvoiceWordKey = "kind" | "number" | "nameLong" | "nameShort" | "email" | "mismatch";
const INVOICE_WORD_KEYS: readonly string[] = [
  "kind",
  "number",
  "nameLong",
  "nameShort",
  "email",
  "mismatch",
] satisfies InvoiceWordKey[];

export async function placeOrderWithInvoice(
  previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  if (!(await getViewer())) redirect(signInUrl("/pagar", locale));
  const words = wordsFor(locale).purchase.actions;
  const values = typed(formData, ...FIELDS);
  const key = z.string().min(8).max(80).safeParse(formData.get("idempotencyKey"));
  if (!key.success) return { error: words.pageExpired, values };

  try {
    const api = await sessionApi();
    if (values.factura === "on") {
      const parsed = receiverSchema.safeParse(values);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const message = issue?.message ?? "";
        const error = INVOICE_WORD_KEYS.includes(message)
          ? words.invoice[message as InvoiceWordKey]
          : words.invoice.number;
        // §5.4, §10.2: the form shows the sentence at this field and in the error summary.
        const field = INVOICE_FIELDS.find((name) => name === issue?.path[0]) ?? "facturaNumero";
        return { error, values, data: { field } };
      }
      await api.setCheckoutInvoiceReceiver(key.data, {
        idType: parsed.data.facturaTipo,
        idNumber: parsed.data.facturaNumero,
        name: parsed.data.facturaNombre,
        email: parsed.data.facturaCorreo || null,
      });
    } else {
      // A factura asked for on an earlier try of this same checkout is withdrawn.
      await api.setCheckoutInvoiceReceiver(key.data, null).catch(() => null);
    }
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: actionMessage(locale, error), values };
  }

  // Places the order exactly as before; on success it redirects to the order page.
  const result = await placeOrder(previous, formData);
  return { ...result, values };
}
