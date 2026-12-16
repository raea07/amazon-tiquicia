import "server-only";
import type { Api, ProfileLocale } from "@yuntera/db";
import { LOCALE_COOKIE, type ShopLocale } from "@yuntera/i18n";
import { cookies } from "next/headers";
import { getViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";

/** The address segment's language as the profile stores it ('es' is 'es-CR'). */
export function profileLocale(locale: ShopLocale): ProfileLocale {
  return locale === "en" ? "en" : "es-CR";
}

/**
 * Stores a signed-in shopper's language in their profile (public.set_locale,
 * migration 085100), so the website, the e-mails and the phone app agree.
 * The language switch calls it after writing the cookie, which is what the
 * website itself reads; a visitor has only the cookie, and nothing is called
 * for them.
 *
 * A refusal or a failure is not shown: the language is already switched on
 * screen and remembered by the cookie.
 */
export async function rememberShopperLanguage(locale: ShopLocale): Promise<void> {
  try {
    if (!(await getViewer())) return;
    const api = await sessionApi();
    await api.setLocale(profileLocale(locale));
  } catch {
    // The cookie keeps the choice; see above.
  }
}

/** How long the shop remembers a language: a year (the same as the language switch). */
export const LANGUAGE_COOKIE_AGE = 365 * 24 * 60 * 60;

/** The language cookie's options; app/idioma/route.ts writes the same. */
export const languageCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: LANGUAGE_COOKIE_AGE,
} as const;

/**
 * After a right password (next-kit's passwordSignIn hook): writes the shop's
 * language cookie from the account's stored language (public.my_profile,
 * `locale` "es-CR" or "en"), so the next pages open in the language the
 * person chose before, on any device. `api` carries the session just made.
 * The redirect that follows still goes to the address the form named; the
 * cookie only decides the language of plain addresses from then on.
 */
export async function rememberAccountLanguage(api: Api): Promise<void> {
  const profile = await api.myProfile();
  const locale: ShopLocale = profile?.locale === "en" ? "en" : "es";
  (await cookies()).set(LOCALE_COOKIE, locale, languageCookieOptions);
}

/**
 * The language of the page a card payment was started from. The payments
 * worker gives the gateway one return address per order, without a language
 * (it is the Spanish address: the database keeps no language for a payment),
 * so the action that sends the shopper to the gateway writes this cookie for
 * that return address alone, and the return answers in the language the
 * shopper was reading. It holds a language and nothing else.
 */
export const PAYMENT_RETURN_COOKIE = "yt_pago_idioma";

/** The payment return cookie's options: only the order's return address reads it, for an hour. */
export const paymentReturnCookieOptions = (orderNumber: string) =>
  ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: `/pedidos/${orderNumber}/pago/retorno`,
    maxAge: 60 * 60,
  }) as const;
