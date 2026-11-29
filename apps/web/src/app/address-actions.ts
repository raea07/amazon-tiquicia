"use server";

/**
 * Saving a delivery address, as a Server Action. Shared by checkout (/pagar)
 * and the account page (/cuenta), so it belongs to the shop's shell
 * (components/shared/address-form.tsx is its form). It re-reads the session,
 * validates the address and answers with text safe to show.
 */

import { parsePhone } from "@yuntera/core";
import { localePath } from "@yuntera/i18n";
import { type ActionState, GENERIC_ERROR, messageOf, typed } from "@yuntera/next-kit/server";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { writeLocation } from "@/lib/cart";
import { getViewer, safeReturnPath, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale } from "@/lib/words";

const GENERIC = GENERIC_ERROR;

const addressSchema = z.object({
  recipientName: z.string().trim().min(3, "Escriba el nombre completo de quien recibe.").max(120),
  phone: z.string().trim(),
  postalCode: z.string().regex(/^[1-7]\d{4}$/, "Elija la provincia, el cantón y el distrito."),
  senas: z
    .string()
    .trim()
    .min(15, "Agregue más detalle a las señas: referencias, color de la casa, portón.")
    .max(500),
  lat: z.coerce.number().min(8, "Marque la ubicación de entrega.").max(11.25),
  lng: z.coerce.number().min(-86).max(-82.5),
  plusCode: z.string().trim().optional(),
  label: z.string().trim().max(40).optional(),
});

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

  const values = typed(formData, "recipientName", "phone", "senas");
  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      error:
        issue?.path[0] === "lat" || issue?.path[0] === "lng"
          ? "Marque la ubicación de entrega: use su ubicación actual o escriba su código Plus."
          : (issue?.message ?? GENERIC),
      values,
    };
  }
  const phone = parsePhone(parsed.data.phone);
  if (!phone) return { error: "Escriba un teléfono costarricense de 8 dígitos.", values };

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
    return { error: messageOf(error), values };
  }
  await writeLocation(parsed.data.postalCode);
  redirect(returnTo as Route);
}
