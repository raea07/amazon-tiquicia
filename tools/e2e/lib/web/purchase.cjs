// Screen steps of the shop (apps/web) for the cart and checkout.
// Split out of tools/e2e/lib/web.cjs without a change of behaviour, so each
// page group of the rebuild edits only its own area's file; web.cjs
// re-exports every area (rule 20.5.4 of docs/brand/system/SISTEMA.md).
//
// How things are found (rule 20.5.1): by role and accessible name, by
// [name=…] for a form field, or by data-testid. Never by a CSS class, never
// by a text match on a container (kit.withValue matches a data value only).

const { settledText } = require("../settle.cjs");
const kit = require("../kit.cjs");
const {
  text,
  main,
  field,
  button,
  link,
  testid,
  fillSignIn,
  mainText,
  alertText,
} = require("../kit.cjs");
const { PASSWORD, LOCALE, open, plainPath } = require("./shell.cjs");
const { addToCart } = require("./catalogue.cjs");
const { waitForOrderPage, simulatePayment } = require("./orders.cjs");

// The purchase pages' words in the run's language, from the module the shop
// uses (packages/i18n/src/web/purchase; no run-time import, so plain Node
// loads it as it is).
const PURCHASE = `${__dirname}/../../../../packages/i18n/src/web/purchase`;
const words = LOCALE === "en" ? require(`${PURCHASE}/en.ts`).en : require(`${PURCHASE}/es.ts`).es;

/** How many lines the cart has and what its summary says. */
async function cartSummary(page) {
  return {
    lines: await main(page).locator("ul > li").count(),
    summary: await text(page.getByRole("complementary", { name: words.cart.summary.title })),
  };
}

/** «Continuar con la compra» from the cart. */
const continueToCheckout = (page) => link(main(page), words.cart.summary.continue).click();

const checkoutSummaryBox = (page) =>
  page.getByRole("complementary", { name: words.checkout.summary.title });

/** The checkout page once it shows its summary: the summary and how many payment methods start chosen. */
async function checkoutSummary(page) {
  await checkoutSummaryBox(page).waitFor();
  return {
    summary: await text(checkoutSummaryBox(page)),
    preselected: await page.locator('[name="paymentMethod"]:checked').count(),
  };
}

/** Chooses a payment method on the checkout page (by its value: sinpe_movil, card…). */
const choosePayment = (page, method) =>
  page.locator(`input[name="paymentMethod"][value="${method}"]`).check();

/** «Confirmar pedido por ₡…». */
const confirmOrder = (page) => testid(page, "checkout-confirm").click();

const cartSummaryBox = (page) =>
  page.getByRole("complementary", { name: words.cart.summary.title });

/** The cart's summary once it says there is nothing to buy, as one line. */
async function cartNothingToBuy(page, timeout = 30_000) {
  await testid(cartSummaryBox(page), "cart-nothing-to-buy").waitFor({ timeout });
  return text(cartSummaryBox(page));
}

/** The arrival date the cart's summary gives now (opens the cart, waits for the date). */
async function cartArrival(page) {
  await open(page, "/carrito", "load");
  const date = testid(cartSummaryBox(page), "cart-arrival").first();
  await date.waitFor({ timeout: 30_000 });
  return text(date);
}

/** The first saved address offered at checkout: whether there is one and whether it can be chosen. */
async function firstCheckoutAddress(page) {
  const radio = field(page, "addressId").first();
  const count = await radio.count();
  return { count, disabled: count ? await radio.isDisabled() : true };
}

/** Puts the product of the buy box in the cart and goes through sign-in to checkout. */
async function checkoutSignedOut(page, slug, email, password = PASSWORD) {
  await open(page, `/p/${slug}`);
  await addToCart(page);
  await open(page, "/carrito");
  await continueToCheckout(page);
  await page.waitForURL(/ingresar/);
  await fillSignIn(page, email, password);
  await page.waitForURL((u) => plainPath(u) === "/pagar");
}

/** Chooses SINPE Móvil and confirms; returns the refusal checkout shows for too many unpaid orders. */
async function confirmRefusedForUnpaid(page) {
  await choosePayment(page, "sinpe_movil");
  await confirmOrder(page);
  // packages/db's too_many_unpaid_orders message in the run's language (that
  // module has run-time imports, so plain Node cannot load it here).
  const unpaid =
    LOCALE === "en" ? "several orders waiting for payment" : "varios pedidos esperando el pago";
  await kit.waitForMessage(main(page), unpaid, { roles: "alert" });
  return alertText(page);
}

/** Opens checkout and waits for its summary. */
async function openCheckout(page) {
  await open(page, "/pagar");
  await checkoutSummaryBox(page).waitFor();
}

const facturaBox = (page) => field(main(page), "factura");

/** Whether checkout offers a factura (its box), whether it is ticked, and how many cédula fields show. */
async function facturaOffer(page) {
  const offered = await facturaBox(page).count();
  return {
    offered,
    ticked: offered ? await facturaBox(page).isChecked() : false,
    numberFields: await field(main(page), "facturaNumero").count(),
  };
}

/** Ticks «factura» and fills it in. */
async function askForFactura(page, { kind, number, name, email }) {
  await facturaBox(page).check();
  await field(main(page), "facturaTipo").selectOption(kind);
  await field(main(page), "facturaNumero").fill(number);
  await field(main(page), "facturaNombre").fill(name);
  if (email !== undefined) await field(main(page), "facturaCorreo").fill(email);
}

/** Types another cédula number in the factura fields. */
const typeFacturaNumber = (page, number) => field(main(page), "facturaNumero").fill(number);

/** What checkout keeps after a refusal: the factura name, the factura box, the payment method chosen. */
async function checkoutKept(page, method) {
  return {
    name: await field(main(page), "facturaNombre").inputValue(),
    factura: await facturaBox(page).isChecked(),
    method: await page.locator(`input[name="paymentMethod"][value="${method}"]`).isChecked(),
  };
}

/** The checkout summary, as one line. */
const checkoutSummaryText = (page) => text(checkoutSummaryBox(page));

/** Buys one unit of a product with this payment method and lands on the order page; returns the order number. */
async function buy(page, slug, method) {
  await open(page, `/p/${slug}`, "load");
  await addToCart(page);
  await open(page, "/pagar", "load");
  const radio = page.locator(`input[name="paymentMethod"][value="${method}"]`);
  await radio.waitFor();
  await radio.check();
  await confirmOrder(page);
  // The order page at its address in the run's language, with its «Pedido YT-» / «Order YT-» h1.
  await waitForOrderPage(page);
  return plainPath(page.url()).split("/")[2];
}

/** The first line of the cart, as one line. */
const firstCartLine = (page) => text(main(page).locator("ul > li").first());

/** When the cart says the other shop's offer would arrive. */
const cartAlternativeArrival = (page) =>
  text(testid(main(page).locator("ul > li").first(), "cart-alternative-arrival"));

/** In the cart, swaps to the other shop's offer and waits for the line to name it. */
async function swapToOffer(page, shop) {
  await button(main(page), words.cart.unavailable.swap(shop)).click();
  await settledText(
    main(page).locator("ul > li").first(),
    (t) => t.includes(words.cart.soldBy(shop)),
    {
      what: "the cart line",
    },
  );
}

/** How many «Continuar con la compra» links the cart offers. */
const checkoutLinks = (page) =>
  main(page).getByRole("link", { name: words.cart.summary.continue }).count();

/**
 * From the cart: «Continuar con la compra», signs in, pays by this method,
 * confirms and simulates the payment; returns the order page's main as one line.
 */
async function checkoutSignedOutAndPay(page, email, method) {
  await continueToCheckout(page);
  await page.waitForURL(/ingresar/);
  await fillSignIn(page, email, PASSWORD);
  await page.waitForURL((u) => plainPath(u) === "/pagar");
  await choosePayment(page, method);
  await confirmOrder(page);
  await waitForOrderPage(page);
  await simulatePayment(page);
  return mainText(page);
}

/**
 * The words the cart's arrival on one day and between two days begin alike
 * with (purchaseWords.arrives and arrivesBetween): «Llega» / «Arrives», for a
 * check that no arrival day is said at all.
 */
function arrivalLead() {
  const lead = (sentence) => sentence.split("\u0000")[0].trim().split(" ");
  const one = lead(words.arrives("\u0000"));
  const two = lead(words.arrivesBetween("\u0000", "\u0001"));
  const same = [];
  for (let i = 0; i < one.length && one[i] === two[i]; i += 1) same.push(one[i]);
  if (same.length === 0) throw new Error(`no shared start in «${one.join(" ")}»`);
  return same.join(" ");
}

module.exports = {
  arrivalLead,
  // The purchase pages' words in the run's language, for journey lines that compare them.
  purchaseWords: words,
  cartSummary,
  continueToCheckout,
  checkoutSummary,
  choosePayment,
  confirmOrder,
  cartSummaryBox,
  cartNothingToBuy,
  cartArrival,
  firstCheckoutAddress,
  checkoutSignedOut,
  confirmRefusedForUnpaid,
  openCheckout,
  facturaOffer,
  askForFactura,
  typeFacturaNumber,
  checkoutKept,
  checkoutSummaryText,
  buy,
  firstCartLine,
  cartAlternativeArrival,
  swapToOffer,
  checkoutLinks,
  checkoutSignedOutAndPay,
};
