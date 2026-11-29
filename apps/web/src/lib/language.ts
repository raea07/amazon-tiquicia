import "server-only";
import type { ShopLocale } from "@yuntera/i18n";
import { getViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";

/** What the database client offers for a person's own language (packages/db, areas/language.ts). */
type LanguageCalls = { setLocale?: (locale: "es-CR" | "en") => Promise<unknown> };

/**
 * Stores a signed-in shopper's language in their profile (public.set_locale,
 * migration 085100), so the website, the e-mails and the phone app agree.
 * The language switch calls it after writing the cookie, which is what the
 * website itself reads; a visitor has only the cookie.
 *
 * The database client gains `setLocale` with migration 085100 (the database
 * part of this stage). In a build whose client does not have it yet, the
 * cookie alone remembers the choice, and nothing else happens. A refusal or
 * a failure is not shown either: the language is already switched on screen
 * and remembered by the cookie.
 */
export async function rememberShopperLanguage(locale: ShopLocale): Promise<void> {
  try {
    if (!(await getViewer())) return;
    const api = (await sessionApi()) as unknown as LanguageCalls;
    if (typeof api.setLocale !== "function") return;
    await api.setLocale(locale === "en" ? "en" : "es-CR");
  } catch {
    // The cookie keeps the choice; see above.
  }
}
