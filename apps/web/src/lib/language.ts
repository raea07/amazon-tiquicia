import "server-only";
import type { ProfileLocale } from "@yuntera/db";
import type { ShopLocale } from "@yuntera/i18n";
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
