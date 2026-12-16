"use server";

/**
 * Saving a delivery address, as a Server Action. Shared by checkout (/pagar)
 * and the account page (/cuenta), so it belongs to the shop's shell
 * (components/shared/address-form.tsx is its form). It re-reads the session,
 * validates the address and answers with text safe to show, in the language
 * of the page that sent it (packages/i18n web/shell address.errors).
 */

import { parsePhone } from "@yuntera/core";
import { localePath } from "@yuntera/i18n";
import { type ActionState, typed } from "@yuntera/next-kit/server";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { writeLocation } from "@/lib/cart";
import { getViewer, safeReturnPath, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

const addressSchema = z.object({
  recipientName: z.string().trim().min(3).max(120),
  phone: z.string().trim(),
  postalCode: z.string().regex(/^[1-7]\d{4}$/),
  senas: z.string().trim().min(15).max(500),
  lat: z.coerce.number().min(8).max(11.25),
  lng: z.coerce.number().min(-86).max(-82.5),
  plusCode: z.string().trim().optional(),
  label: z.string().trim().max(40).optional(),
});

/** Which sentence of the address form's words answers a wrong field. */
const FIELD_ERROR = {
  recipientName: "recipient",
  postalCode: "district",
  senas: "senas",
  lat: "pin",
  lng: "pin",
} as const;

export async function saveAddress(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const returnTo = localePath(
    locale,
    safeReturnPath(String(formData.get("siguiente") ?? "/cuenta")),
  );
  if (!(await getViewer())) redirect(signInUrl(returnTo, locale));

  const { shell } = wordsFor(locale);
  const values = typed(formData, "recipientName", "phone", "senas");
  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const key = FIELD_ERROR[field as keyof typeof FIELD_ERROR];
    return { error: key ? shell.address.errors[key] : shell.actions.genericError, values };
  }
  const phone = parsePhone(parsed.data.phone);
  if (!phone) return { error: shell.address.errors.phone, values };

  try {
    const api = await sessionApi();
    await api.saveAddress({
      recipientName: parsed.data.recipientName,
      phone: phone.e164,
      postalCode: parsed.data.postalCode,
      senas: parsed.data.senas,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      plusCode: parsed.data.plusCode || null,
      label: parsed.data.label || null,
      makeDefault: true,
    });
  } catch (error) {
    return { error: actionMessage(locale, error), values };
  }
  await writeLocation(parsed.data.postalCode);
  redirect(returnTo as Route);
}
