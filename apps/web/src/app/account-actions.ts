"use server";

/**
 * What a shopper changes about their account, as Server Actions: signing in
 * and up, signing out, their name and phone, and removing a saved address.
 * Owned by the account pages. Each action re-reads the session itself rather
 * than trusting the page that rendered the form.
 *
 * Signing in and up stay next-kit's (its limits on attempts, the human check
 * and the consent record are shared by the four websites); this file checks
 * the fields first in the page's language, hands the form over, and then says
 * next-kit's answer and its redirects in that language (`inLocale`).
 */

import { parsePhone } from "@yuntera/core";
import { authErrorMessage, authErrors } from "@yuntera/db";
import { type Locale, localePath } from "@yuntera/i18n";
import { isEmail, PASSWORD_MIN_LENGTH } from "@yuntera/next-kit/auth-rules";
import {
  type ActionState,
  endSession,
  GENERIC_ERROR,
  isRedirect,
  passwordSignIn,
  passwordSignUp,
  typed,
} from "@yuntera/next-kit/server";
import type { Route } from "next";
import { refresh } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { z } from "zod";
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
  return inLocale(locale, () => passwordSignIn(formData));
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
  return inLocale(locale, () => passwordSignUp(formData));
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

// ── next-kit's answers in the page's language ───────────────────────────────

/**
 * Runs a next-kit sign-in or sign-up and answers in `locale`: its message is
 * said in English on an English page, and a redirect it makes to a shop page
 * (the second step, «/verificar») keeps the language. Spanish passes through.
 */
async function inLocale(locale: Locale, run: () => Promise<ActionState>): Promise<ActionState> {
  try {
    const state = await run();
    if (locale === "es") return state;
    return {
      ...state,
      error: state.error ? inEnglish(state.error) : state.error,
      ok: state.ok ? inEnglish(state.ok) : state.ok,
    };
  } catch (error) {
    if (locale === "es" || !isRedirect(error)) throw error;
    // The digest is "NEXT_REDIRECT;<type>;<address>;<status>;".
    const [, type, to] = String((error as { digest: string }).digest).split(";");
    if (!to?.startsWith("/")) throw error;
    redirect(
      localePath(locale, to) as Route,
      type === "push" ? RedirectType.push : RedirectType.replace,
    );
  }
}

const UNIT = (word: string): "second" | "minute" =>
  word.startsWith("segundo") ? "second" : "minute";

/** Spanish → English for the fixed sentences next-kit and Auth answer with. */
const FIXED: ReadonlyMap<string, string> = (() => {
  const es = wordsFor("es");
  const en = wordsFor("en");
  const pairs: [string, string][] = Object.values(authErrors).map((text) => [
    text["es-CR"],
    text.en,
  ]);
  for (const key of [
    "emailInvalid",
    "passwordLong",
    "passwordIsEmail",
    "passwordsDiffer",
    "noMatch",
    "fullName",
    "consent",
    "signUpFailed",
    "fallback",
  ] as const) {
    pairs.push([es.account.authErrors[key], en.account.authErrors[key]]);
  }
  pairs.push([
    es.account.authErrors.passwordShort(PASSWORD_MIN_LENGTH),
    en.account.authErrors.passwordShort(PASSWORD_MIN_LENGTH),
  ]);
  pairs.push([GENERIC_ERROR, en.shell.actions.genericError]);
  return new Map(pairs);
})();

/** A next-kit answer in English; an answer this file does not know becomes the general sentence. */
function inEnglish(text: string): string {
  const en = wordsFor("en").account.authErrors;
  const fixed = FIXED.get(text);
  if (fixed) return fixed;
  const sent = /^Le enviamos un correo a (\S+) con un enlace y un código de 6 dígitos/.exec(text);
  if (sent?.[1]) return en.signUpSent(sent[1]);
  const limit =
    /^Hubo demasiados intentos de (ingreso|crear una cuenta)\. Por seguridad, espere (\d+)\s(\S+)/.exec(
      text,
    );
  if (limit?.[2] && limit[3]) {
    const wait = en.wait(Number(limit[2]), UNIT(limit[3]));
    return limit[1] === "ingreso" ? en.tooManySignIns(wait) : en.tooManySignUps(wait);
  }
  const resend = /^Ya le enviamos un correo hace poco\. Puede pedir otro en (\d+)\s(\S+)\./.exec(
    text,
  );
  if (resend?.[1] && resend[2]) {
    const seconds = Number(resend[1]) * (UNIT(resend[2]) === "second" ? 1 : 60);
    return authErrorMessage(
      { code: "over_email_send_rate_limit", message: `after ${seconds} seconds` },
      "en",
    );
  }
  return en.fallback;
}
