// Electronic invoices journey. A shopper asks at checkout for a factura in
// their name (a wrong cédula is refused first, and what was typed is kept),
// pays, and their factura for the delivery fee is signed, sent to the fake of
// Hacienda, accepted, and downloadable from the order page; another shopper
// cannot download it. The seller sees the platform's factura for its fees in
// its statements. The shopper cancels the order: the refund produces credit
// notes; the fake rejects the one to the shopper; finance reads Hacienda's
// reason and issues a replacement, which goes out with a new number and is
// accepted; the shopper's factura is then shown as voided by its credit note.
//
// Needs `tools/dev/stack.sh up <lane>`, which starts the invoice worker
// (served as the Edge Functions are, with a throwaway signing key) and the
// fake of Hacienda. Nothing here reaches Hacienda. Fails on any browser error
// or 5xx, like the other journeys.

const { chromium, request } = require("playwright");
const web = require("../lib/web.cjs");
const seller = require("../lib/seller.cjs");
const ops = require("../lib/ops.cjs");
const kit = require("../lib/kit.cjs");
const { word } = require("../lib/words.cjs");
// The invoice's stamp, from packages/core (the same words for every viewer):
// on the shop in the run's language, on the seller centre in Spanish.
const ACCEPTED = word("invoice_status", "accepted", { viewer: "shopper", locale: web.LOCALE });
const SELLER_ACCEPTED = word("invoice_status", "accepted", { viewer: "seller" });
const VOIDED = word("invoice_status", "voided", { viewer: "shopper", locale: web.LOCALE });
const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();

// The readable sheet shows every amount rounded to the céntimo (two decimals
// only when there are céntimos), and its lines add up to its totals.
// Thousands are grouped by U+202F, which the page's text may read as a space.
const AMOUNT = "₡(-?\\d{1,3}(?:[\\u202f ]\\d{3})*(?:,\\d+)?)";
const centimos = (shown) => {
  const [units, cents = ""] = shown.replace(/[\u202f ]/g, "").split(",");
  return Number(units) * 100 + Number(cents.padEnd(2, "0"));
};
const amountsAfter = (text, label) =>
  [...text.matchAll(new RegExp(`${label}\\s*${AMOUNT}`, "g"))].map((m) => m[1]);
function checkSheetAmounts(text, what) {
  const all = [...text.matchAll(new RegExp(AMOUNT, "g"))].map((m) => m[1]);
  check(all.length > 0, `${what}: the sheet shows its amounts`);
  check(
    all.every((a) => !/,\d{3,}$/.test(a) && !/,00$/.test(a)),
    `${what}: every amount is rounded to the céntimo, no ,00 (${all.join(" | ")})`,
  );
  const lines = amountsAfter(text, "Total de la línea").map(centimos);
  const [total] = amountsAfter(text, "Total del comprobante").map(centimos);
  check(
    lines.length > 0 && lines.reduce((a, b) => a + b, 0) === total,
    `${what}: the lines add up to the total (${lines.join(" + ")} = ${total})`,
  );
}
const WEB = web.BASE;
const SELLER = seller.BASE;
const OPS = ops.BASE;
const FAKE = process.env.HACIENDA_FAKE_URL || "http://127.0.0.1:54325";
const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";
const SHOPPER = "comprador@yuntera.example";
const CEDULA = "109870654";
const log = (...a) => console.log(...a);

function check(condition, message) {
  if (!condition) throw new Error(`check failed: ${message}`);
  log("ok:", message);
}

async function until(what, fn, seconds = 60) {
  for (let i = 0; i < seconds * 2; i++) {
    const value = await fn();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`timed out waiting for ${what}`);
}

(async () => {
  const fake = await request.newContext();
  const documents = async () => (await fake.get(`${FAKE}/_fake/documents`)).json();
  const behave = (rules) => fake.post(`${FAKE}/_fake/behaviour`, { data: { rules } });
  // A fresh fake: what it kept from an earlier run belongs to a database that no longer exists.
  await fake.post(`${FAKE}/_fake/reset`);

  const browser = await chromium.launch();
  const errors = [];
  let expectingNotFound = false;
  const watch = (page) => {
    page.on("console", (m) => {
      // A refused download asked for on purpose (below) is the only 404 allowed.
      if (m.type() === "error" && !(expectingNotFound && m.text().includes("status of 404")))
        errors.push("console: " + m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 200)));
    page.on("response", (r) => {
      if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  const desktop = { viewport: { width: 1280, height: 900 }, locale: "es-CR" };
  const phone = {
    viewport: { width: 390, height: 844 },
    locale: "es-CR",
    isMobile: true,
    hasTouch: true,
  };
  const overflow = (page) => kit.overflowPx(page);
  async function signIn(base, email, path, options = desktop) {
    const page = await (await browser.newContext(options)).newPage();
    watch(page);
    await page.goto(`${base}/ingresar?siguiente=${encodeURIComponent(path)}`, {
      waitUntil: "networkidle",
    });
    await kit.fillSignIn(page, email, PASSWORD);
    await page.waitForURL((u) => new URL(u).pathname === path.split("?")[0], { timeout: 30000 });
    return page;
  }

  // The seed's own payments produce documents when the stack starts: wait for
  // the worker to have sent them, so the counts below are about this journey.
  await until(
    "the seed's documents to be answered",
    async () => {
      const docs = await documents();
      return (
        docs.length > 0 && docs.every((d) => d.state === "aceptado" || d.state === "rechazado")
      );
    },
    120,
  );
  const before = (await documents()).length;
  log("documents from the seed, answered:", before);

  // ── 1. Checkout with a factura in the shopper's name ────────────────────
  const shopper = await signIn(WEB, SHOPPER, "/carrito");
  await web.open(shopper, "/p/libreta-tapa-dura-a5");
  await web.addToCart(shopper);
  await web.openCheckout(shopper);
  const offer = await web.facturaOffer(shopper);
  check(!offer.ticked, "the factura box starts unticked");
  check(offer.numberFields === 0, "and asks for nothing");
  await web.askForFactura(shopper, {
    kind: "fisica",
    number: "12345",
    name: "María Pérez Rojas",
    email: "maria@example.com",
  });
  await web.choosePayment(shopper, "sinpe_movil");
  await shopper.screenshot({ path: `${SHOTS}/i01-checkout-factura.png`, fullPage: true });
  await web.confirmOrder(shopper);
  const refusal = await web.firstAlert(shopper);
  check(
    refusal.includes(web.purchaseWords.actions.invoice.mismatch),
    `a wrong cédula is refused: "${refusal}"`,
  );
  check(shopper.url().includes("/pagar"), "and no order is placed");
  const kept = await web.checkoutKept(shopper, "sinpe_movil");
  check(kept.name === "María Pérez Rojas", "the name is kept");
  check(kept.factura, "and the choice");
  check(kept.method, "and the payment method");
  await web.typeFacturaNumber(shopper, "1-0987-0654");
  await web.confirmOrder(shopper);
  await shopper.waitForURL((u) => /^\/pedidos\/YT-/.test(web.plainPath(u)), { timeout: 30000 });
  const orderPath = new URL(shopper.url()).pathname;
  const orderNumber = orderPath.split("/").pop();
  log("order:", orderNumber);
  await web.simulatePayment(shopper);

  // ── 2. Signed, sent, accepted, downloadable ─────────────────────────────
  const factura = await until("the factura to be accepted by the fake", async () =>
    (await documents()).find(
      (d) =>
        d.type === "01" && d.receptor?.numeroIdentificacion === CEDULA && d.state === "aceptado",
    ),
  );
  check(
    /^506\d{6}003101123456/.test(factura.clave),
    `its clave is the platform's: ${factura.clave}`,
  );
  await until("the order page to show it accepted", async () => {
    await web.openOrderPath(shopper, orderPath);
    return (await web.mainText(shopper)).includes(ACCEPTED);
  });
  const invoices = await web.orderDocuments(shopper);
  check(invoices.includes("Factura electrónica"), "the order shows a factura electrónica");
  check(invoices.includes(web.orderWords.invoices.to("María Pérez Rojas")), "in her name");
  // «Los productos los factura cada vendedor con su propio sistema…», whole.
  check(invoices.includes(web.orderWords.invoices.sellers), "and says who invoices the goods");
  await shopper.screenshot({ path: `${SHOTS}/i02-order-invoice.png`, fullPage: true });

  await web.openDocument(shopper);
  const view = await web.mainText(shopper);
  check(
    view.includes(factura.clave.replace(/(.{10})(?=.)/g, "$1 ")),
    "the readable page shows the clave",
  );
  check(/Número consecutivo 00100001010\d{9}/.test(view), "and the consecutive number, together");
  check(view.includes("Cédula física 109870654"), "the receiver's identification");
  check(view.includes("Entrega a domicilio, pedido"), "the line");
  check(view.includes("SINPE Móvil"), "the payment method, in words");
  checkSheetAmounts(view, "the shopper's factura");
  await shopper.screenshot({ path: `${SHOTS}/i03-invoice-page.png`, fullPage: true });
  const invoicePath = new URL(shopper.url()).pathname;
  // Downloads as the signed-in page makes them (the session cookie is Secure
  // and HttpOnly, so only the browser itself sends it).
  const fetchIn = (page, url) =>
    page.evaluate(async (target) => {
      const response = await fetch(target, { redirect: "manual" });
      return {
        status: response.status,
        disposition: response.headers.get("content-disposition") || "",
        type: response.headers.get("content-type") || "",
        cache: response.headers.get("cache-control") || "",
        body: await response.text(),
      };
    }, url);
  const xml = await fetchIn(shopper, `${invoicePath}/xml`);
  check(
    xml.status === 200 && xml.type.startsWith("application/xml"),
    "the shopper downloads the signed XML",
  );
  check(xml.disposition === `attachment; filename="${factura.clave}.xml"`, "named {clave}.xml");
  check(xml.cache.includes("no-store"), "never cached");
  check(
    xml.body.startsWith('<?xml version="1.0" encoding="UTF-8"?>') &&
      xml.body.includes("<FacturaElectronica "),
    "a v4.4 factura",
  );
  check(
    xml.body.includes("<ds:Signature") && xml.body.includes("xades:SignedProperties"),
    "signed with XAdES",
  );
  const answer = await fetchIn(shopper, `${invoicePath}/respuesta`);
  check(
    answer.status === 200 && answer.body.includes("<Mensaje>1</Mensaje>"),
    "and Hacienda's answer",
  );
  const visitor = await (await request.newContext()).get(`${WEB}${invoicePath}/xml`, {
    maxRedirects: 0,
  });
  check(visitor.status() === 307, "a visitor is sent to sign in");

  const other = await signIn(WEB, "comprador2@yuntera.example", "/pedidos");
  expectingNotFound = true;
  const theirs = await fetchIn(other, `${invoicePath}/xml`);
  expectingNotFound = false;
  check(theirs.status === 404, "another shopper cannot download it");
  await web.open(other, invoicePath);
  check((await web.mainText(other)).includes(web.notFoundLead()), "nor open it");

  const shopperPhone = await signIn(WEB, SHOPPER, invoicePath, phone);
  await web.waitForDocument(shopperPhone);
  check((await overflow(shopperPhone)) <= 0, "the document page fits 390 px");
  const download = await web.downloadLink(shopperPhone).boundingBox();
  check(
    download && download.height >= 44,
    `download links are at least 44 px tall (${download && download.height})`,
  );
  await shopperPhone.screenshot({ path: `${SHOTS}/i04-invoice-phone.png`, fullPage: true });

  // ── 3. The seller sees the platform's factura for its fees ──────────────
  const sellerPage = await signIn(SELLER, "sendero@yuntera.example", "/pagos");
  const feeRow = await until("the fee factura in the statements", async () => {
    await seller.open(sellerPage, "/pagos");
    const row = await seller.feeInvoiceRow(sellerPage, orderNumber);
    return row?.includes(SELLER_ACCEPTED) ? row : null;
  });
  check(feeRow.includes("Factura electrónica"), "a factura electrónica for the order's fees");
  await sellerPage.screenshot({ path: `${SHOTS}/i05-seller-invoices.png`, fullPage: true });
  await seller.openFeeInvoice(sellerPage, orderNumber);
  const feeView = await seller.mainText(sellerPage);
  check(feeView.includes("Comisión por venta"), "with the commission");
  check(feeView.includes("Cédula jurídica"), "made out to the shop's legal identification");
  checkSheetAmounts(feeView, "the seller's fee factura");
  check(
    feeView.includes("Compensación contra la liquidación de ventas"),
    "paid by netting from the payout",
  );
  const sellerXml = await fetchIn(sellerPage, `${new URL(sellerPage.url()).pathname}/xml`);
  check(
    sellerXml.status === 200 && sellerXml.body.includes("<FacturaElectronica "),
    "the seller downloads it",
  );
  expectingNotFound = true;
  const notTheirs = await fetchIn(sellerPage, `${invoicePath}/xml`);
  expectingNotFound = false;
  check(notTheirs.status === 404, "but not the shopper's factura");
  const sellerPhone = await signIn(SELLER, "sendero@yuntera.example", "/pagos", phone);
  await seller.waitForFeeInvoices(sellerPhone);
  check((await overflow(sellerPhone)) <= 0, "the statements fit 390 px");
  await sellerPhone.screenshot({ path: `${SHOTS}/i06-seller-phone.png`, fullPage: true });

  // ── 4. A refund: credit notes; one rejected, replaced with a new number ─
  await behave([
    {
      mode: "reject",
      times: 1,
      receiver: CEDULA,
      cause: "La identificación del receptor no coincide con el padrón.",
    },
  ]);
  await web.openOrderPath(shopper, orderPath);
  await web.cancelOrder(shopper);
  const rejectedNote = await until("the shopper's credit note to be rejected", async () =>
    (await documents()).find(
      (d) =>
        d.type === "03" && d.receptor?.numeroIdentificacion === CEDULA && d.state === "rechazado",
    ),
  );
  const feeNote = await until("the seller's credit note to be accepted", async () =>
    (await documents()).find(
      (d) =>
        d.type === "03" && d.receptor?.numeroIdentificacion !== CEDULA && d.state === "aceptado",
    ),
  );
  log("credit notes:", rejectedNote.clave.slice(21, 41), feeNote.clave.slice(21, 41));

  const finance = await signIn(OPS, "central@yuntera.example", "/comprobantes");
  const rejectedRow = await until("finance to see the rejection", async () => {
    await ops.open(finance, "/comprobantes");
    return ops.firstRejected(finance);
  });
  const reason = rejectedRow;
  check(
    reason.includes("La identificación del receptor no coincide con el padrón."),
    `finance reads Hacienda's reason: "${reason.slice(0, 160)}"`,
  );
  check(reason.includes(rejectedNote.clave.slice(21, 41)), "for that credit note");
  await finance.screenshot({ path: `${SHOTS}/i07-ops-rejected.png`, fullPage: true });
  const done = await ops.replaceFirstRejected(finance);
  const newNumber = /comprobante (\d{20})/.exec(done)?.[1];
  check(newNumber && newNumber !== rejectedNote.clave.slice(21, 41), `a new number: ${newNumber}`);
  const replacement = await until("the replacement to be accepted", async () =>
    (await documents()).find((d) => d.clave.slice(21, 41) === newNumber && d.state === "aceptado"),
  );
  check(replacement.clave !== rejectedNote.clave, "a new clave too");
  await until("the rejection to leave the list", async () => {
    await ops.open(finance, "/comprobantes");
    return (await ops.rejectedText(finance)).includes("No hay comprobantes rechazados");
  });
  await ops.open(finance, "/comprobantes?estado=accepted");
  await ops.openDocumentNumbered(finance, newNumber, "Nota de crédito electrónica");
  const replacementView = await ops.mainText(finance);
  check(
    replacementView.includes("Sustituye comprobante electrónico rechazado"),
    "it references the rejected one (código 16)",
  );
  check(
    replacementView.includes("Anula el documento de referencia"),
    "and the factura it annuls (código 01)",
  );
  await finance.screenshot({ path: `${SHOTS}/i08-ops-replacement.png`, fullPage: true });
  const financePhone = await signIn(OPS, "central@yuntera.example", "/comprobantes", phone);
  await ops.waitForDailyTotals(financePhone);
  check((await overflow(financePhone)) <= 0, "the finance page fits 390 px");
  await financePhone.screenshot({ path: `${SHOTS}/i09-ops-phone.png`, fullPage: true });

  // ── 5. The shopper sees the credit note, and the factura voided ─────────
  const final = await until("the order page to show the credit note", async () => {
    await web.openOrderPath(shopper, orderPath);
    const section = await web.orderDocuments(shopper);
    return section.includes("Nota de crédito electrónica") && section.includes(VOIDED)
      ? section
      : null;
  });
  check(final.includes(newNumber), "the replacement credit note, not the rejected one");
  check(!final.includes(rejectedNote.clave.slice(21, 41)), "the rejected one is not listed");
  await shopper.screenshot({ path: `${SHOTS}/i10-order-credit-note.png`, fullPage: true });

  // ── 6. Free delivery (over the zone's threshold): nothing of Yuntera's to invoice ──
  await web.open(shopper, "/p/laptop-14-nimbo-libro");
  await web.addToCart(shopper);
  await web.openCheckout(shopper);
  check(
    (await web.checkoutSummaryText(shopper)).includes(web.purchaseWords.checkout.summary.free),
    "this order has free delivery",
  );
  check((await web.facturaOffer(shopper)).offered === 0, "so no factura is offered");
  check(
    // «Este pedido tiene entrega gratis, así que …», the whole sentence.
    (await web.mainText(shopper)).includes(web.purchaseWords.checkout.invoice.freeBody),
    "and the checkout says why",
  );
  await shopper.screenshot({ path: `${SHOTS}/i11-checkout-free-delivery.png`, fullPage: true });

  check(
    (await documents()).filter((d) => d.state === "aceptado" || d.state === "rechazado").length >=
      before + 4,
    "every document of the journey got an answer",
  );
  check(errors.length === 0, `no browser errors or 5xx (${errors.join(" | ")})`);
  await browser.close();
  log("invoicing journey: all checks passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
