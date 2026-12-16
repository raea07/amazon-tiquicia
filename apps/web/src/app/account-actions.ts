"use server";

/**
 * What a shopper changes about their account, as Server Actions: signing in
 * and up, signing out, their name and phone, and removing a saved address.
 * Owned by the account pages. Each action re-reads the session itself rather
 * than trusting the page that rendered the form.
 *
 * Signing in and up stay next-kit's (its limits on attempts, the human check
 * and the consent record are shared by the four websites); this file checks
 * the fields first in the page's language and hands the form over with that
 * language and the shop's addresses, so next-kit answers and redirects in it
 * (decision 86). After a right password the shop remembers the account's
 * language in its cookie (decision 87).
 */

import { parsePhone } from "@yuntera/core";
import { type Locale, localePath } from "@yuntera/i18n";
import { isEmail, PASSWORD_MIN_LENGTH } from "@yuntera/next-kit/auth-rules";
import {
  type ActionState,
  endSession,
  passwordSignIn,
  passwordSignUp,
  typed,
} from "@yuntera/next-kit/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { rememberAccountLanguage } from "@/lib/language";
import { getViewer, safeReturnPath, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

/** The form's `siguiente`, made safe and put in the page's language, so next-kit comes back there. */
function localiseReturn(formData: FormData, locale: Locale): void {
  const raw = formData.get("siguiente");
  formData.set(
    "siguiente",
    localePath(locale, safeReturnPath(typeof raw === "string" ? raw : "/")),
  );
}

export async function signIn(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const locale = await actionLocale();
  const errors = wordsFor(locale).account.authErrors;
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const values = { email };
  if (!isEmail(email)) return { error: errors.emailInvalid, values };
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { error: errors.passwordShort(PASSWORD_MIN_LENGTH), values };
  }
  localiseReturn(formData, locale);
  return passwordSignIn(formData, {
    locale,
    path: (to) => localePath(locale, to),
    afterSignIn: rememberAccountLanguage,
  });
}

export async function signUp(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const locale = await actionLocale();
  const errors = wordsFor(locale).account.authErrors;
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const values = { email, fullName };
  if (fullName.length < 3 || fullName.length > 120) return { error: errors.fullName, values };
  if (!isEmail(email)) return { error: errors.emailInvalid, values };
  localiseReturn(formData, locale);
  return passwordSignUp(formData, { locale, path: (to) => localePath(locale, to) });
}

export async function signOut(): Promise<void> {
  await endSession(localePath(await actionLocale(), "/"));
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

const profileSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  phone: z.string().trim().max(20),
});

export async function updateProfile(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  if (!(await getViewer())) redirect(signInUrl("/cuenta", locale));
  const words = wordsFor(locale).account.account.profile;
  const values = typed(formData, "fullName", "phone");
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    const nameBad = parsed.error.issues.some((issue) => issue.path[0] === "fullName");
    return { error: nameBad ? words.errorName : words.errorPhone, values };
  }
  const phone = parsed.data.phone ? parsePhone(parsed.data.phone) : null;
  if (parsed.data.phone && !phone) return { error: words.errorPhone, values };

  try {
    await (await sessionApi()).updateProfile({
      fullName: parsed.data.fullName,
      phone: phone?.e164 ?? null,
    });
    refresh(); // the header greets the person by name
    return { ok: words.saved, values };
  } catch (error) {
    return { error: actionMessage(locale, error), values };
  }
}
