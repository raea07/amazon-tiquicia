import { LOCALE_COOKIE, LOCALE_HEADER, localePath, SWITCH_PATH, splitLocale } from "@yuntera/i18n";
import { refreshSession } from "@yuntera/next-kit/proxy";
import { NextRequest, NextResponse } from "next/server";
import { categoryRedirect, shopPathExists, shopPathOf } from "@/lib/shop-paths";

/**
 * Runs before a page is sent. Three jobs:
 *
 * 1. The language of the address (owner decision D8). Today's addresses are
 *    Spanish and stay as they are; the same address with `/en` in front is
 *    English. Inside the server every page lives under the root segment
 *    `[lang]`, so a plain address is rewritten (not redirected: the address
 *    the visitor sees does not change) to `/es/…`, and `/en/…` goes on as it
 *    is. `/es/…` typed by hand is sent to the plain address, so each page has
 *    one address per language. The language also goes to the page and its
 *    Server Actions as a request header the browser cannot set.
 *
 *    The browser's language never chooses anything (no redirect by
 *    Accept-Language). A choice the visitor made with the language switch
 *    is remembered in a cookie, and read for the bare home page alone: a
 *    visitor who chose English and types the shop's address gets /en.
 *
 * 2. An address of a product or category that does not exist is answered with
 *    the not-found page and the status 404 (an old address of a renamed
 *    category is answered with a permanent redirect to its new one). It has to happen here: those pages
 *    start sending their prepared shell immediately, and once a response has
 *    started its status can no longer change (it would be a "200" page that
 *    merely says "not found", which search engines treat as a real page).
 *
 * 3. Everything else: keep a signed-in person's session fresh.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Not pages: the API routes and the language switch keep their address.
  if (pathname.startsWith("/api/") || pathname === SWITCH_PATH) return refreshSession(request);

  const { locale, path, explicit } = splitLocale(pathname);
  const reading = request.method === "GET" || request.method === "HEAD";

  if (reading && explicit) {
    const to = request.nextUrl.clone();
    to.pathname = path;
    return NextResponse.redirect(to, 308);
  }

  if (
    reading &&
    pathname === "/" &&
    request.cookies.get(LOCALE_COOKIE)?.value === "en" &&
    !isPrefetch(request)
  ) {
    const to = request.nextUrl.clone();
    to.pathname = "/en";
    return NextResponse.redirect(to, 307);
  }

  let inside = `/${locale}${path === "/" ? "" : path}`;
  if (reading) {
    const shopPath = shopPathOf(path);
    if (
      shopPath &&
      shopPath !== "malformed" &&
      shopPath.kind === "category" &&
      !(await shopPathExists(shopPath))
    ) {
      // A category staff renamed: its old address leads to the new one.
      const target = await categoryRedirect(shopPath.slug);
      if (target) {
        const to = request.nextUrl.clone();
        to.pathname = localePath(locale, `/c/${target}`);
        return NextResponse.redirect(to, 308);
      }
      inside = `/${locale}${NOT_FOUND_PATH}`;
    } else if (shopPath === "malformed" || (shopPath && !(await shopPathExists(shopPath)))) {
      // An address no route answers: the framework serves the not-found page
      // ([lang]/not-found.tsx) with the status 404, at the address requested.
      inside = `/${locale}${NOT_FOUND_PATH}`;
    }
  }

  // The session is refreshed as before, for the address without its language
  // (next-kit's proxy knows the shop's addresses in their Spanish form).
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const plain = new NextRequest(new URL(`${path}${search}`, request.url), {
    method: request.method,
    headers,
  });
  const refreshed = await refreshSession(plain);

  const location = refreshed.headers.get("location");
  if (location) {
    // An e-mail link sent to the site's own address: on to /auth/confirm, in
    // the address's language.
    const to = new URL(location, request.url);
    to.pathname = localePath(locale, to.pathname);
    const redirect = NextResponse.redirect(to, refreshed.status);
    for (const cookie of refreshed.headers.getSetCookie()) {
      redirect.headers.append("set-cookie", cookie);
    }
    return redirect;
  }
  if (inside === pathname) return refreshed;

  // The same response (renewed session cookies, the request's headers for the
  // page), served by the page inside the language segment.
  const rewritten = new Headers(refreshed.headers);
  rewritten.delete("x-middleware-next");
  const target = new URL(`${inside}${search}`, request.url);
  return NextResponse.rewrite(target, { headers: rewritten });
}

/** The same rule next-kit's proxy uses: a link prefetched in the background is not the person asking. */
function isPrefetch(request: NextRequest): boolean {
  return (
    request.headers.has("next-router-prefetch") ||
    request.headers.get("sec-purpose")?.includes("prefetch") === true ||
    request.headers.get("purpose") === "prefetch"
  );
}

/** Deliberately not a route. Underscore-prefixed folders are never routes in the App Router. */
const NOT_FOUND_PATH = "/_no-existe";

export const config = {
  // Skip static assets: they never need a session.
  matcher: [
    "/((?!_next/static|_next/image|demo/|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|woff2|ico)$).*)",
  ],
};
