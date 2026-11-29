import { isShopLocale, LOCALE_COOKIE, switchedPath } from "@yuntera/i18n";
import { type NextRequest, NextResponse } from "next/server";
import { rememberShopperLanguage } from "@/lib/language";
import { safeReturnPath } from "@/lib/session";

/** How long the choice is remembered: a year. */
const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * The language switch (owner decision D7 A): `/idioma?a=en&volver=/en/carrito`.
 * The one-line offer and the account's language choice link here. It
 * remembers the choice in a cookie that holds only the language (and, for a
 * signed-in shopper, in their profile), then opens `volver` in the chosen
 * language. `volver` goes through safeReturnPath, so it never leaves the
 * shop; a language other than the two opens the Spanish home page.
 *
 * Outside the `[lang]` segment and left alone by the proxy: it is not a page.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const chosen = searchParams.get("a");
  const locale = isShopLocale(chosen) ? chosen : "es";
  const back = switchedPath(safeReturnPath(searchParams.get("volver")), locale);

  const response = NextResponse.redirect(new URL(back, request.url), 303);
  if (isShopLocale(chosen)) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR,
    });
    await rememberShopperLanguage(locale);
  }
  response.headers.set("cache-control", "private, no-store");
  return response;
}
