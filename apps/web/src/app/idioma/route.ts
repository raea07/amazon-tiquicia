import { isShopLocale, LOCALE_COOKIE, localePath, switchedPath } from "@yuntera/i18n";
import { serializeCookie } from "@yuntera/next-kit/proxy";
import type { NextRequest } from "next/server";
import { rememberShopperLanguage } from "@/lib/language";
import { safeReturnPath } from "@/lib/session";

/** How long the choice is remembered: a year. */
const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * The language switch (owner decision D7 A): `/idioma?a=en&volver=/en/carrito`.
 * Without `volver` (a link followed before its script ran) it returns to the
 * page named by the request's `Referer`, when that page is on this site.
 * The one-line offer and the account's language choice link here. It
 * remembers the choice in a cookie that holds only the language (and, for a
 * signed-in shopper, in their profile), then opens `volver` in the chosen
 * language. `volver` goes through safeReturnPath before and after the
 * language is taken off it, so it never leaves the shop (`/en//x` opens the
 * home page); a language other than the two opens the Spanish home page and
 * remembers nothing.
 *
 * The answer's Location is relative, so the browser stays on the host it came
 * from (the server may know itself by another name, and the cookie is the
 * browser's host's). Outside the `[lang]` segment and left alone by the
 * proxy: it is not a page.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const chosen = searchParams.get("a");
  const locale = isShopLocale(chosen) ? chosen : "es";
  // safeReturnPath refuses another site's address; switchedPath takes the
  // language off and refuses what that leaves of another site ("/en//x" →
  // "//x"); the last check holds the answer to the same rule once more.
  const switched = switchedPath(
    safeReturnPath(searchParams.get("volver") ?? sameSiteReferrer(request)),
    locale,
  );
  const back = safeReturnPath(switched) === switched ? switched : localePath(locale, "/");

  const headers = new Headers({ location: back, "cache-control": "private, no-store" });
  if (isShopLocale(chosen)) {
    headers.append(
      "set-cookie",
      serializeCookie(LOCALE_COOKIE, locale, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR,
      }),
    );
    await rememberShopperLanguage(locale);
  }
  return new Response(null, { status: 303, headers });
}

/**
 * The page the link was followed from, when the link names none: the
 * prepared shell draws the language links without the page's address, and a
 * browser without scripts follows them as drawn (language-link.tsx). Only an
 * address of this same site counts (its path and query); anything else is
 * null, and the chosen language's home page opens.
 */
function sameSiteReferrer(request: NextRequest): string | null {
  const referrer = request.headers.get("referer");
  if (!referrer) return null;
  try {
    const from = new URL(referrer);
    const host = request.headers.get("host") ?? request.nextUrl.host;
    if (from.host !== host || (from.protocol !== "http:" && from.protocol !== "https:")) {
      return null;
    }
    return `${from.pathname}${from.search}`;
  } catch {
    return null;
  }
}
