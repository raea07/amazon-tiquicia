// Keeps the shop's Spanish wording that the journeys check from changing
// unseen (decision 88).
//
// A shop journey reads each sentence from the source the page draws it from
// (packages/i18n, core's sentences through `orderWords.fromCore`, core's
// status words), so a check compares the page with its own source: a change
// to a Spanish sentence there would pass every journey. Until decision 88 the
// journeys wrote these sentences as Spanish literals, and such a change failed
// a check. This file holds, for every check that was rewritten that way:
//
//   es   the whole Spanish value the journey now expects, pinned word for word;
//   old  the literal the journey wrote before (in e5d61ce);
//   rel  "has": a positive check, so `es` must contain `old`;
//        "in":  a negative check, so each `|`-separated part of `es` must be
//               inside `old`, without capitals (a negative never grows).
//
// A Spanish wording change therefore fails here until the pin is updated in
// the same change, on purpose. It runs in Spanish whatever E2E_LOCALE says.
//
//   node tools/e2e/spanish-words.cjs        (also run by check-words.cjs)
//
// Exits 1 on any problem, and says which.

const path = require("node:path");

/** The problems found, as lines; [] when every pin holds. */
function spanishWordProblems() {
  const saved = process.env.E2E_LOCALE;
  process.env.E2E_LOCALE = "es";
  const webPath = require.resolve(path.join(__dirname, "lib/web.cjs"));
  const fresh = !Object.keys(require.cache).some((file) =>
    file.includes(`${path.sep}lib${path.sep}web`),
  );
  const web = require(webPath);
  if (saved === undefined) delete process.env.E2E_LOCALE;
  else process.env.E2E_LOCALE = saved;
  if (web.LOCALE !== "es" || !fresh) {
    return ["the shop's helpers were loaded in another language before the Spanish pins"];
  }

  const O = web.orderWords;
  const P = web.purchaseWords;
  const C = web.catalogueWords;
  const B = O.condition;
  const cs = web.coreSentences;
  const amount = "₡5 400";
  const fee = "₡1 500";
  const mark = "\u0000";
  const lead = (form) => form(mark).split(mark)[0].trimEnd();
  const stopped = cs.cancellation(cs.cancelReason("stopped"), true);
  const unpaid = cs.cancellation("Pago no recibido a tiempo", false);
  const [dueBefore, dueAfter] = cs.caseDue("return", mark).split(mark);
  const answerDay = cs.complaintAnswerDay();
  const filed = cs.complaintFiled(
    "Recibimos su reclamo 81B2BD36. Este mensaje es la confirmación; guarde el número de referencia. Le respondemos por escrito a más tardar el lunes 21 de diciembre, y la respuesta queda en su cuenta, en «Sus consultas».",
  );
  const cases =
    "Reclamo 0A1B2C3D Todavía no hay respuesta. Devolución 81B2BD36 Abierta lo resolvemos a más tardar el lunes 21 Consulta 11223344 x";
  const oldCard =
    /Devolución [0-9A-F]{8}.*?(?= (?:Reclamo|Devolución|Reporte|Consulta) [0-9A-F]{8}|$)/.exec(
      cases,
    )?.[0] ?? "";
  const decided = cs
    .caseNoAnswer(
      {
        kind: "return",
        status: "open",
        answers: [],
        responded_at: "x",
        decision: { status: "approved" },
      },
      mark,
    )
    .split(mark)[0];
  const invoices = O.invoices;
  const pieces = web.invoicePieces();

  // [name, the value now, rel, old literal]
  const checks = [
    // cancel-reasons
    [
      "cancel-reasons title",
      unpaid.title,
      "has",
      "Cancelamos su pedido porque no recibimos el pago a tiempo",
    ],
    ["cancel-reasons body", unpaid.body, "has", "No se le cobró nada."],
    ["cancel-reasons body again", unpaid.body, "has", "haga el pedido de nuevo"],
    ["cancel-reasons history", unpaid.history, "has", "Cancelado: no recibimos el pago a tiempo"],
    // console-operations
    [
      "console noZone",
      `${P.checkout.noZone.title} ${P.checkout.noZone.body}`,
      "has",
      "Por ahora no entregamos en sus direcciones guardadas",
    ],
    ["console awaiting", cs.awaiting(false), "has", "Reprogramamos la entrega"],
    ["console not delivered", cs.awaiting(true).split(".")[0], "in", "No pudimos entregarlo"],
    // followups
    [
      "followups title",
      web.squash(O.returns.title("damaged", O.returns.units(1))),
      "has",
      "Devolución por producto dañado",
    ],
    ["followups no complaint", cs.caseKind("complaint"), "in", "Reclamo por"],
    ["followups card", web.caseCard(cases, "return"), "has", oldCard],
    ["followups due before", dueBefore.trim(), "has", "lo resolvemos a más tardar el"],
    ["followups due after", dueAfter, "has", ""],
    ["followups answer promise", web.answerPromise(), "in", "respondemos"],
    ["followups withdrawn", O.returns.withdrawn, "has", "Retirada: usted retiró esta solicitud"],
    ["followups decided", decided, "has", "Aprobada: le contactaremos para recogerlo (desde el"],
    [
      "followups no answer",
      `${cs.caseNoAnswer({ kind: "return", answers: [] }, null).split(". ")[0]}.`,
      "in",
      "Todavía no hay respuesta.",
    ],
    // integrity
    [
      "integrity approved",
      O.returns.approved,
      "has",
      "cuando llegue a nuestra bodega le reembolsamos",
    ],
    [
      "integrity new code",
      O.history.databaseNote("Le dimos un código de entrega nuevo; lo encuentra en este pedido."),
      "has",
      "Le dimos un código de entrega nuevo",
    ],
    // seller-listings
    [
      "listings buy box",
      `${C.product.soldBy} Ferretería El Higuerón`,
      "has",
      "Vendido por Ferretería El Higuerón",
    ],
    [
      "listings cart",
      P.cart.soldBy("Ferretería El Higuerón"),
      "has",
      "Vendido por Ferretería El Higuerón",
    ],
    [
      "listings sold out",
      P.cart.unavailable.soldOut("Ferretería El Higuerón"),
      "has",
      "La oferta de Ferretería El Higuerón se agotó",
    ],
    [
      "listings other sells",
      P.cart.unavailable.otherSells("Tienda Sendero", mark).split(mark)[0],
      "has",
      "Tienda Sendero lo vende a",
    ],
    ["listings gone", P.cart.unavailable.goneUnnamed, "in", "Ya no está disponible"],
    ["listings cart arrives", P.arrives("viernes 18 de diciembre"), "has", "Llega el "],
    [
      "listings cart between",
      P.arrivesBetween("viernes 18", "lunes 21 de diciembre"),
      "has",
      "Llega entre el ",
    ],
    [
      "listings product arrives",
      `${C.product.arrives} ${C.product.arrivesOn("viernes 18 de diciembre")}`,
      "has",
      P.arrives("viernes 18 de diciembre"),
    ],
    [
      "listings product between",
      `${C.product.arrives} ${C.product.arrivesBetween("viernes 18", "lunes 21 de diciembre")}`,
      "has",
      P.arrivesBetween("viernes 18", "lunes 21 de diciembre"),
    ],
    // support-cases
    ["support promise", web.squash(cs.complaintPromise()), "has", "1 día hábil"],
    ["support promise again", web.squash(cs.complaintPromise()), "has", "5 días hábiles"],
    [
      "support hours",
      cs.serviceHours().replace(/\u00a0/g, " "),
      "has",
      "Atendemos de lunes a viernes de 8 a. m. a 5 p. m. y los sábados de 8 a. m. al mediodía.",
    ],
    ["support filed", filed?.sentence ?? "", "has", "Este mensaje es la confirmación"],
    ["support filed reference", filed?.reference ?? "", "has", "81B2BD36"],
    ["support answer day", answerDay.before, "has", "a más tardar el"],
    ["support case kind", `${cs.caseKind("complaint")} 81B2BD36`, "has", "Reclamo 81B2BD36"],
    // wave8-followups
    [
      "wave8 title",
      stopped.title,
      "has",
      "Cancelamos su pedido antes de que saliera de nuestra bodega",
    ],
    ["wave8 body", stopped.body, "has", "no llegaron a salir de nuestra bodega"],
    [
      "wave8 body money",
      stopped.body,
      "has",
      "Le devolvemos lo que pagó por el mismo medio con que pagó.",
    ],
    ["wave8 body help", stopped.body, "has", "Ayuda"],
    ["wave8 body again", stopped.body, "has", "haga el pedido de nuevo"],
    [
      "wave8 history",
      stopped.history,
      "has",
      "Cancelado: el pedido no llegó a salir de nuestra bodega",
    ],
    ["wave8 came back", web.cameBackWords(), "in", "regresaron sin entregarse"],
    ["wave8 parcel line", O.history.parcel("devuelto"), "has", "Paquete: devuelto"],
    // invoicing, invoicing-escaping, invoicing-states
    ["invoicing to", invoices.to("María Pérez Rojas"), "has", "a nombre de María Pérez Rojas"],
    [
      "invoicing sellers",
      invoices.sellers,
      "has",
      "Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
    ],
    ["invoicing not found", web.notFoundLead(), "has", "No encontramos"],
    ["invoicing free", P.checkout.summary.free, "has", "Gratis"],
    ["invoicing free body", P.checkout.invoice.freeBody, "has", "Este pedido tiene entrega gratis"],
    [
      "states sandbox paid",
      invoices.sandboxPaid,
      "has",
      "Este pedido se pagó en modo de prueba, sin dinero real, así que no se emite ningún comprobante electrónico.",
    ],
    [
      "states no fee",
      invoices.noFee,
      "has",
      "Este pedido no tuvo costo de entrega, así que Yuntera no le emite ningún comprobante.",
    ],
    ["states ours", invoices.ours, "has", "Yuntera le emite el comprobante por la entrega."],
    [
      "states sandbox",
      invoices.sandbox,
      "has",
      "Este pedido es de prueba: se paga sin dinero real, así que no se emite ningún comprobante electrónico.",
    ],
    ["states soon end", pieces.soonEnd, "in", "estará aquí en unos minutos"],
    ["states promise", pieces.promise, "in", "Le emitiremos"],
    [
      "states factura on payment",
      invoices.notReady(invoices.factura, false),
      "has",
      "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos la factura electrónica a su nombre",
    ],
    [
      "states factura paid",
      invoices.notReady(invoices.factura, true),
      "has",
      "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos la factura electrónica a su nombre por la entrega a domicilio en cuanto quede habilitado",
    ],
    [
      "states tiquete on payment",
      invoices.notReady(invoices.tiquete, false),
      "has",
      "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos el tiquete electrónico por la entrega a domicilio",
    ],
    [
      "states tiquete paid",
      invoices.notReady(invoices.tiquete, true),
      "has",
      "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos el tiquete electrónico por la entrega a domicilio en cuanto quede habilitado",
    ],
    [
      "states factura named",
      invoices.factura.split(" ").slice(1).join(" "),
      "in",
      "factura electrónica a su nombre",
    ],
    // payments
    ["payments due", O.payment.due(amount), "has", "Falta el pago"],
    [
      "payments due pattern",
      String(web.amountPattern(O.payment.due).test(`Falta el pago de ${amount}`)),
      "has",
      "true",
    ],
    ["payments not charged", O.payment.notCharged, "has", "No se le cobró nada"],
    ["payments gateway", O.payment.gatewayProblem, "has", "No se le cobró nada"],
    ["payments attempts", O.payment.attemptsLeft(4), "has", "Le quedan 4 intentos"],
    ["payments phone", O.payment.errors.phone, "has", "celular con SINPE"],
    ["payments on its way", O.summary.refundOnItsWay, "has", "reembolso en camino"],
    ["payments refunded", O.summary.refunded, "has", "reembolsado"],
    // order-followups
    ["followups back title", B.backTitle(true), "has", "Estamos cancelando su pedido"],
    [
      "followups back money",
      B.backMoney(amount, true),
      "has",
      `le devolvemos ${amount}, el envío incluido,`,
    ],
    ["followups code", O.code.title, "has", "Su código de entrega"],
    [
      "followups stopped stamp",
      web.shopWord("shipment_status", "returning", { viewer: "shopper", recalled: true }),
      "has",
      "Detenido",
    ],
    [
      "followups total",
      `${O.money.totalLead} ${amount}${O.money.totalAll}`,
      "has",
      `En total le devolvemos ${amount}: todo lo que pagó, el envío incluido.`,
    ],
    [
      "followups fee note",
      O.history.databaseNote(
        `Le devolvemos también el envío, ${fee}: no llegamos a intentar la entrega`,
      ),
      "has",
      `Le devolvemos también el envío, ${fee}`,
    ],
    [
      "followups parcel note",
      O.history.databaseNote(
        "Su paquete no llegó a salir de nuestra bodega; le devolvemos lo que pagó por él: ₡3 900",
      ),
      "has",
      "le devolvemos lo que pagó por él: ₡3 900",
    ],
    ["followups list paid", B.listLine(true, true), "has", "le devolvemos el dinero"],
    ["followups list arrives", lead(O.list.arrives), "in", "Llega el"],
    ["followups page arrives", lead(O.tracking.arrives), "in", "Llega el"],
    ["followups page between", web.arrivesBetweenLead(), "in", "Llega entre"],
    ["followups history title", O.history.title, "has", "Historial"],
    [
      "followups back why",
      B.backWhy(false, true),
      "has",
      "Su pedido regresa a nuestra bodega sin entregarse.",
    ],
    ["followups list unpaid", B.listLine(true, false), "has", "No se le cobró nada"],
    // A list of whole words that must not appear: it holds the old word.
    ["followups list refund words", web.listRefundWords().join("|"), "has", "devolvemos"],
    ["followups refund word", web.refundWord(), "in", "devolvemos"],
    [
      "followups nothing charged",
      B.nothingCharged,
      "has",
      "No se le cobró nada, así que no hay nada que devolver.",
    ],
    ["followups refund promise", web.refundPromise(), "in", "le devolvemos"],
    [
      "followups awaiting",
      cs.awaiting(false),
      "has",
      "Le avisaremos cuando vuelva a salir hacia usted",
    ],
    [
      "followups fee kept",
      cs.feeKept(fee),
      "has",
      `El envío (${fee}) no se devuelve porque fuimos a entregarlo a su dirección.`,
    ],
    [
      "followups kept page",
      `${B.backMoney(amount, false)} ${cs.feeKept(fee)}`,
      "has",
      `le devolvemos ${amount} por el mismo medio con que pagó. El envío (${fee}) no se devuelve porque fuimos a entregarlo a su dirección.`,
    ],
    ["followups fee included", web.feeIncluded(), "in", "el envío incluido"],
    [
      "followups kept body",
      cs.cancellation(cs.cancelReason("returned"), true, cs.feeKept(fee)).body,
      "has",
      "Le devolvemos lo que pagó por los productos",
    ],
    [
      "followups all money back",
      cs.allMoneyBack(cs.cancelReason("returned")),
      "in",
      "Le devolvemos lo que pagó por el mismo medio",
    ],
    // cancel-reasons: the cart that has nothing to buy names no arrival day
    ["cancel-reasons no date", web.arrivalLead(), "in", "Llega el"],
    // the return confirmation the helpers wait for
    ["return received", web.requestReceived(), "has", "Recibimos su solicitud"],
  ];

  const problems = [];
  const names = new Set();
  for (const [name, now, rel, old] of checks) {
    if (names.has(name)) problems.push(`${name}: named twice`);
    names.add(name);
    if (!(name in PINNED)) {
      problems.push(`${name}: no pinned Spanish value («${now}»)`);
      continue;
    }
    if (now !== PINNED[name]) {
      problems.push(`${name}: the shop now says «${now}», pinned «${PINNED[name]}»`);
    }
    if (rel === "has" && !now.includes(old)) {
      problems.push(`${name}: «${now}» no longer holds the old literal «${old}»`);
    }
    if (
      rel === "in" &&
      !now.split("|").every((part) => old.toLowerCase().includes(part.toLowerCase()))
    ) {
      problems.push(`${name}: the negative «${now}» is not inside the old literal «${old}»`);
    }
  }
  for (const name of Object.keys(PINNED)) {
    if (!names.has(name)) problems.push(`${name}: pinned but never checked`);
  }
  return problems;
}

/** The whole Spanish value each check expects today. */
const PINNED = {
  "cancel-reasons title": "Cancelamos su pedido porque no recibimos el pago a tiempo",
  "cancel-reasons body":
    "Guardamos sus productos solo por un tiempo y el pago no llegó. No se le cobró nada. Si todavía los quiere, haga el pedido de nuevo.",
  "cancel-reasons body again":
    "Guardamos sus productos solo por un tiempo y el pago no llegó. No se le cobró nada. Si todavía los quiere, haga el pedido de nuevo.",
  "cancel-reasons history": "Cancelado: no recibimos el pago a tiempo",
  "console noZone":
    "Por ahora no entregamos en sus direcciones guardadas Para comprar ahora, agregue una dirección en una zona donde sí entregamos. Sus direcciones quedan guardadas: cuando volvamos a entregar ahí, podrá elegirlas de nuevo.",
  "console awaiting": "Reprogramamos la entrega. Le avisaremos cuando vuelva a salir hacia usted.",
  "console not delivered": "No pudimos entregarlo",
  "followups title": "Devolución por producto dañado de 1 unidad",
  "followups no complaint": "Reclamo",
  "followups card": "Devolución 81B2BD36 Abierta lo resolvemos a más tardar el lunes 21",
  "followups due before": "lo resolvemos a más tardar el",
  "followups due after": "",
  "followups answer promise": "respondemos",
  "followups withdrawn": "Retirada: usted retiró esta solicitud.",
  "followups decided": "Aprobada: le contactaremos para recogerlo (desde el ",
  "followups no answer": "Todavía no hay respuesta.",
  "integrity approved":
    "Aprobada. Le contactaremos para recoger el producto, sin costo para usted. Téngalo listo y completo; cuando llegue a nuestra bodega le reembolsamos por el mismo medio de pago.",
  "integrity new code": "Le dimos un código de entrega nuevo; lo encuentra en este pedido.",
  "listings buy box": "Vendido por Ferretería El Higuerón",
  "listings cart": "Vendido por Ferretería El Higuerón",
  "listings sold out": "La oferta de Ferretería El Higuerón se agotó.",
  "listings other sells": "Tienda Sendero lo vende a ",
  "listings gone": "Ya no está disponible",
  "listings cart arrives": "Llega el viernes 18 de diciembre",
  "listings cart between": "Llega entre el viernes 18 y el lunes 21 de diciembre",
  "listings product arrives": "Llega el viernes 18 de diciembre",
  "listings product between": "Llega entre el viernes 18 y el lunes 21 de diciembre",
  "support promise":
    "Le confirmamos que lo recibimos en un máximo de 1 día hábil, con un número de referencia, y le respondemos por escrito en un máximo de 5 días hábiles. Reclamar no tiene costo.",
  "support promise again":
    "Le confirmamos que lo recibimos en un máximo de 1 día hábil, con un número de referencia, y le respondemos por escrito en un máximo de 5 días hábiles. Reclamar no tiene costo.",
  "support hours":
    "Atendemos de lunes a viernes de 8 a. m. a 5 p. m. y los sábados de 8 a. m. al mediodía.",
  "support filed":
    "Recibimos su reclamo 81B2BD36. Este mensaje es la confirmación; guarde el número de referencia. Le respondemos por escrito a más tardar el lunes 21 de diciembre, y la respuesta queda en su cuenta, en «Sus consultas».",
  "support filed reference": "81B2BD36",
  "support answer day": "a más tardar el",
  "support case kind": "Reclamo 81B2BD36",
  "wave8 title": "Cancelamos su pedido antes de que saliera de nuestra bodega",
  "wave8 body":
    "Detuvimos el envío y los paquetes no llegaron a salir de nuestra bodega. Le devolvemos lo que pagó por el mismo medio con que pagó. Si quiere saber por qué, escríbanos desde Ayuda y se lo explicamos. Si todavía quiere los productos, haga el pedido de nuevo.",
  "wave8 body money":
    "Detuvimos el envío y los paquetes no llegaron a salir de nuestra bodega. Le devolvemos lo que pagó por el mismo medio con que pagó. Si quiere saber por qué, escríbanos desde Ayuda y se lo explicamos. Si todavía quiere los productos, haga el pedido de nuevo.",
  "wave8 body help":
    "Detuvimos el envío y los paquetes no llegaron a salir de nuestra bodega. Le devolvemos lo que pagó por el mismo medio con que pagó. Si quiere saber por qué, escríbanos desde Ayuda y se lo explicamos. Si todavía quiere los productos, haga el pedido de nuevo.",
  "wave8 body again":
    "Detuvimos el envío y los paquetes no llegaron a salir de nuestra bodega. Le devolvemos lo que pagó por el mismo medio con que pagó. Si quiere saber por qué, escríbanos desde Ayuda y se lo explicamos. Si todavía quiere los productos, haga el pedido de nuevo.",
  "wave8 history": "Cancelado: el pedido no llegó a salir de nuestra bodega",
  "wave8 came back": "regresaron sin entregarse",
  "wave8 parcel line": "Paquete: devuelto",
  "invoicing to": "a nombre de María Pérez Rojas",
  "invoicing sellers":
    "Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
  "invoicing not found": "No encontramos ese",
  "invoicing free": "Gratis",
  "invoicing free body":
    "Este pedido tiene entrega gratis, así que Yuntera no le cobra nada que deba facturarle. Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
  "states sandbox paid":
    "Este pedido se pagó en modo de prueba, sin dinero real, así que no se emite ningún comprobante electrónico.",
  "states no fee":
    "Este pedido no tuvo costo de entrega, así que Yuntera no le emite ningún comprobante.",
  "states ours": "Yuntera le emite el comprobante por la entrega.",
  "states sandbox":
    "Este pedido es de prueba: se paga sin dinero real, así que no se emite ningún comprobante electrónico.",
  "states soon end": "estará aquí en unos minutos",
  "states promise": "Le emitiremos",
  "states factura on payment":
    "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos la factura electrónica a su nombre por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
  "states factura paid":
    "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos la factura electrónica a su nombre por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
  "states tiquete on payment":
    "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos el tiquete electrónico por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
  "states tiquete paid":
    "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos el tiquete electrónico por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
  "states factura named": "factura electrónica a su nombre",
  "payments due": "Falta el pago de ₡5 400",
  "payments due pattern": "true",
  "payments not charged": "No se le cobró nada.",
  "payments gateway":
    "Hubo un problema al conectar con el procesador de pagos. No se le cobró nada.",
  "payments attempts": "Le quedan 4 intentos.",
  "payments phone": "Escriba el celular con SINPE Móvil, de 8 dígitos.",
  "payments on its way": "reembolso en camino",
  "payments refunded": "reembolsado",
  "followups back title": "Estamos cancelando su pedido",
  "followups back money":
    "Cuando la bodega confirme que lo recibió, le devolvemos ₡5 400, el envío incluido, por el mismo medio con que pagó.",
  "followups code": "Su código de entrega",
  "followups stopped stamp": "Detenido en la bodega",
  "followups total": "En total le devolvemos ₡5 400: todo lo que pagó, el envío incluido.",
  "followups fee note": "Le devolvemos también el envío, ₡1 500: no llegamos a intentar la entrega",
  "followups parcel note":
    "Su paquete no llegó a salir de nuestra bodega; le devolvemos lo que pagó por él: ₡3 900",
  "followups list paid":
    "Se cancela cuando la bodega reciba el paquete; entonces le devolvemos el dinero.",
  "followups list arrives": "Llega el",
  "followups page arrives": "Llega el",
  "followups page between": "Llega entre",
  "followups history title": "Historial",
  "followups back why": "Su pedido regresa a nuestra bodega sin entregarse.",
  "followups list unpaid": "Se cancela cuando la bodega reciba el paquete. No se le cobró nada.",
  "followups list refund words": "entonces|devolvemos|dinero",
  "followups refund word": "devolvemos",
  "followups nothing charged": "No se le cobró nada, así que no hay nada que devolver.",
  "followups refund promise": "le devolvemos",
  "followups awaiting":
    "Reprogramamos la entrega. Le avisaremos cuando vuelva a salir hacia usted.",
  "followups fee kept":
    "El envío (₡1 500) no se devuelve porque fuimos a entregarlo a su dirección.",
  "followups kept page":
    "Cuando la bodega confirme que lo recibió, le devolvemos ₡5 400 por el mismo medio con que pagó. El envío (₡1 500) no se devuelve porque fuimos a entregarlo a su dirección.",
  "followups fee included": "el envío incluido",
  "followups kept body":
    "Los paquetes volvieron a nuestra bodega sin llegar a usted. Le devolvemos lo que pagó por los productos por el mismo medio con que pagó. El envío (₡1 500) no se devuelve porque fuimos a entregarlo a su dirección. Si todavía quiere los productos, haga el pedido de nuevo.",
  "followups all money back": "Le devolvemos lo que pagó por el",
  "cancel-reasons no date": "Llega",
  "return received": "Recibimos su solicitud",
};

module.exports = { spanishWordProblems, PINNED };

if (require.main === module) {
  const problems = spanishWordProblems();
  if (problems.length > 0) {
    console.error(problems.map((p) => `  ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("Spanish shop words: fine");
}
