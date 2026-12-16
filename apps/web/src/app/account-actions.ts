"use server";

/**
 * What a shopper changes about their account, as Server Actions: signing in
 * and up, signing out, their name and phone, and removing a saved address.
 * Owned by the account pages. Each action re-reads the session itself rather
 * than trusting the page that rendered the form.
 */

import { parsePhone } from "@yuntera/core";
import {
  type ActionState,
  endSession,
  messageOf,
  passwordSignIn,
  passwordSignUp,
  typed,
} from "@yuntera/next-kit/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale } from "@/lib/words";

export async function signIn(_previous: ActionState, formData: FormData): Promise<ActionState> {
  return passwordSignIn(formData);
}

export async function signUp(_previous: ActionState, formData: FormData): Promise<ActionState> {
  return passwordSignUp(formData);
}

export async function signOut(): Promise<void> {
  await endSession("/");
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("addressId"));
  if (!id.success || !(await getViewer())) return;
  try {
    await (await sessionApi()).deleteAddress(id.data);
    refresh();
  } catch (error) {
    console.error(error);
  }
}

export async function updateProfile(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await getViewer())) redirect(signInUrl("/cuenta", await actionLocale()));
  const values = typed(formData, "fullName", "phone");
  const fullName = String(formData.get("fullName") ?? "").trim();
  if (fullName.length < 3) return { error: "Escriba su nombre completo.", values };

  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = rawPhone ? parsePhone(rawPhone) : null;
  if (rawPhone && !phone)
    return { error: "Escriba un teléfono costarricense de 8 dígitos.", values };

  try {
    await (await sessionApi()).updateProfile({
      fullName,
      phone: phone?.e164 ?? null,
    });
    refresh(); // the header greets the person by name
    return { ok: "Datos guardados.", values };
  } catch (error) {
    return { error: messageOf(error), values };
  }
}
