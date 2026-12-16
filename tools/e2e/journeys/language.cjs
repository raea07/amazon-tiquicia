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
//      height at 320, 390 and 1280 px, focus never under the sticky header.
//   8. The delivery code is on the shopper's own order page only, in both
//      languages; the cart with one long line fits 390 px.
//
// Fails on any console error, uncaught exception or 5xx.

const { spawnSync } = require("node:child_process");
const { chromium } = require("playwright");
const kit = require("../lib/kit.cjs");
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
  const lang = (page) => page.locator("html").getAttribute("lang");
  const pathOf = (page) => new URL(page.url()).pathname;
  const bannerText = (page) => kit.text(page.getByRole("banner"));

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
      (await spanishBrowser.getByTestId("language-offer").count()) === 0,
      "a Spanish browser sees no offer above the header",
    );
    check(
      (await spanishBrowser.getByRole("contentinfo").getByTestId("language-footer").count()) === 1,
      "the footer always offers the other language",
    );
    await spanishBrowser.context().close();

    const englishBrowser = await pageFor("en-US");
    await go(englishBrowser, "/pagar");
    check(
      !(await englishBrowser
        .getByTestId("language-offer")
        .isVisible()
        .catch(() => false)),
      "the closed header (/pagar, sign-in) shows no offer",
    );
    await go(englishBrowser, `/p/${SLUG}`);
    const offer = englishBrowser.getByTestId("language-offer").getByRole("link");
    check(
      (await kit.text(offer)) === SHELL.es.language.offerOther,
      `an English browser is offered «${SHELL.es.language.offerOther}»`,
    );
    await offer.click();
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
    await englishBrowser.getByRole("contentinfo").getByTestId("language-footer").click();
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
      const banner = await bannerText(page);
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
    await page
      .getByTestId("language-choice")
      .getByRole("link", { name: SHELL.es.language.english })
      .click();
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
      const strip = page.getByTestId("delivery-strip").first();
      const sentence = await kit.text(strip);
      check(
        /^Pida hoy/.test(sentence) &&
          (await strip.getByRole("link", { name: SHELL.es.strip.chooseZone }).count()) > 0,
        `${width} px: the strip says «Pida hoy …» and links «${SHELL.es.strip.chooseZone}» (${sentence.slice(0, 60)})`,
      );
      const height = (await page.getByRole("banner").boundingBox())?.height ?? 999;
      const limit = width < 900 ? 120 : 124;
      check(
        height <= limit,
        `${width} px: the header is ${Math.round(height)} px tall (at most ${limit})`,
      );
      for (const path of ["/ayuda", "/pedidos"]) {
        await go(page, path);
        check(
          !(await page
            .getByTestId("delivery-strip")
            .isVisible()
            .catch(() => false)),
          `${width} px: ${path} has no delivery strip`,
        );
      }
      await page.context().close();
    }

    for (const locale of ["es", "en"]) {
      const page = await pageFor(locale === "en" ? "en-US" : "es-CR", 320);
      await go(page, locale === "en" ? "/en" : "/");
      const height = (await page.getByRole("banner").boundingBox())?.height ?? 999;
      check(
        height <= 120,
        `320 px (${locale}): the header is ${Math.round(height)} px tall (at most 120)`,
      );
      await page.context().close();
    }

    const page = await pageFor("es-CR", 390);
    for (const path of ["/pagar", "/ingresar"]) {
      await go(page, path);
      const banner = page.getByRole("banner");
      const back =
        (await banner.getByRole("link", { name: SHELL.es.header.backToCart }).count()) +
        (await banner.getByRole("link", { name: SHELL.es.header.backToShop }).count());
      check(back > 0, `${path}: the closed header links back to the cart or the shop`);
      check((await page.getByRole("search").count()) === 0, `${path}: no search form`);
    }
    await page.getByRole("banner").getByRole("link").first().click();
    await page.waitForURL((u) => new URL(u).pathname === "/");
    await page
      .getByRole("search")
      .first()
      .waitFor({ timeout: 10_000 })
      .catch(() => undefined);
    check(
      (await page.getByRole("search").count()) > 0,
      "after going back to the shop the search form is back",
    );

    // Tab through the header: every focused control is hit by its own centre.
    await go(page, "/");
    let hidden = 0;
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press("Tab");
      hidden += await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return 0;
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return 0;
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        if (y < 0 || y > innerHeight) return 0;
        const hit = document.elementFromPoint(x, y);
        return hit && (hit === el || el.contains(hit)) ? 0 : 1;
      });
    }
    check(
      hidden === 0,
      `25 Tab stops from the top of / at 390 px: ${hidden} hidden under something`,
    );
    await page.context().close();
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
      await page.getByTestId("delivery-code").waitFor();
      check(
        token.test(await kit.text(page.getByTestId("delivery-code"))),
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
        const shown = await kit.text(page.locator("body"));
        check(
          (await page.getByTestId("delivery-code").count()) === 0 && !token.test(shown),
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
      const box = shopper.getByRole("complementary", { name: words.buy });
      await box.getByRole("button", { name: words.addToCart, exact: true }).click();
      await box.getByRole("status").filter({ hasText: words.added }).waitFor();
      await go(shopper, `${prefix}/carrito`);
      await shopper.locator("main").getByText(long.slice(0, 30)).first().waitFor();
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
