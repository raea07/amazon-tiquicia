// Shopper journey: search, product, cart, sign-in, checkout, payment, orders, phone width.
//
// A journey drives the real app in a real browser against a freshly seeded
// database. It fails when a step does not arrive where it should, when the
// browser logs an error, or when any response is a 5xx.

const { chromium } = require("playwright");
const web = require("../lib/web.cjs");
const kit = require("../lib/kit.cjs");
const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();
const BASE = web.BASE;
const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";
const log = (...a) => console.log(...a);
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://postgres:postgres@127.0.0.1:5432/yuntera_local";

/** The id of an electronic document of another shopper's order. */
function othersDocument() {
  const run = require("node:child_process").spawnSync(
    "psql",
    [
      DATABASE_URL,
      "-X",
      "-q",
      "-t",
      "-A",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      `select i.id from public.electronic_invoices i
         join public.orders o on o.id = i.order_id join auth.users u on u.id = o.user_id
        where u.email <> 'comprador@yuntera.example' order by i.created_at limit 1`,
    ],
    { encoding: "utf8" },
  );
  const id = run.stdout.trim();
  if (run.status !== 0 || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new Error(`no document of another shopper: ${run.stderr}`);
  }
  return id;
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    locale: "es-CR",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 200)));
  page.on("response", (r) => {
    if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });

  // 1. Home
  await web.open(page, "/");
  const home = await web.homeSummary(page);
  log("home title:", home.title);
  log("home h1:", home.heading);
  log("home product cards:", home.cards);
  log("header cart/account:", await web.accountNav(page));
  await page.screenshot({ path: SHOTS + "/01-home.png", fullPage: true });

  // 2. Search with a typo
  await web.search(page, "licuadra");
  log('search "licuadra":', await web.cardTitles(page));

  // 3. Search "laptop" – the laptop must come before the backpack
  await web.open(page, "/buscar?q=laptop");
  log(
    'search "laptop":',
    (await web.cardTitles(page)).map((t) => t.slice(0, 40)),
  );
  await page.screenshot({ path: SHOTS + "/02-search.png", fullPage: true });

  // 4. Product page with two offers
  await web.open(page, "/p/audifonos-inalambricos-nimbo-aire");
  const product = await web.productSummary(page);
  log("pdp h1:", product.heading);
  log("buy box:", product.buyBox.slice(0, 260));
  log("other offers:", product.otherOffers);
  log("reviews listed:", product.reviews);
  // The rating's stars are drawn beside the words and hidden from assistive technology.
  const stars = await web.productRatingStars(page);
  log("rating stars:", stars);
  if (stars.count !== 1 || stars.hidden !== "true" || !(stars.score > 0) || !(stars.width > 0))
    errors.push(`product rating stars: ${JSON.stringify(stars)}`);
  await page.screenshot({ path: SHOTS + "/03-product.png", fullPage: true });

  // 5. Add to cart
  await web.addToCart(page);
  await web.open(page, "/p/cafe-molido-tarrazu-340g");
  await web.addToCart(page, { quantity: 2 });

  // 6. Cart
  await web.open(page, "/carrito");
  const cart = await web.cartSummary(page);
  log("cart lines:", cart.lines);
  log("cart summary:", cart.summary.slice(0, 220));
  await page.screenshot({ path: SHOTS + "/04-cart.png", fullPage: true });

  // 7. Checkout requires sign-in
  await web.continueToCheckout(page);
  await page.waitForURL(/ingresar/);
  log("redirected to sign-in:", page.url().replace(BASE, ""));
  await web.fillSignInForm(page, "comprador@yuntera.example", "wrong-password");
  const refused = await web.signInError(page);
  log("wrong password message:", refused.message);
  log("email kept after the error:", refused.email);
  log("password cleared after the error:", refused.passwordCleared);
  await web.fillSignInForm(page, "comprador@yuntera.example", PASSWORD);
  await page.waitForURL((u) => web.plainPath(u) === "/pagar");
  const checkout = await web.checkoutSummary(page);
  log("checkout summary:", checkout.summary.slice(0, 330));
  log("payment methods preselected:", checkout.preselected);
  await page.screenshot({ path: SHOTS + "/05-checkout.png", fullPage: true });

  // 8. Confirm without choosing a payment method -> browser validation blocks it
  await web.confirmOrder(page);
  await page.waitForTimeout(300);
  log("still on checkout without payment method:", page.url().includes("/pagar"));

  // 9. Pay by SINPE
  await web.choosePayment(page, "sinpe_movil");
  await web.confirmOrder(page);
  const orderHeading = await web.waitForOrderPage(page);
  const orderUrl = page.url();
  log("order page:", orderUrl.replace(BASE, ""));
  log("order h1:", orderHeading);
  log("stale pages kept hidden:", await web.hiddenHeadings(page));
  log("payment box:", (await web.paymentDue(page)).slice(0, 200));
  await web.shopShot(page, `${SHOTS}/06-order-pending.png`);

  // 10. Simulate payment
  await web.simulatePayment(page);
  log("after payment header:", (await web.orderHeading(page)).slice(0, 120));
  log("PIN shown:", /^\d{4}$/.test(await web.deliveryPin(page)));
  await web.shopShot(page, `${SHOTS}/07-order-paid.png`);

  // 11. Cart is empty afterwards; orders list
  await web.open(page, "/pedidos");
  log("orders listed:", await web.orderCount(page));
  await web.shopShot(page, `${SHOTS}/07b-orders.png`);
  log("cart badge:", await web.cartBadge(page));

  // 12. Someone else's order or document -> the same answer as one that does
  // not exist, in the order pages' own words (nothing tells that it exists).
  const notFound = web.orderWords.notFound;
  const answers = [];
  for (const [path, title] of [
    ["/pedidos/YT-100012", notFound.orderTitle],
    ["/pedidos/YT-999999", notFound.orderTitle],
    [`/comprobantes/${othersDocument()}`, notFound.documentTitle],
    ["/comprobantes/7d9f0c1e-4b6a-4a2f-9c3d-1a2b3c4d5e6f", notFound.documentTitle],
  ]) {
    const response = await web.open(page, path);
    const answer = await web.orderNotFoundAnswer(page);
    log(
      path.startsWith("/pedidos/YT-1") ? "other shopper order ->" : `${path} ->`,
      response.status(),
      answer?.title,
    );
    if (answer?.title !== title) errors.push(`${path}: shows «${answer?.title}», not «${title}»`);
    answers.push({ path, status: response.status(), main: answer?.main });
  }
  for (const [a, b] of [
    [answers[0], answers[1]],
    [answers[2], answers[3]],
  ]) {
    if (a.status !== b.status || a.main !== b.main) {
      errors.push(`${a.path} and ${b.path} answer differently (${a.status}, ${b.status})`);
    }
  }

  // 13. Mobile viewport
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    locale: "es-CR",
    isMobile: true,
    hasTouch: true,
  });
  const m = await phone.newPage();
  await web.open(m, "/");
  const overflow = await kit.overflowPx(m);
  log("mobile horizontal overflow px:", overflow);
  if (overflow !== 0) errors.push(`390 px: the home page scrolls ${overflow} px sideways`);
  await m.screenshot({ path: SHOTS + "/08-mobile-home.png", fullPage: false });
  await web.open(m, "/p/laptop-14-nimbo-libro");
  const productOverflow = await kit.overflowPx(m);
  log("mobile pdp overflow px:", productOverflow);
  if (productOverflow !== 0) {
    errors.push(`390 px: the product page scrolls ${productOverflow} px sideways`);
  }
  await m.screenshot({ path: SHOTS + "/09-mobile-product.png", fullPage: true });

  log("\nERRORS:", errors.length ? errors : "none");
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error("FAILED:", e.message.slice(0, 600));
  process.exit(1);
});
