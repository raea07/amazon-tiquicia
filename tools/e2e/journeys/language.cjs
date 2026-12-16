// Language journey: the shop in Spanish and English (owner decisions D7 A, D8,
// SISTEMA.md §19, docs/research/english-translation-plan.md).
//
//   1. The basics: Spanish is the default whatever the browser prefers, /en
//      pages are English, /es/... goes back to today's address.
//   2. The offer of the other language: drawn only for a browser that puts
//      the other language first, never on the closed header; the footer link
//      is always there. Following it switches the page, and the choice is
//      remembered for the bare home page only (cookie yt_idioma, HttpOnly).
//   3. The cache keeps the two languages apart.
//   4. Search engines: hreflang alternates, the canonical, the sitemap.
//   5. The switch never leaves the shop (/idioma?volver=//other.site).
//   6. A signed-in shopper's choice on «Mi cuenta» is stored in their profile.
//   7. The shop's frame: the delivery strip, the closed header, the header's
//      height at 320, 390 and 1280 px, no sideways scroll at 320 px with the
//      browser's text at 200 %, next-kit's account forms in the page's
//      language, focus never under the sticky header (with the offer of
//      the other language shown, through a whole page and round again).
//   8. The delivery code is on the shopper's own order page only, in both
//      languages; the cart with one long line fits 390 px.
//
// Fails on any console error, uncaught exception or 5xx.

const { spawnSync } = require("node:child_process");
const { chromium } = require("playwright");
const kit = require("../lib/kit.cjs");
const frame = require("../lib/web/frame.cjs");
const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();
const WEB = process.env.WEB_URL || "http://127.0.0.1:3000";
const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://postgres:postgres@127.0.0.1:5432/yuntera_local";
const SHOPPER = "comprador@yuntera.example";
const SLUG = "cafe-molido-tarrazu-340g";
const I18N = `${__dirname}/../../../packages/i18n/src`;
const SHELL = {
  es: require(`${I18N}/web/shell/es.ts`).es,
  en: require(`${I18N}/web/shell/en.ts`).en,
};
const CATALOGUE = {
  es: require(`${I18N}/web/catalogue/es.ts`).es,
  en: require(`${I18N}/web/catalogue/en.ts`).en,
};
const log = (...a) => console.log(...a);

function sql(statement) {
  const run = spawnSync(
    "psql",
    [DATABASE_URL, "-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", statement],
    { encoding: "utf8" },
  );
  if (run.status !== 0) throw new Error(`psql: ${run.stderr}`);
  return run.stdout.trim();
}

/** A page over plain HTTP, without following redirects. */
const get = (path, headers = {}) => fetch(WEB + path, { redirect: "manual", headers });

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const check = (condition, message) => {
    if (!condition) errors.push(message);
    else log(`  ok: ${message}`);
  };
  const watch = (page) => {
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 200)}`);
    });
    page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
    page.on("response", (r) => {
      if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  const contextFor = async (locale, width = 1280) =>
    browser.newContext(
      width < 900
        ? { viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale }
        : { viewport: { width, height: 900 }, locale },
    );
  const pageFor = async (locale, width) => {
    const page = await (await contextFor(locale, width)).newPage();
    watch(page);
    return page;
  };
  const go = (page, path) => page.goto(WEB + path, { waitUntil: "networkidle" });
  const lang = frame.pageLang;
  const pathOf = (page) => new URL(page.url()).pathname;

  // ── 1. The basics ─────────────────────────────────────────────────────────
  log("1. Spanish is the default; /en is English; /es goes to today's address");
  {
    const home = await get("/", { "accept-language": "en-US,en;q=0.9" });
    const html = await home.text();
    check(
      home.status === 200,
      `/ for an English browser answers 200, no redirect (${home.status})`,
    );
    check(/<html[^>]*lang="es-CR"/.test(html), "/ for an English browser is Spanish");
    const english = await (await get(`/en/p/${SLUG}`)).text();
    check(/<html[^>]*lang="en"/.test(english), "/en/p/… is English");
    const es = await get("/es/carrito");
    check(
      es.status === 308 &&
        es.headers.get("location")?.endsWith("/carrito") &&
        !es.headers.get("location")?.includes("/es/"),
      `/es/carrito goes to /carrito with 308 (${es.status} ${es.headers.get("location")})`,
    );
  }

  // ── 2. The offer and the remembered choice ────────────────────────────────
  log("2. the offer of the other language");
  {
    const spanishBrowser = await pageFor("es-CR");
    await go(spanishBrowser, "/");
    check(
      (await frame.offerCount(spanishBrowser)) === 0,
      "a Spanish browser sees no offer above the header",
    );
    check(
      (await frame.footerLanguageLinks(spanishBrowser)) === 1,
      "the footer always offers the other language",
    );
    await spanishBrowser.context().close();

    const englishBrowser = await pageFor("en-US");
    await go(englishBrowser, "/pagar");
    check(
      !(await frame.offerVisible(englishBrowser)),
      "the closed header (/pagar, sign-in) shows no offer",
    );
    await go(englishBrowser, `/p/${SLUG}`);
    check(
      (await frame.offerText(englishBrowser)) === SHELL.es.language.offerOther,
      `an English browser is offered «${SHELL.es.language.offerOther}»`,
    );
    await frame.followOffer(englishBrowser);
    await englishBrowser.waitForURL((u) => new URL(u).pathname === `/en/p/${SLUG}`);
    check((await lang(englishBrowser)) === "en", "the offer opens the same page in English");
    const cookie = (await englishBrowser.context().cookies()).find((c) => c.name === "yt_idioma");
    check(
      cookie?.value === "en" && cookie.httpOnly,
      "the choice is remembered (yt_idioma=en, HttpOnly)",
    );
    await go(englishBrowser, "/");
    check(
      pathOf(englishBrowser) === "/en",
      `the bare home page then opens in English (${pathOf(englishBrowser)})`,
    );
    await go(englishBrowser, `/en/p/${SLUG}`);
    await frame.followFooterLanguage(englishBrowser);
    await englishBrowser.waitForURL((u) => new URL(u).pathname === `/p/${SLUG}`);
    check((await lang(englishBrowser)) === "es-CR", "the footer link opens the page in Spanish");
    await go(englishBrowser, "/");
    check(pathOf(englishBrowser) === "/", "and the bare home page stays Spanish");
    await englishBrowser.context().close();
  }

  // ── 3. The cache keeps the languages apart ────────────────────────────────
  log("3. one page, both languages, in turn");
  {
    const page = await pageFor("es-CR");
    for (const [path, locale] of [
      [`/en/p/${SLUG}`, "en"],
      [`/p/${SLUG}`, "es"],
      [`/en/p/${SLUG}`, "en"],
    ]) {
      await go(page, path);
      const banner = await frame.bannerText(page);
      const other = locale === "en" ? "es" : "en";
      check(
        (await lang(page)) === (locale === "en" ? "en" : "es-CR") &&
          banner.includes(SHELL[locale].header.cart) &&
          (SHELL[other].header.cart === SHELL[locale].header.cart ||
            !banner.includes(SHELL[other].header.cart)),
        `${path}: the header is in ${locale}`,
      );
    }
    await page.context().close();
  }

  // ── 4. Search engines ─────────────────────────────────────────────────────
  log("4. hreflang, canonical, sitemap");
  {
    for (const [path, own] of [
      [`/p/${SLUG}`, `/p/${SLUG}`],
      [`/en/p/${SLUG}`, `/en/p/${SLUG}`],
    ]) {
      const html = await (await get(path)).text();
      const alt = (code) =>
        new RegExp(
          `<link[^>]*rel="alternate"[^>]*hrefLang="${code}"[^>]*href="https?://[^"]+"`,
          "i",
        ).test(html) ||
        new RegExp(
          `<link[^>]*rel="alternate"[^>]*href="https?://[^"]+"[^>]*hrefLang="${code}"`,
          "i",
        ).test(html);
      check(
        alt("es-CR") && alt("en") && alt("x-default"),
        `${path}: lists es-CR, en and x-default with absolute addresses`,
      );
      const canonical = /<link[^>]*rel="canonical"[^>]*href="([^"]+)"/.exec(html)?.[1] ?? "";
      check(
        new URL(canonical, WEB).pathname === own,
        `${path}: the canonical is its own version (${canonical})`,
      );
    }
    const sitemap = await (await get("/sitemap.xml")).text();
    check(
      sitemap.includes(`/p/${SLUG}</loc>`) && sitemap.includes(`/en/p/${SLUG}</loc>`),
      "/sitemap.xml lists both versions of a product",
    );
  }

  // ── 5. The switch never leaves the shop ───────────────────────────────────
  log("5. the switch's return address");
  for (const [query, expected] of [
    ["a=es&volver=/en//evil.example/x", "/"],
    ["a=en&volver=/es//evil.example", "/en"],
  ]) {
    const answer = await get(`/idioma?${query}`);
    const location = answer.headers.get("location") ?? "";
    check(
      answer.status === 303 && location === expected && !location.startsWith("//"),
      `/idioma?${query} → ${answer.status} ${location}`,
    );
  }

  // Without `volver` (a link followed before its script ran) the switch goes
  // back to the page it came from, only when that page is on this site.
  for (const [referer, expected] of [
    [`${WEB}/p/${SLUG}?x=1`, `/en/p/${SLUG}?x=1`],
    ["https://evil.example/p/otra", "/en"],
    [`${WEB}//evil.example/x`, "/en"],
  ]) {
    const answer = await get("/idioma?a=en", { referer });
    const location = answer.headers.get("location") ?? "";
    check(
      answer.status === 303 && location === expected,
      `/idioma?a=en from ${referer} → ${answer.status} ${location}`,
    );
  }
  {
    // A browser that runs no scripts follows the footer link as the server drew it.
    const context = await browser.newContext({ locale: "es-CR", javaScriptEnabled: false });
    const page = await context.newPage();
    watch(page);
    await go(page, `/p/${SLUG}`);
    await frame.followFooterLanguage(page);
    await page.waitForURL((u) => new URL(u).pathname === `/en/p/${SLUG}`);
    check(
      (await lang(page)) === "en",
      "without scripts the footer link opens the same page in English",
    );
    await context.close();
  }

  // ── 6. A signed-in shopper's choice is stored in their profile ────────────
  log("6. the account's language choice");
  {
    sql(`update public.profiles set locale = 'es-CR'
         where id = (select id from auth.users where email = '${SHOPPER}')`);
    const page = await pageFor("es-CR");
    await go(page, `/ingresar?siguiente=${encodeURIComponent("/cuenta")}`);
    await kit.fillSignIn(page, SHOPPER, PASSWORD);
    await page.waitForURL((u) => new URL(u).pathname === "/cuenta");
    await page.waitForLoadState("networkidle");
    await frame.chooseAccountLanguage(page, SHELL.es.language.english);
    await page.waitForURL((u) => new URL(u).pathname === "/en/cuenta");
    check((await lang(page)) === "en", "«English» on Mi cuenta opens /en/cuenta");
    const stored = sql(`select locale from public.profiles
         where id = (select id from auth.users where email = '${SHOPPER}')`);
    check(stored === "en", `the profile stores the language (my_profile.locale = ${stored})`);
    await page.context().close();
  }

  // ── 7. The shop's frame ───────────────────────────────────────────────────
  log("7. delivery strip, closed header, header height, focus");
  {
    for (const width of [390, 1280]) {
      const page = await pageFor("es-CR", width);
      await go(page, "/");
      const sentence = await frame.stripSentence(page);
      check(
        /^Pida hoy/.test(sentence) && (await frame.stripLinks(page, SHELL.es.strip.chooseZone)) > 0,
        `${width} px: the strip says «Pida hoy …» and links «${SHELL.es.strip.chooseZone}» (${sentence.slice(0, 60)})`,
      );
      const height = await frame.bannerHeight(page);
      const limit = width < 900 ? 120 : 124;
      check(
        height <= limit,
        `${width} px: the header is ${Math.round(height)} px tall (at most ${limit})`,
      );
      // The shop's search list, for the compare page (template T2, lista.html).
      await go(page, "/buscar?q=cafe");
      await page.screenshot({ path: `${SHOTS}/lang-search-${width}.png`, fullPage: true });
      for (const path of ["/ayuda", "/pedidos"]) {
        await go(page, path);
        check(!(await frame.stripVisible(page)), `${width} px: ${path} has no delivery strip`);
      }
      await page.context().close();
    }

    for (const locale of ["es", "en"]) {
      const page = await pageFor(locale === "en" ? "en-US" : "es-CR", 320);
      await go(page, locale === "en" ? "/en" : "/");
      const height = await frame.bannerHeight(page);
      check(
        height <= 120,
        `320 px (${locale}): the header is ${Math.round(height)} px tall (at most 120)`,
      );
      await page.context().close();
    }

    // §17: 320 px with the browser's own text size at 200 % (not each
    // element doubled), on the pages that once scrolled sideways (the
    // product page's buy box and review bars, the recovery page's title)
    // and the shop's main pages, in both languages.
    for (const locale of ["es", "en"]) {
      const page = await pageFor(locale === "en" ? "en-US" : "es-CR", 320);
      await frame.largeText(page);
      const prefix = locale === "en" ? "/en" : "";
      for (const path of [
        "/",
        "/p/audifonos-inalambricos-nimbo-aire",
        "/p/licuadora-volcan-600w",
        "/buscar?q=cafe",
        "/carrito",
        "/ingresar",
        "/recuperar",
        "/ayuda",
      ]) {
        await go(page, `${prefix}${path === "/" && prefix ? "" : path}`);
        const font = await frame.bodyFontPx(page);
        const over = await kit.overflowPx(page);
        check(
          font === 32 && over <= 0,
          `320 px, 200 % text (${locale}) ${path}: ${over} px over (text ${font} px)`,
        );
      }
      await page.context().close();
    }

    // The same, signed in, on a delivered order's page: its route line writes
    // the day and the time of each station, which may break between the day
    // and the time but never inside the time (§3 rule 8).
    {
      const delivered = sql(`select o.order_number from public.orders o
        join auth.users u on u.id = o.user_id
        where u.email = '${SHOPPER}' and o.status in ('delivered', 'completed')
          and o.delivered_at is not null
        order by o.order_number limit 1`);
      check(delivered !== "", `the shopper has a delivered order (${delivered})`);
      const page = await pageFor("es-CR", 320);
      await go(page, `/ingresar?siguiente=${encodeURIComponent(`/pedidos/${delivered}`)}`);
      await kit.fillSignIn(page, SHOPPER, PASSWORD);
      await page.waitForURL((u) => new URL(u).pathname === `/pedidos/${delivered}`);
      await frame.largeText(page);
      for (const prefix of ["", "/en"]) {
        await go(page, `${prefix}/pedidos/${delivered}`);
        const font = await frame.bodyFontPx(page);
        const over = await kit.overflowPx(page);
        check(
          font === 32 && over <= 0,
          `320 px, 200 % text (${prefix ? "en" : "es"}) /pedidos/${delivered}: ${over} px over (text ${font} px)`,
        );
      }
      await page.context().close();
    }

    // next-kit's account pages and forms are drawn in the page's language: on
    // an English page they hold no Spanish interface word, mark no part as
    // another language, and link to English addresses; on a Spanish page
    // they read as before (the same check finds its Spanish words there).
    {
      const page = await pageFor("en-US", 390);
      for (const path of ["/en/recuperar", "/en/recuperar/nueva", "/en/auth/confirm"]) {
        await go(page, path);
        const spanish = await frame.kitSpanishWords(kit.main(page));
        check(
          (await frame.pageLang(page)) === "en" &&
            spanish.length === 0 &&
            (await frame.otherLanguageParts(kit.main(page))) === 0,
          `${path}: English, no Spanish interface word (${spanish.join(" | ")}), no part in another language`,
        );
      }
      await go(page, "/en/recuperar");
      check(
        (await frame.linkHref(kit.main(page), frame.KIT_WORDS.en.recovery.backToSignIn)) ===
          "/en/ingresar",
        "/en/recuperar links back to /en/ingresar",
      );
      await go(page, "/recuperar");
      const spanish = await frame.kitSpanishWords(kit.main(page));
      check(
        (await frame.pageLang(page)) === "es-CR" &&
          spanish.includes("Restablecer") &&
          spanish.includes("Enviarme") &&
          (await frame.otherLanguageParts(kit.main(page))) === 0,
        `/recuperar: the Spanish page reads as before (${spanish.slice(0, 4).join(" | ")})`,
      );
      await page.context().close();
    }

    const page = await pageFor("es-CR", 390);
    for (const path of ["/pagar", "/ingresar"]) {
      await go(page, path);
      const back = await frame.bannerLinks(page, [
        SHELL.es.header.backToCart,
        SHELL.es.header.backToShop,
      ]);
      check(back > 0, `${path}: the closed header links back to the cart or the shop`);
      check((await frame.searchForms(page)) === 0, `${path}: no search form`);
    }
    await frame.leaveClosedHeader(page);
    check(
      (await frame.searchForms(page)) > 0,
      "after going back to the shop the search form is back",
    );

    // Tab through the header: every focused control is hit by its own centre.
    await go(page, "/");
    const hidden = await frame.focusHiddenCount(page, 25);
    check(
      hidden === 0,
      `25 Tab stops from the top of / at 390 px: ${hidden} hidden under something`,
    );
    await page.context().close();

    // With the offer of the other language above the header: real Tab presses
    // through the whole page, back round to the top and through again never
    // leave the focus on a control that is covered (the sticky header comes
    // back at once when the focus returns to the top).
    for (const [browserLocale, path] of [
      ["en-US", "/"],
      ["en-US", `/p/${SLUG}`],
      ["es-CR", "/en/buscar?q=cafe"],
    ]) {
      const offered = await pageFor(browserLocale, 390);
      await go(offered, path);
      check(await frame.offerVisible(offered), `${path} (${browserLocale}): the offer is shown`);
      const walk = await frame.focusCoveredRounds(offered);
      check(
        walk.rounds === 2 && walk.covered.length === 0,
        `${path} (${browserLocale}) at 390 px: ${walk.stops} Tab presses, ${walk.rounds} rounds, covered: ${walk.covered.join("; ") || "none"}`,
      );
      await offered.context().close();
    }
  }

  // ── 8. The delivery code, and a long cart line ────────────────────────────
  log("8. the delivery code stays on the shopper's own order page");
  {
    const order = sql(`select o.order_number from public.orders o
      join auth.users u on u.id = o.user_id join private.delivery_codes c on c.order_id = o.id
      where u.email = '${SHOPPER}' order by o.placed_at desc limit 1`);
    const code = sql(`select c.code from private.delivery_codes c
      join public.orders o on o.id = c.order_id where o.order_number = '${order}'`);
    const page = await pageFor("es-CR", 390);
    await go(page, `/ingresar?siguiente=${encodeURIComponent(`/pedidos/${order}`)}`);
    await kit.fillSignIn(page, SHOPPER, PASSWORD);
    await page.waitForURL((u) => new URL(u).pathname === `/pedidos/${order}`);
    const token = new RegExp(`(^|\\D)${code}(\\D|$)`);
    for (const prefix of ["", "/en"]) {
      await go(page, `${prefix}/pedidos/${order}`);
      check(
        token.test(await frame.deliveryCodeText(page)),
        `${prefix || "(es)"} the shopper's own order page shows the code`,
      );
      for (const path of [
        "/",
        `/p/${SLUG}`,
        "/carrito",
        "/pedidos",
        "/cuenta",
        "/ayuda",
        "/reclamo",
      ]) {
        await go(page, `${prefix}${path === "/" && prefix ? "" : path}`);
        const shown = await frame.bodyText(page);
        check(
          (await frame.deliveryCodeBlocks(page)) === 0 && !token.test(shown),
          `${prefix}${path}: no delivery code`,
        );
      }
    }
    await page.context().close();

    log("   the cart with one long line at 390 px");
    const long =
      "Café molido de altura Tarrazú, tueste medio-oscuro, bolsa con válvula, cosecha seleccionada a mano en finca familiar, 340 gramos";
    sql(`update public.products set title = '${long}' where slug = '${SLUG}'`);
    await fetch(`${WEB}/api/catalogo/refrescar`, {
      method: "POST",
      headers: { "x-refresh-key": process.env.SHOP_REFRESH_KEY ?? "" },
    }).catch(() => undefined);
    for (const prefix of ["", "/en"]) {
      const shopper = await pageFor(prefix ? "en-US" : "es-CR", 390);
      await go(shopper, `${prefix}/p/${SLUG}`);
      const words = CATALOGUE[prefix ? "en" : "es"].product;
      await frame.addToCartWith(shopper, words);
      await go(shopper, `${prefix}/carrito`);
      await frame.waitForMain(shopper, long.slice(0, 30));
      const over = await kit.overflowPx(shopper);
      check(
        over <= 0,
        `${prefix || "(es)"} the cart with a ${long.length}-letter line fits 390 px (${over} px over)`,
      );
      await shopper.screenshot({
        path: `${SHOTS}/lang-cart-long-${prefix ? "en" : "es"}.png`,
        fullPage: true,
      });
      await shopper.context().close();
    }
  }

  await browser.close();
  log("ERRORS:", errors.length ? `\n  ${errors.join("\n  ")}` : "none");
  if (errors.length) process.exit(1);
  log("The language journey passed.");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
