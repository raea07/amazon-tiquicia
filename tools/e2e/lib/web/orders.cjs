// Screen steps of the shop (apps/web) for the shopper's orders, an order's page (payment, returns, documents,
// cancelling), the complaint form and «Sus consultas».
// Split out of tools/e2e/lib/web.cjs without a change of behaviour, so each
// page group of the rebuild edits only its own area's file; web.cjs
// re-exports every area (rule 20.5.4 of docs/brand/system/SISTEMA.md).
//
// How things are found (rule 20.5.1): by role and accessible name, by
// [name=…] for a form field, or by data-testid. Never by a CSS class, never
// by a text match on a container (kit.withValue matches a data value only).
//
// The words of these pages are read from packages/i18n web/orders in the
// run's language (E2E_LOCALE), the module the shop itself uses (§19.5).

const { settledText } = require("../settle.cjs");
const { squash, text, main, field, button, link, testid, withValue } = require("../kit.cjs");
const { LOCALE, localPath, open, plainPath, timesSaid } = require("./shell.cjs");

const I18N = `${__dirname}/../../../../packages/i18n/src`;
/** The orders pages' words in the run's language: `orderWords.history.title`. */
const orderWords = require(`${I18N}/web/orders/${LOCALE}.ts`)[LOCALE];

/** «Pedido» / «Order»: the start of an order page's h1. */
const ORDER_TITLE = orderWords.order.title("").trim();
/** «Pedido YT-» / «Order YT-». */
const ORDER_HEADING = orderWords.order.title("YT-");
/** «con tarjeta» / «by card»: the end of the card payment's button. */
const BY_CARD = orderWords.payment.payByCard("₡1").split("₡1")[1].trim();
/** «Le contactaremos para recoger el producto»: the approved return's next step. */
const WILL_CONTACT = orderWords.returns.approved.split(". ")[1].split(",")[0];
/** The start of what a return request says once it waits for staff (core's returnRequestedText in Spanish). */
const REQUEST_RECEIVED =
  LOCALE === "en"
    ? orderWords.fromCore.returnRequested("", 1, "working_days").split(".")[0]
    : "Recibimos su solicitud";

/** Waits for an order page after checkout and returns its heading. */
async function waitForOrderPage(page) {
  await page.waitForURL((u) => /^\/pedidos\/YT-/.test(plainPath(u)));
  const heading = page.getByRole("heading", { level: 1, name: ORDER_HEADING });
  await heading.waitFor();
  return heading.innerText();
}

/** What the order page asks to pay, as one line. */
const paymentDue = (page) => text(testid(page, "payment-due").first());

/** «Simular pago» (sandbox) and waits for the delivery code to appear. */
async function simulatePayment(page) {
  await button(page, orderWords.payment.simulate).click();
  await testid(page, "delivery-code").waitFor({ timeout: 15000 });
}

/** The first heading of the order page, as one line. */
const orderHeading = async (page) =>
  squash(
    await page
      .getByRole("heading", { level: 1 })
      .first()
      .innerText()
      .catch(() => "?"),
  );

/**
 * The delivery code the order page shows to its shopper: the digits of the
 * code block (its title and sentence carry none).
 */
const deliveryPin = async (page) =>
  ((await testid(page, "delivery-pin").first().innerText()).match(/\d{4,}/) ?? [""])[0];

/** How many orders «Mis pedidos» lists. */
const orderCount = (page) => main(page).locator("ul > li").count();

/** Opens one of the shopper's orders. */
const openOrder = (page, number, waitUntil = "networkidle") =>
  open(page, `/pedidos/${number}`, waitUntil);

/** Why the order was cancelled, as the order page says it (waits for it). */
async function cancelReason(page, timeout = 30_000) {
  const why = testid(page, "order-cancel-reason");
  await why.waitFor({ timeout });
  return text(why);
}

/** The order page's history, as one line. */
const orderHistory = (page) =>
  text(main(page).getByRole("region", { name: orderWords.history.title }));

/** The «Presentar un reclamo» link of the order page (for its size). */
const claimLink = (page) => link(main(page), orderWords.help.complaint).first();

/**
 * The notice on an order page that a review was withdrawn, once it is shown.
 * Picked among the page's status messages by its title.
 */
async function reviewWithdrawnNotice(page) {
  const title = orderWords.products.hiddenReviewTitle;
  const deadline = Date.now() + 15000;
  for (;;) {
    const all = (await main(page).getByRole("status").allInnerTexts()).map(squash);
    const notice = all.find((t) => t.startsWith(title));
    if (notice || Date.now() >= deadline) return notice ?? "";
    await page.waitForTimeout(200);
  }
}

/** The order's heading block (the h1 and what stands beside it), as one line. */
const orderHeadingBlock = (page) =>
  text(main(page).getByRole("heading", { level: 1 }).locator(".."));

/** Waits for the order page's heading (after opening it in a tab). */
const waitForOrderHeading = (page) =>
  main(page).getByRole("heading", { level: 1 }).first().waitFor();

/** The lines of the order's «Productos» section. */
const productLines = (page) =>
  main(page).getByRole("region", { name: orderWords.products.title, exact: true }).locator("li");

/** An order line that can still be returned, by its product's title (seed data). */
const returnableLine = (page, title) =>
  withValue(productLines(page), title).filter({
    has: page.locator('[data-testid="return-open"]'),
  });

/** Asks to return a line (kind, and quantity if given, with a reason). Does not wait for the outcome. */
async function requestReturn(page, title, { kind, quantity, reason }) {
  const line = returnableLine(page, title);
  await testid(line, "return-open").first().click();
  await field(line, "kind").selectOption(kind);
  if (quantity !== undefined) await field(line, "quantity").selectOption(String(quantity));
  await field(line, "reason", "textarea").fill(reason);
  await button(line, orderWords.returns.submit).click();
}

/** The confirmation that the return was received, once it shows. */
async function returnReceived(page) {
  await settledText(main(page), new RegExp(REQUEST_RECEIVED), { what: "the order page" });
  const said = [
    ...(await main(page).locator('[role="status"]').allInnerTexts()),
    ...(await testid(main(page), "return-request").allInnerTexts()),
  ].map(squash);
  return said.find((t) => t.includes(REQUEST_RECEIVED)) ?? "";
}

/** The order line of this product (seed data), with its returns. */
const orderLine = (page, title) => withValue(productLines(page), title).first();

/** The first return request on the line of this product. */
const returnRequest = (page, title) => testid(orderLine(page, title), "return-request").first();

/** The opener of «Retirar la solicitud» on that return (for its size). */
const withdrawOpener = (page, title) => testid(returnRequest(page, title), "return-withdraw");

/** Withdraws the return (its opener already open) and waits for the page to say so. */
async function withdrawReturn(page, title) {
  await button(returnRequest(page, title), orderWords.returns.withdraw).click();
  // The page is redrawn with the request closed as the shopper's own doing.
  await settledText(main(page), new RegExp(orderWords.returns.withdrawn.replace(/\.$/, "")), {
    what: "the order page",
  });
}

/** The return request on the line of this product, as one line. */
const returnRequestText = (page, title) => text(returnRequest(page, title));

/** How many returns can still be withdrawn on the page. */
const withdrawOffers = (page) => testid(main(page), "return-withdraw").count();

/** How many lines of this product can be returned (1 when the form is back). */
const returnableLines = (page, title) => returnableLine(page, title).count();

/** The last return request on the order page that says what happens next («Le contactaremos…»). */
async function returnNextStep(page) {
  await settledText(main(page), new RegExp(WILL_CONTACT), { what: "the order page" });
  const all = (await testid(main(page), "return-request").allInnerTexts()).map(squash);
  return all.filter((t) => t.includes(WILL_CONTACT)).at(-1) ?? "";
}

/** Waits for the delivery code and returns it. */
async function deliveryPinShown(page) {
  await testid(page, "delivery-code").waitFor();
  return deliveryPin(page);
}

/** Opens an order (by its path) and waits for its heading. */
async function openOrderPath(page, path) {
  await open(page, path, "load");
  await page.getByRole("heading", { level: 1, name: ORDER_TITLE }).first().waitFor();
}

/** The order page's «Comprobantes electrónicos», as one line. */
const orderDocuments = (page) =>
  text(main(page).getByRole("region", { name: orderWords.invoices.title }));

/** «Ver comprobante», and waits for the document's page. The document's own words stay Spanish. */
async function openDocument(page, title = "Factura electrónica") {
  await link(main(page), orderWords.invoices.open).first().click();
  await page.waitForURL(/\/comprobantes\//);
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
}

/** Waits for a document's page by its heading. */
const waitForDocument = (page, title = "Factura electrónica") =>
  page.getByRole("heading", { level: 1, name: title }).waitFor();

/** The «Descargar el comprobante» link of a document's page (for its size). */
const downloadLink = (page) => link(main(page), "Descargar el comprobante").first();

/** The order page's «Cancelar el pedido YT-…» (it opens the confirmation dialog). */
const cancelOpener = (page) => button(main(page), orderWords.cancel.open("").trim());

/** «Cancelar el pedido YT-…», then «Sí, cancelar el pedido YT-…» in its dialog. */
async function confirmCancel(page) {
  await cancelOpener(page).click();
  await button(page.getByRole("dialog"), orderWords.cancel.confirm("").trim()).click();
}

/** Cancels the order, and waits for the button to go. */
async function cancelOrder(page) {
  await confirmCancel(page);
  // The page redraws with the order cancelled: the button (and its form) are gone.
  await cancelOpener(page).waitFor({ state: "detached", timeout: 20000 });
}

/** Waits for the order page's «Comprobantes electrónicos». */
const waitForOrderDocuments = (page) =>
  main(page).getByRole("region", { name: orderWords.invoices.title }).waitFor();

/** Opens «Mis pedidos» and returns the row of this order, as one line, once it shows. */
async function orderRow(page, number) {
  // The list prefetches every order's page, so it is never idle for long: wait for the row.
  await open(page, "/pedidos", "load");
  const row = main(page)
    .locator("li")
    .filter({ has: page.locator(`a[href="${localPath(`/pedidos/${number}`)}"]`) })
    .first();
  await row.waitFor();
  return text(row);
}

/** What the order page says it refunds in total (when it lists more than one refund). */
const refundTotal = (page) => text(testid(page, "refund-total"));

/** Waits for the order page's cancellation notice and returns it. */
const cancelNotice = (page) => cancelReason(page);

/** Reloads an order page and waits until its streamed content is on screen. */
async function reloadOrder(page) {
  await page.reload({ waitUntil: "load" });
  await page.getByRole("heading", { level: 1, name: ORDER_HEADING }).first().waitFor();
  await page.waitForTimeout(300);
}

/** Opens (or reloads) an order page and tells whether it shows the delivery code, i.e. it is paid. */
async function orderShowsPaid(page, number) {
  if (!new URL(page.url()).pathname.endsWith(number)) {
    await open(page, `/pedidos/${number}`, "load");
  } else {
    await page.reload({ waitUntil: "load" });
  }
  await page.getByRole("heading", { level: 1, name: ORDER_HEADING }).first().waitFor();
  await page.waitForTimeout(300);
  return deliveryCodeShown(page);
}

/** Whether the page shows the delivery code now. */
const deliveryCodeShown = async (page) => (await testid(page, "delivery-code").count()) > 0;

/** Whether the order page offers to simulate the payment (only in the sandbox). */
const simulationOffered = async (page) =>
  (await page.getByRole("button", { name: orderWords.payment.simulate }).count()) > 0;

/** «Pagar … con tarjeta», and waits for the gateway's page. */
async function payByCard(page, gateway) {
  await button(main(page), BY_CARD).click();
  await page.waitForURL((u) => u.href.startsWith(`${gateway}/pay/`));
}

/** «Intentar de nuevo» after a failed payment, and waits for the gateway's page. */
async function retryPayment(page, gateway) {
  await button(main(page), orderWords.payment.retrySinpe).click();
  await page.waitForURL((u) => u.href.startsWith(`${gateway}/pay/`));
}

/** «Pagar … con tarjeta» when the gateway cannot prepare a payment (no page to go to). */
const tryCardWithoutGateway = (page) => button(main(page), BY_CARD).click();

/** On the gateway's test page: the bank's extra step, passed. */
async function gatewayChallengePass(page) {
  await testid(page, "fake-challenge").click();
  await testid(page, "fake-3ds").waitFor();
}

/** On the gateway's test page: the extra step's «pass». */
const gatewayPass3ds = (page) => testid(page, "fake-3ds-pass").click();

/** On the gateway's test page: the card is declined. */
const gatewayDecline = (page) => testid(page, "fake-decline").click();

/** On the gateway's test page: the card is approved. */
const gatewayApprove = (page) => testid(page, "fake-approve").click();

/** Whether the order page says the payment was received (once). */
const paymentReceivedNotices = (page) => timesSaid(page, orderWords.order.paidTitle);

/** Whether the order page says the payment did not go through. */
const paymentFailedShown = async (page) =>
  (await timesSaid(page, orderWords.payment.failedTitle)) > 0;

/** Whether the order page says the payment could not be prepared. */
const paymentNotPreparedShown = async (page) =>
  (await timesSaid(page, orderWords.payment.errorTitle)) > 0;

/** The SINPE Móvil form: who pays (kind, number) and from which phone. Fields left out stay. */
async function fillSinpe(page, { kind, number, phone }) {
  if (kind !== undefined) await field(main(page), "kind").selectOption(kind);
  if (number !== undefined) await field(main(page), "number").fill(number);
  if (phone !== undefined) await field(main(page), "phone").fill(phone);
}

/** What the SINPE form holds: kind and number. */
async function sinpeTyped(page) {
  return {
    kind: await field(main(page), "kind").inputValue(),
    number: await field(main(page), "number").inputValue(),
  };
}

/** The SINPE form's «who pays» field (for its size). */
const sinpeKindField = (page) => field(main(page), "kind");

/** Waits for the SINPE form's button. */
const waitForSinpeForm = (page) => button(main(page), orderWords.payment.sinpeShow).waitFor();

/** «Ver los datos para transferir». */
const askSinpeDetails = (page) => button(main(page), orderWords.payment.sinpeShow).click();

/** Waits for the number to transfer to, and returns it. */
async function sinpeNumber(page) {
  await testid(page, "sinpe-number").waitFor();
  return text(testid(page, "sinpe-number"));
}

/** Cancels a paid order, and waits for its refund to show. */
async function cancelPaidOrder(page) {
  await confirmCancel(page);
  // The cancel form goes once the order is cancelled; its refund takes its place.
  await page.locator('[data-testid="refund"]:visible').first().waitFor();
}

/** The order's first refund, as one line. */
const firstRefund = (page) => text(testid(page, "refund").first());

/** The order page's summary, as one line. */
const orderSummary = (page) =>
  text(main(page).getByRole("region", { name: orderWords.summary.title, exact: true }));

/** From an order's page, «Presentar un reclamo», and waits for the form. */
async function startComplaintFromOrder(page) {
  await claimLink(page).click();
  await page.waitForURL((u) => plainPath(u) === "/reclamo");
  await page.waitForLoadState("networkidle");
}

/** Opens the complaint form for an order. */
const openComplaintForm = (page, orderNumber) =>
  open(page, `/reclamo?pedido=${encodeURIComponent(orderNumber)}`);

/** The order number the complaint form carries. */
const complaintOrderNumber = (page) => field(main(page), "orderNumber").inputValue();

/** What the complaint form promises (the times of the acknowledgement and the answer). */
const complaintPromise = (page) => text(testid(main(page), "complaint-promise"));

/** Chooses what the complaint is about and types it. */
async function fillComplaint(page, { category, description }) {
  await field(main(page), "category", "select").selectOption(category);
  await field(main(page), "description", "textarea").fill(description);
}

/** «Enviar el reclamo», and returns what the page says once it is filed. */
async function sendComplaint(page) {
  await button(main(page), orderWords.complaint.submit).click();
  const filed = testid(main(page), "complaint-filed");
  await filed.waitFor({ timeout: 30_000 });
  return text(filed);
}

/** The «Ver sus consultas» link shown once a complaint is filed (for its size). */
const myCasesLinkAfterFiling = (page) =>
  link(testid(main(page), "complaint-filed"), orderWords.complaint.myCases);

/** Opens «Sus consultas» in the account. */
const openMyCases = (page) => open(page, "/cuenta/casos");

/** The shopper's cases on an order's page, as one line. */
const orderCasesText = (page) =>
  text(main(page).getByRole("region", { name: orderWords.cases.onOrder }));

/**
 * The not-found answer of an order or document page: its h1 and everything
 * the page's main shows, once the answer is drawn (data-testid
 * order-not-found). Null when the page shows something else.
 */
async function orderNotFoundAnswer(page) {
  const answer = testid(page, "order-not-found");
  const shown = await answer
    .waitFor({ timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) return null;
  return {
    title: await text(answer.getByRole("heading", { level: 1 })),
    main: await text(main(page)),
  };
}

module.exports = {
  orderNotFoundAnswer,
  orderWords,
  waitForOrderPage,
  paymentDue,
  simulatePayment,
  orderHeading,
  deliveryPin,
  orderCount,
  openOrder,
  cancelReason,
  orderHistory,
  claimLink,
  reviewWithdrawnNotice,
  orderHeadingBlock,
  waitForOrderHeading,
  requestReturn,
  returnReceived,
  withdrawOpener,
  withdrawReturn,
  returnRequestText,
  withdrawOffers,
  returnableLines,
  returnNextStep,
  deliveryPinShown,
  openOrderPath,
  orderDocuments,
  openDocument,
  waitForDocument,
  downloadLink,
  cancelOrder,
  waitForOrderDocuments,
  orderRow,
  refundTotal,
  cancelNotice,
  reloadOrder,
  orderShowsPaid,
  deliveryCodeShown,
  simulationOffered,
  payByCard,
  retryPayment,
  tryCardWithoutGateway,
  gatewayChallengePass,
  gatewayPass3ds,
  gatewayDecline,
  gatewayApprove,
  paymentReceivedNotices,
  paymentFailedShown,
  paymentNotPreparedShown,
  fillSinpe,
  sinpeTyped,
  sinpeKindField,
  waitForSinpeForm,
  askSinpeDetails,
  sinpeNumber,
  cancelPaidOrder,
  firstRefund,
  orderSummary,
  startComplaintFromOrder,
  openComplaintForm,
  complaintOrderNumber,
  complaintPromise,
  fillComplaint,
  sendComplaint,
  myCasesLinkAfterFiling,
  openMyCases,
  orderCasesText,
};
