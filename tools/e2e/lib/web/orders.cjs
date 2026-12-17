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
const { coreModule, formatDay } = require("../dates.cjs");

/**
 * The first sentence of what a return request says once it waits for staff,
 * without its period: core's returnRequestedText passed through
 * `orderWords.fromCore`, as the shop draws it (core-words.ts returnRequested):
 * «Recibimos su solicitud» / «We received your request».
 */
function requestReceived() {
  const { returnRequestedText, serviceTarget } = coreModule("service-times");
  const time = serviceTarget("return", "damaged").firstResponse;
  return orderWords.fromCore
    .returnRequested(returnRequestedText("damaged"), time.amount, time.unit)
    .split(".")[0];
}
const REQUEST_RECEIVED = requestReceived();

/**
 * The sentences packages/core writes for the shopper, in the run's language,
 * as the shop draws them (apps/web/src/components/orders/core-words.ts and
 * case-answers.tsx): core's Spanish passed through `orderWords.fromCore`,
 * whose English twin writes the same facts. Journeys compare the order page
 * with these instead of writing the Spanish sentence.
 */
const coreSentences = {
  /** Why an order was cancelled: { title, body, history } (cancellationWords). */
  cancellation(reason, paid, feeKept = null) {
    const { cancellationWords, cancelReasonKind } = coreModule("cancellation");
    const es = cancellationWords(reason, paid, feeKept);
    const kind = cancelReasonKind(reason);
    return {
      title: orderWords.fromCore.cancelTitle(es.title, kind),
      body: orderWords.fromCore.cancelBody(es.body, kind, paid, feeKept ?? ""),
      history: orderWords.fromCore.cancelHistory(es.history, kind),
    };
  },
  /** The reason the database stores for a cancellation it makes itself (core CANCEL_REASON). */
  cancelReason(kind) {
    return coreModule("cancellation").CANCEL_REASON[kind];
  },
  /** The line of an order whose parcels wait to go out again (awaitingNewAttemptLine). */
  awaiting(failedAttempt) {
    const { awaitingNewAttemptLine } = coreModule("lifecycle");
    return orderWords.fromCore.awaiting(awaitingNewAttemptLine(failedAttempt), failedAttempt);
  },
  /** When a shopper's case is resolved by, its day already formatted (myCaseDueText). */
  caseDue(kind, day) {
    return coreModule("complaints").myCaseDueText(kind, day, LOCALE);
  },
  /** A case's kind as its card names it: «Devolución» / «Return» (myCaseKind). */
  caseKind(kind) {
    return coreModule("complaints").myCaseKind(kind, LOCALE);
  },
  /**
   * What the complaint form says once a complaint is filed
   * (complaintFiledText), read from `said`: { reference, answerBy, sentence }
   * when `said` holds that whole sentence for a reference of 8 capitals or
   * digits, or null.
   */
  complaintFiled(said) {
    const { complaintFiledText } = coreModule("complaints");
    const pattern = literalPattern(
      complaintFiledText({ reference: "\u0001", answerBy: "\u0002" }, LOCALE),
    )
      .replace("\u0001", "([0-9A-F]{8})")
      .replace("\u0002", "(.+?)");
    const match = new RegExp(pattern).exec(said);
    return match ? { reference: match[1], answerBy: match[2], sentence: match[0] } : null;
  },
  /**
   * The words of complaintFiledText right around its answer day: the four
   * words before it («a más tardar el» / «you in writing by») and what follows
   * it up to the comma or the period ("" / «at the latest»).
   */
  complaintAnswerDay() {
    const { complaintFiledText } = coreModule("complaints");
    const sentence = complaintFiledText({ reference: "X", answerBy: "\u0002" }, LOCALE);
    const [head, tail] = sentence.split("\u0002");
    return {
      before: head.trim().split(" ").slice(-4).join(" "),
      after: tail.split(/[,.]/)[0].trim(),
    };
  },
  /** What the complaint form promises, as the shop draws it (core-words.ts complaintPromise). */
  complaintPromise() {
    const { COMPLAINT_PROMISE, serviceTarget } = coreModule("service-times");
    const target = serviceTarget("complaint", "*");
    return orderWords.fromCore.complaintPromise(
      COMPLAINT_PROMISE,
      target.firstResponse.amount,
      target.firstResponse.unit,
      target.resolution.amount,
      target.resolution.unit,
    );
  },
  /** The service hours Ayuda states (core serviceHoursText), in the run's language. */
  /**
   * Why the delivery fee stays charged after an attempt at the door, for the
   * fee already written as money (deliveryFeeKeptLine): «El envío (₡1 500) no
   * se devuelve porque fuimos a entregarlo a su dirección.».
   */
  feeKept(fee) {
    const { deliveryFeeKeptLine } = coreModule("lifecycle");
    const es = deliveryFeeKeptLine({
      shipments: [{ status: "returned", attempt_count: 1 }],
      shippingMinor: 1,
      paid: true,
      fee,
    });
    return orderWords.fromCore.feeKept(es, fee);
  },
  /**
   * The start of the cancellation notice's promise of ALL the money back,
   * up to the first word where it differs from the promise of the products'
   * money only: «Le devolvemos lo que pagó por el» / «We will refund what you
   * paid the». A notice that keeps the fee never says it.
   */
  allMoneyBack(reason) {
    const all = coreSentences.cancellation(reason, true).body.split(" ");
    const products = coreSentences.cancellation(reason, true, "\u0000").body.split(" ");
    let i = 0;
    while (i < all.length && all[i] === products[i]) i += 1;
    const start = all.slice(0, i).join(" ").lastIndexOf(". ");
    return all
      .slice(0, i + 1)
      .join(" ")
      .slice(start + 2);
  },
  serviceHours() {
    return coreModule("service-times").serviceHoursText(undefined, { locale: LOCALE });
  },
  /**
   * What a case card says with no written answer (myCaseNoAnswerText), for
   * the item and the day of the decision already formatted.
   */
  caseNoAnswer(item, decisionDay) {
    return coreModule("complaints").myCaseNoAnswerText(item, decisionDay, LOCALE);
  },
};

/** A string as a regular expression that matches it literally. */
const literalPattern = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A sentence with one amount in colones, as a pattern: `amountPattern(
 * orderWords.payment.due)` matches «Falta el pago de ₡12 500» / «Payment of
 * ₡12 500 due», whatever the amount.
 */
const amountPattern = (form) =>
  new RegExp(
    literalPattern(form("\u0000")).replace("\u0000", "₡[0-9](?:[0-9 \u00a0\u202f]*[0-9])?"),
  );

/**
 * One case card of «Sus consultas sobre este pedido» (the text of
 * orderCasesText): the card of `kind` («Devolución 1A2B3C4D …») up to the
 * next card, each card starting with its kind's word (core myCaseKind) and
 * the case's 8-character reference. "" when there is none.
 */
function caseCard(casesText, kind) {
  const kinds = ["complaint", "return", "report", "contact"]
    .map((k) => literalPattern(coreSentences.caseKind(k)))
    .join("|");
  const own = literalPattern(coreSentences.caseKind(kind));
  return (
    new RegExp(`${own} [0-9A-F]{8}.*?(?= (?:${kinds}) [0-9A-F]{8}|$)`).exec(casesText)?.[0] ?? ""
  );
}

/**
 * The words that promise an answer, in the run's language: the words core's
 * two answer promises to a shopper begin alike with («le respondemos» /
 * «we will answer»: a complaint's due day, myCaseDueText, and a return's
 * first answer, returnRequestedText), without their first word, the person
 * («respondemos» / «will answer»), compared without capitals.
 */
function answerPromise() {
  const due = coreSentences.caseDue("complaint", "\u0000").split("\u0000")[0];
  const { returnRequestedText } = coreModule("service-times");
  const time = coreModule("service-times").serviceTarget("return", "damaged").firstResponse;
  const requested = orderWords.fromCore.returnRequested(
    returnRequestedText("damaged"),
    time.amount,
    time.unit,
  );
  const second = requested.split(". ")[1].toLowerCase().split(/\s+/);
  const first = due.toLowerCase().trim().split(/\s+/);
  const same = [];
  for (let i = 0; i < first.length && first[i] === second[i]; i += 1) same.push(first[i]);
  if (same.length === 0) throw new Error(`no shared answer promise in «${due}» and «${requested}»`);
  if (same.length < 2) throw new Error(`no answer promise after its person in «${due}»`);
  return same.slice(1).join(" ");
}

/**
 * The words of an order coming back that promise money back, in the run's
 * language: the words after the last comma of the order page's promise,
 * before its amount (condition.backMoney: «le devolvemos» / «we will
 * refund»), compared without capitals.
 */
function refundPromise() {
  const lead = orderWords.condition.backMoney("\u0000", false).split("\u0000")[0];
  return lead
    .slice(lead.lastIndexOf(",") + 1)
    .trim()
    .toLowerCase();
}

/**
 * The words the list's line of an order being cancelled adds when money
 * comes back, that the same line for an unpaid order lacks (condition
 * listLine: «entonces», «devolvemos», «dinero» / «then», «we», «refund»,
 * «your», «money»), without capitals.
 */
function listRefundWords() {
  const words = (line) =>
    line
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .filter(Boolean);
  const unpaid = new Set(words(orderWords.condition.listLine(true, false)));
  return [...new Set(words(orderWords.condition.listLine(true, true)))].filter(
    (word) => !unpaid.has(word),
  );
}

/**
 * The verb of the promise of money back that an order being cancelled adds
 * to its list line: the longest of listRefundWords() that refundPromise()
 * also says («devolvemos» / «refund»), for a check that it appears nowhere,
 * not even inside a longer word, without capitals.
 */
function refundWord() {
  const promise = refundPromise().split(/\s+/);
  const shared = listRefundWords().filter((word) => promise.includes(word));
  if (shared.length === 0) throw new Error(`no refund verb in «${refundPromise()}»`);
  return shared.reduce((longest, word) => (word.length > longest.length ? word : longest));
}

/**
 * How the order page's arrival between two days begins, up to the word that
 * tells it from the arrival on one day (tracking.arrivesBetween against
 * tracking.arrives): «Llega entre» / «Arrives between».
 */
function arrivesBetweenLead() {
  const words = (sentence) => sentence.split("\u0000")[0].trim().split(" ");
  const one = words(orderWords.tracking.arrives("\u0000"));
  const two = words(orderWords.tracking.arrivesBetween("\u0000", "\u0001"));
  let same = 0;
  while (same < two.length && two[same] === one[same]) same += 1;
  return two.slice(0, same + 1).join(" ");
}

/** Whether `text` has any of `words` as a whole word, without capitals. */
function hasAnyWord(text, words) {
  const own = new Set(text.toLowerCase().split(/[^\p{L}]+/u));
  return words.some((word) => own.has(word));
}

/**
 * What the order page's promise adds when the delivery fee comes back too
 * (condition.backMoney with the fee against without it), without the commas
 * around it: «el envío incluido» / «delivery included».
 */
function feeIncluded() {
  const withFee = orderWords.condition.backMoney("\u0000", true);
  const without = orderWords.condition.backMoney("\u0000", false);
  let start = 0;
  while (withFee[start] === without[start]) start += 1;
  let end = 0;
  while (withFee.at(-1 - end) === without.at(-1 - end)) end += 1;
  return withFee.slice(start, withFee.length - end).replace(/^[\s,]+|[\s,]+$/g, "");
}

/**
 * What core says of an order whose parcels came back («Cancelamos su pedido
 * porque los paquetes regresaron sin entregarse», «Cancelado: los paquetes
 * regresaron sin entregarse»): the end its title and its history line share,
 * without its subject, the first two words («regresaron sin entregarse» /
 * «came back without being delivered»), without capitals.
 */
function cameBackWords() {
  const back = coreSentences.cancellation(coreSentences.cancelReason("returned"), true);
  const title = back.title.toLowerCase().split(" ");
  const history = back.history.toLowerCase().split(" ");
  const shared = [];
  while (title.length && title.at(-1) === history.at(-1)) {
    shared.unshift(title.pop());
    history.pop();
  }
  if (shared.length < 3) throw new Error(`no shared words after a subject in «${back.title}»`);
  return shared.slice(2).join(" ");
}

/**
 * The words the not-found answers of an order and of a document begin alike
 * with («No encontramos ese» / «We could not find that»).
 */
function notFoundLead() {
  const order = orderWords.notFound.orderTitle.split(" ");
  const document = orderWords.notFound.documentTitle.split(" ");
  const same = [];
  for (let i = 0; i < order.length && order[i] === document[i]; i += 1) same.push(order[i]);
  return same.join(" ");
}

/**
 * Pieces of the order page's sentences about Yuntera's own document
 * (orderWords.invoices), for checks that a sentence is NOT said:
 *   promise  the words that open the promise of a document («Le emitiremos» /
 *            «We will issue»: onPayment up to the document)
 *   soonEnd  how the sentence of a document on its way ends, after what it
 *            shares with the sentence of one not set up yet («estará aquí en
 *            unos minutos» / «will be here in a few minutes»)
 */
function invoicePieces() {
  const mark = "\u0000";
  const words = orderWords.invoices;
  const soon = words.soon(mark).split(mark)[1].trim().split(" ");
  const notReady = words.notReady(mark, true).split(mark)[1].trim().split(" ");
  let shared = 0;
  while (shared < soon.length && soon[shared] === notReady[shared]) shared += 1;
  return {
    promise: words.onPayment(mark).split(mark)[0].trim(),
    soonEnd: soon.slice(shared).join(" ").replace(/\.$/, ""),
  };
}

/** A day as the shop writes it in the run's language (core formatDay). */
const shopDay = (value, options) => formatDay(value, { ...options, locale: LOCALE });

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

/** The order page's «Paquetes» section (each parcel, its stamp and its line), as one line. */
const orderParcels = (page) =>
  text(main(page).getByRole("region", { name: orderWords.packages.title, exact: true }));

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
  coreSentences,
  shopDay,
  caseCard,
  amountPattern,
  refundPromise,
  cameBackWords,
  listRefundWords,
  refundWord,
  arrivesBetweenLead,
  hasAnyWord,
  feeIncluded,
  answerPromise,
  notFoundLead,
  invoicePieces,
  requestReceived,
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
  orderParcels,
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
