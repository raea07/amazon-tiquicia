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
 * 2. An address no page answers, and the address of a product, category or
 *    shop that does not exist, is answered with the not-found page in the
 *    address's language and the status 404 (an old address of a renamed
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

  // This proxy's own read of the not-found page (notFoundPage below).
  if (path === NOT_FOUND_PATH && request.headers.get(NOT_FOUND_READ) === "1") {
    return NextResponse.next();
  }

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

  const inside = `/${locale}${path === "/" ? "" : path}`;
  let missing = false;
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
      missing = true;
    } else if (
      shopPath === "malformed" ||
      (shopPath && !(await shopPathExists(shopPath))) ||
      !isPage(path)
    ) {
      // An address no page answers: the shop's not-found page
      // ([lang]/[...missing]), in the address's language, with the
      // status 404, at the address requested.
      missing = true;
    }
    if (missing) return notFoundPage(request, locale);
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

/**
 * The shop's not-found page in a language, as the answer to the address that
 * was asked for, with the status 404 (and `noindex`). A rewrite cannot do it:
 * the page behind a rewrite answers with its own status, and the framework's
 * own 404 has no layout above the language segment (see
 * [lang]/[...missing]/page.tsx). So the proxy reads the prepared page from the
 * shop itself, as the browser asked for it (an HTML page or a navigation's
 * data), and hands it on with the status 404.
 */
async function notFoundPage(request: NextRequest, locale: string): Promise<NextResponse> {
  const headers = new Headers(request.headers);
  headers.set(NOT_FOUND_READ, "1");
  headers.delete("accept-encoding");
  const page = await fetch(new URL(`/${locale}${NOT_FOUND_PATH}`, request.url), {
    method: request.method === "HEAD" ? "HEAD" : "GET",
    headers,
    redirect: "manual",
    cache: "no-store",
  });
  const answer = new Headers({
    "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate",
  });
  for (const name of ["content-type", "vary"]) {
    const value = page.headers.get(name);
    if (value) answer.set(name, value);
  }
  return new NextResponse(page.body, { status: 404, headers: answer });
}

/** The header of the proxy's own read of the not-found page. */
const NOT_FOUND_READ = "x-yuntera-not-found-read";

/** The same rule next-kit's proxy uses: a link prefetched in the background is not the person asking. */
function isPrefetch(request: NextRequest): boolean {
  return (
    request.headers.has("next-router-prefetch") ||
    request.headers.get("sec-purpose")?.includes("prefetch") === true ||
    request.headers.get("purpose") === "prefetch"
  );
}

/** Where the shop's not-found page lives in each language ([lang]/[...missing], prepared ahead). */
const NOT_FOUND_PATH = "/_no-existe";

/**
 * Every address a page or a page-level route of the shop answers, in its
 * Spanish form (the folders of src/app/[lang]; `:x` is one dynamic part).
 * Any other address is not found here, before a page starts, so it gets the
 * shop's not-found page and the status 404. A new page adds its line here.
 */
const PAGES = [
  "/",
  "/auth/confirm",
  "/auth/salir",
  "/ayuda",
  "/ayuda/eliminar-cuenta",
  "/buscar",
  "/c/:x",
  "/carrito",
  "/comprobantes/:x",
  "/comprobantes/:x/:x",
  "/cuenta",
  "/cuenta/casos",
  "/cuenta/eliminar",
  "/cuenta/notificaciones",
  "/cuenta-eliminada",
  "/ingresar",
  "/p/:x",
  "/pagar",
  "/pedidos",
  "/pedidos/:x",
  "/pedidos/:x/pago/retorno",
  "/prueba-de-errores",
  "/reclamo",
  "/recuperar",
  "/recuperar/nueva",
  "/reportar",
  "/sistema-interno",
  "/tienda/:x",
  "/verificar",
  "/zona",
].map((page) => new RegExp(`^${page.replaceAll(":x", "[^/]+")}/?$`));

/** True when some page of the shop answers this (Spanish-form) path. */
const isPage = (path: string) => PAGES.some((page) => page.test(path));

export const config = {
  // Skip static assets: they never need a session.
  matcher: [
    "/((?!_next/static|_next/image|demo/|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|woff2|ico)$).*)",
  ],
};
