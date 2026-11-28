/**
 * A signed-in person's stored language (the shopper website in English,
 * stage 2 of the rebuild).
 *
 * SQL: supabase/migrations/20261121085100_language_and_mask.sql, points 1
 * and 2.
 *
 *   - Read it with `myProfile()` (public.my_profile, unchanged): its
 *     `locale` field is "es-CR" or "en".
 *   - Set it with `setLocale(locale)` (public.set_locale): only the caller's
 *     own language changes, nothing else of the profile. Signed-in callers
 *     only; a visitor is refused by the grants.
 *   - `updateProfile` without a `locale` keeps the stored one (since 085100;
 *     before, it reset it to Spanish).
 *
 * The stored values are the two the profiles table allows: "es-CR" (Spanish,
 * the default) and "en" (English). The website's address segment "es" maps
 * to "es-CR"; "es" itself is refused (invalid_locale).
 */

import { z } from "zod";
import type { Caller, Messages } from "./types";

/** The languages a profile may hold, Spanish (the default) first. */
export const PROFILE_LOCALES = ["es-CR", "en"] as const;
export type ProfileLocale = (typeof PROFILE_LOCALES)[number];

/** What set_locale answers: the language now stored. */
export const localeChoice = z.object({ locale: z.enum(PROFILE_LOCALES) });
export type LocaleChoice = z.infer<typeof localeChoice>;

export const languageErrors = {
  invalid_locale: {
    "es-CR": "No pudimos guardar ese idioma. Elija español o inglés.",
    en: "We could not save that language. Choose Spanish or English.",
  },
} as const satisfies Messages;

export const languageApi = ({ call }: Caller) => ({
  /** The language switch, for a signed-in person: stores their own language. */
  setLocale: (locale: ProfileLocale) =>
    call("set_locale", { p_locale: locale }, localeChoice),
});
