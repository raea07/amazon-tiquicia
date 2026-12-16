import { type Locale, localePath } from "@yuntera/i18n";
import {
  getViewer,
  requireViewer as kitRequireViewer,
  redirectTo,
  signInPath,
  type Viewer,
} from "@yuntera/next-kit/server";
import type { Route } from "next";
import { getLocale } from "@/lib/words";

export { getViewer, safeReturnPath, type Viewer } from "@yuntera/next-kit/server";

/**
 * The sign-in page in a language, set to come back to `returnTo` afterwards
 * in the same language: `signInUrl("/pagar", "en")` →
 * "/en/ingresar?siguiente=%2Fen%2Fpagar". In a Server Action the locale is
 * `await actionLocale()`; in a page, `await getLocale()`.
 */
export const signInUrl = (returnTo: string, locale: Locale) =>
  localePath(locale, signInPath(localePath(locale, returnTo))) as Route;

/**
 * For a page: the signed-in shopper, or a redirect to sign in that comes
 * back to `returnTo` in the page's language. Reads cookies: call it inside
 * <Suspense>, as before.
 */
export async function requireViewer(returnTo: string): Promise<Viewer> {
  const locale = await getLocale();
  if (!(await getViewer())) redirectTo(signInUrl(returnTo, locale));
  // The second step of an account that has one (next-kit) is the page's
  // /verificar, and comes back to the address in the page's language.
  return kitRequireViewer(localePath(locale, returnTo), {
    locale,
    path: (to) => localePath(locale, to),
  });
}
