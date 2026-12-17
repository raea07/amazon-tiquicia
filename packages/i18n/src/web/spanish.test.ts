import { describe, expect, it } from "vitest";
import { webWords } from "./index";

/**
 * The shop's browser journeys read these sentences from here, in the run's
 * language (decision 88), so a journey compares the page with this same file
 * and cannot see a change of Spanish wording. These pins can: each value is
 * the Spanish the journeys checked as a literal before decision 88, whole.
 * A wording change is made here on purpose, in the same commit.
 * tools/e2e/spanish-words.cjs pins the same checks through the journeys'
 * helpers, core's sentences included.
 */
describe("the shop's Spanish sentences the journeys check", () => {
  const { orders: o, purchase: p, catalogue: c } = webWords("es");
  const amount = "₡5 400";

  it("keeps an order's sentences about it coming back and its money", () => {
    expect(o.condition.backTitle(true)).toBe("Estamos cancelando su pedido");
    expect(o.condition.backMoney(amount, true)).toBe(
      "Cuando la bodega confirme que lo recibió, le devolvemos ₡5 400, el envío incluido, por el mismo medio con que pagó.",
    );
    expect(o.condition.backMoney(amount, false)).toBe(
      "Cuando la bodega confirme que lo recibió, le devolvemos ₡5 400 por el mismo medio con que pagó.",
    );
    expect(o.condition.backWhy(false, true)).toBe(
      "Su pedido regresa a nuestra bodega sin entregarse.",
    );
    expect(o.condition.listLine(true, true)).toBe(
      "Se cancela cuando la bodega reciba el paquete; entonces le devolvemos el dinero.",
    );
    expect(o.condition.listLine(true, false)).toBe(
      "Se cancela cuando la bodega reciba el paquete. No se le cobró nada.",
    );
    expect(o.condition.nothingCharged).toBe(
      "No se le cobró nada, así que no hay nada que devolver.",
    );
    expect(`${o.money.totalLead} ${amount}${o.money.totalAll}`).toBe(
      "En total le devolvemos ₡5 400: todo lo que pagó, el envío incluido.",
    );
    expect(o.code.title).toBe("Su código de entrega");
    expect(o.history.title).toBe("Historial");
    expect(o.history.parcel("devuelto")).toBe("Paquete: devuelto");
    expect(o.history.databaseNote("Le dimos un código de entrega nuevo.")).toBe(
      "Le dimos un código de entrega nuevo.",
    );
    expect(o.list.arrives("D")).toBe("Llega el D");
    expect(o.tracking.arrives("D")).toBe("Llega el D");
    expect(o.tracking.arrivesBetween("A", "B")).toBe("Llega entre el A y el B");
    expect(o.notFound.orderTitle).toBe("No encontramos ese pedido en su cuenta");
    expect(o.notFound.documentTitle).toBe("No encontramos ese comprobante en su cuenta");
  });

  it("keeps the sentences of returns", () => {
    expect(o.returns.title("damaged", o.returns.units(1))).toBe(
      "Devolución por producto dañado de 1\u00a0unidad",
    );
    expect(o.returns.withdrawn).toBe("Retirada: usted retiró esta solicitud.");
    expect(o.returns.approved).toBe(
      "Aprobada. Le contactaremos para recoger el producto, sin costo para usted. Téngalo listo y completo; cuando llegue a nuestra bodega le reembolsamos por el mismo medio de pago.",
    );
  });

  it("keeps the sentences of payment and refunds", () => {
    expect(o.payment.due(amount)).toBe("Falta el pago de ₡5 400");
    expect(o.payment.notCharged).toBe("No se le cobró nada.");
    expect(o.payment.gatewayProblem).toBe(
      "Hubo un problema al conectar con el procesador de pagos. No se le cobró nada.",
    );
    expect(o.payment.attemptsLeft(4)).toBe("Le quedan 4 intentos.");
    expect(o.payment.errors.phone).toBe("Escriba el celular con SINPE Móvil, de 8 dígitos.");
    expect(o.summary.refundOnItsWay).toBe("reembolso en camino");
    expect(o.summary.refunded).toBe("reembolsado");
  });

  it("keeps the sentences about electronic documents", () => {
    const i = o.invoices;
    expect(i.to("María Pérez Rojas")).toBe("a nombre de María Pérez Rojas");
    expect(i.sellers).toBe(
      "Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
    );
    expect(i.sandboxPaid).toBe(
      "Este pedido se pagó en modo de prueba, sin dinero real, así que no se emite ningún comprobante electrónico.",
    );
    expect(i.noFee).toBe(
      "Este pedido no tuvo costo de entrega, así que Yuntera no le emite ningún comprobante.",
    );
    expect(i.ours).toBe("Yuntera le emite el comprobante por la entrega.");
    expect(i.sandbox).toBe(
      "Este pedido es de prueba: se paga sin dinero real, así que no se emite ningún comprobante electrónico.",
    );
    expect(i.factura).toBe("la factura electrónica a su nombre");
    expect(i.tiquete).toBe("el tiquete electrónico");
    expect(i.notReady(i.factura, false)).toBe(
      "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos la factura electrónica a su nombre por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
    );
    expect(i.notReady(i.factura, true)).toBe(
      "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos la factura electrónica a su nombre por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
    );
    expect(i.notReady(i.tiquete, false)).toBe(
      "Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos el tiquete electrónico por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
    );
    expect(i.notReady(i.tiquete, true)).toBe(
      "Yuntera todavía no emite comprobantes electrónicos. Le emitiremos el tiquete electrónico por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.",
    );
    expect(i.onPayment("X")).toBe(
      "Le emitiremos X por la entrega a domicilio cuando pague al recibir el pedido. Aparecerá aquí.",
    );
    expect(i.soon("X")).toBe("X por la entrega a domicilio estará aquí en unos minutos.");
  });

  it("passes core's Spanish sentences through unchanged", () => {
    // The journeys compare core's Spanish with the page through these.
    for (const [name, form] of Object.entries(o.fromCore)) {
      const args = Array.from({ length: form.length }, (_, n) => (n === 0 ? "Frase de core." : 1));
      expect((form as (...a: unknown[]) => string)(...args), name).toBe("Frase de core.");
    }
  });

  it("keeps the cart's, checkout's and product page's sentences", () => {
    expect(p.checkout.noZone.title).toBe("Por ahora no entregamos en sus direcciones guardadas");
    expect(p.checkout.noZone.body).toBe(
      "Para comprar ahora, agregue una dirección en una zona donde sí entregamos. Sus direcciones quedan guardadas: cuando volvamos a entregar ahí, podrá elegirlas de nuevo.",
    );
    expect(p.checkout.summary.free).toBe("Gratis");
    expect(p.checkout.invoice.freeBody).toBe(
      "Este pedido tiene entrega gratis, así que Yuntera no le cobra nada que deba facturarle. Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
    );
    expect(p.cart.soldBy("X")).toBe("Vendido por X");
    expect(p.cart.unavailable.soldOut("X")).toBe("La oferta de X se agotó.");
    expect(p.cart.unavailable.otherSells("T", "₡1")).toBe("T lo vende a ₡1");
    expect(p.cart.unavailable.goneUnnamed).toBe("Ya no está disponible");
    expect(p.arrives("D")).toBe("Llega el D");
    expect(p.arrivesBetween("A", "B")).toBe("Llega entre el A y el B");
    expect(c.product.soldBy).toBe("Vendido por");
    expect(`${c.product.arrives} ${c.product.arrivesOn("D")}`).toBe("Llega el D");
    expect(`${c.product.arrives} ${c.product.arrivesBetween("A", "B")}`).toBe(
      "Llega entre el A y el B",
    );
  });
});
