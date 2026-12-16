import { describe, expect, it } from "vitest";
import { en } from "./en";
import { es } from "./es";

/**
 * Every fixed sentence the database writes on an order's timeline that the
 * shopper may read (insert into public.order_events in supabase/migrations,
 * visible_to_customer not false), as it is written there, with the English
 * the order page shows.
 */
const NOTES: readonly (readonly [string, string])[] = [
  ["Pedido recibido", "Order received"],
  ["Pago recibido", "Payment received"],
  ["Reembolso completado", "Refund completed"],
  [
    "Le dimos un código de entrega nuevo; lo encuentra en este pedido.",
    "We gave you a new delivery code; you will find it on this order.",
  ],
  [
    "Reembolso de 1 × Teclado mecánico compacto Nimbo en español",
    "Refund for 1 × Teclado mecánico compacto Nimbo en español",
  ],
  ["Recibimos 2 × Taza de cerámica de vuelta", "We received 2 × Taza de cerámica back"],
  [
    "Retiró su solicitud de devolución de 1 × Teclado mecánico compacto Nimbo en español",
    "You withdrew your return request for 1 × Teclado mecánico compacto Nimbo en español",
  ],
  [
    "Su paquete regresó a nuestra bodega sin entregarse",
    "Your package came back to our warehouse without being delivered",
  ],
  [
    "Su paquete regresó a nuestra bodega sin entregarse; le devolvemos lo que pagó por él",
    "Your package came back to our warehouse without being delivered; we refund what you paid for it",
  ],
  [
    "Su paquete regresó a nuestra bodega sin entregarse; le devolvemos lo que pagó por él: ₡21 900",
    "Your package came back to our warehouse without being delivered; we refund what you paid for it: ₡21 900",
  ],
  [
    "Su paquete no llegó a salir de nuestra bodega; le devolvemos lo que pagó por él: ₡1 250,50",
    "Your package never left our warehouse; we refund what you paid for it: ₡1 250,50",
  ],
  ["Su paquete no llegó a salir de nuestra bodega", "Your package never left our warehouse"],
  [
    "Le devolvemos también el envío, ₡1 500: no llegamos a intentar la entrega",
    "We also refund the delivery fee, ₡1 500: we did not get to attempt the delivery",
  ],
  [
    "Detuvimos el envío del paquete YT-PK-1234: no saldrá de nuestra bodega. Cuando la bodega lo confirme, le devolvemos lo que pagó por él",
    "We stopped package YT-PK-1234: it will not leave our warehouse. Once the warehouse confirms it, we refund what you paid for it",
  ],
  [
    "Detuvimos el envío del paquete YT-PK-1234: no saldrá de nuestra bodega. No se le cobró nada por él",
    "We stopped package YT-PK-1234: it will not leave our warehouse. You were not charged for it",
  ],
];

describe("the database's timeline notes on an order page", () => {
  it("reads every fixed note in English on an English page", () => {
    for (const [note, english] of NOTES) {
      expect(en.history.databaseNote(note)).toBe(english);
    }
  });

  it("keeps the Spanish note on a Spanish page", () => {
    for (const [note] of NOTES) expect(es.history.databaseNote(note)).toBe(note);
  });

  it("returns a note a person typed unchanged", () => {
    expect(en.history.databaseNote("Llamamos al cliente para coordinar.")).toBe(
      "Llamamos al cliente para coordinar.",
    );
  });
});

describe("the side block «¿Cambió de opinión?»", () => {
  it("promises the products' amount and says the delivery fee stays", () => {
    expect(es.cancel.tooLate("₡21 900", true)).toContain(
      "le devolvemos ₡21 900 por los productos; el costo del envío no se devuelve.",
    );
    expect(en.cancel.tooLate("₡21 900", true)).toContain(
      "we refund ₡21 900 for the products; the delivery fee is not refunded.",
    );
    expect(es.cancel.tooLate(null, false)).toMatch(
      /le devolvemos lo que pagó por los productos\.$/,
    );
    expect(en.cancel.tooLate(null, false)).toMatch(/we refund what you paid for the products\.$/);
  });
});
