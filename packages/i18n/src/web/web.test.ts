import { describe, expect, it } from "vitest";
import { LOCALES, t } from "../index";
import { webWords } from "./index";

/** Every key path of a message object, with the kind of each leaf. */
function shape(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [`${prefix}:string`];
  if (typeof value === "function") return [`${prefix}:function/${value.length}`];
  return Object.entries(value as Record<string, unknown>)
    .flatMap(([key, inner]) => shape(inner, prefix ? `${prefix}.${key}` : key))
    .sort();
}

/** Every string a message object can produce (functions called with sample arguments). */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    const args = Array.from({ length: value.length }, (_, i) => (i === 0 ? 2 : `x${i}`));
    return [String((value as (...a: unknown[]) => unknown)(...args))];
  }
  return Object.values(value as Record<string, unknown>).flatMap(strings);
}

describe("the shop's words (apps/web)", () => {
  it("has the same keys, and the same kind of value, in both languages, area by area", () => {
    for (const area of ["shell", "catalogue", "purchase", "orders", "account"] as const) {
      expect(shape(webWords("en")[area]), area).toEqual(shape(webWords("es")[area]));
    }
  });

  it("carries the words shared by every app", () => {
    for (const locale of LOCALES) expect(webWords(locale).shared).toBe(t(locale));
  });

  it("keeps the shell's words the shop showed before the rebuild", () => {
    const { shell, shared } = webWords("es");
    expect(shell.header.accountNav).toBe("Su cuenta");
    expect(shell.header.cart).toBe("Carrito");
    expect(shell.header.departments).toBe("Categorías");
    expect(shell.footer.help.complaint).toBe("Presentar un reclamo");
    // apps/web/src/app/not-found.tsx writes these out for the shopper app's
    // test (apps/shop-native/src/lib/wording.test.ts): they must stay equal.
    expect(shell.states.notFoundTitle).toBe("No encontramos esa página");
    expect(shell.states.notFoundBody).toBe(
      "Puede que el enlace esté mal escrito o que el producto ya no esté a la venta.",
    );
    expect(shell.states.goHome).toBe("Ir al inicio");
    expect(shared.shell.skipToContent).toBe("Saltar al contenido");
  });

  it("answers a wrong delivery address with the sentences the shop showed before, and in English", () => {
    const es = webWords("es").shell.address.errors;
    const en = webWords("en").shell.address.errors;
    expect(es.phone).toBe("Escriba un teléfono costarricense de 8 dígitos.");
    expect(es.pin).toBe(
      "Marque la ubicación de entrega: use su ubicación actual o escriba su código Plus.",
    );
    expect(Object.keys(en)).toEqual(Object.keys(es));
    for (const key of Object.keys(es) as (keyof typeof es)[]) {
      expect(en[key], key).not.toBe(es[key]);
      expect(en[key], key).toMatch(/^[A-Z][^¿¡áéíóúñ]*\.$/);
    }
  });

  it("joins a count and its noun with a no-break space (§3 rule 8)", () => {
    expect(webWords("es").shell.header.cartCount(1)).toBe("1 producto");
    expect(webWords("es").shell.card.ratingCount(2)).toBe("(2 reseñas)");
    expect(webWords("en").shell.header.cartCount(3)).toBe("3 items");
  });

  it("writes no ordinary space inside a time or an amount", () => {
    for (const locale of LOCALES) {
      for (const text of strings(webWords(locale).shell)) {
        expect(text, text).not.toMatch(/\d [ap]\. ?m\./);
        expect(text, text).not.toMatch(/-₡|₡ /);
      }
    }
  });
});

/** Each leaf of a message object as [key path, text] (functions called with sample arguments). */
function leaves(value: unknown, prefix = ""): [string, string][] {
  if (typeof value === "string") return [[prefix, value]];
  if (typeof value === "function") {
    const args = Array.from({ length: value.length }, (_, i) => (i === 0 ? 2 : `x${i}`));
    return [[prefix, String((value as (...a: unknown[]) => unknown)(...args))]];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, inner]) =>
    leaves(inner, prefix ? `${prefix}.${key}` : key),
  );
}

/**
 * What an English page of the shell may still write in Spanish (§19.3,
 * §19.7): proper nouns, the legal name of the company number, place names,
 * the apps' names, the offer of Spanish (written in Spanish on purpose), the
 * name of the Spanish language, and «señas», the Costa Rican word for
 * directions to a house, given beside its English.
 */
const KEPT_IN_SPANISH = [
  "Ver esta página en español",
  "(señas)",
  "SINPE Móvil",
  "Cédula jurídica",
  "San José",
  "Español",
  "vende",
  "central",
  "ruta",
  "bodega",
];

/** Letters and words that give Spanish away; none may stay on an English page of the shell. */
const SPANISH =
  /[ñáéíóú¿¡]|\b(su|sus|usted|el|la|los|las|del|que|por|para|con|una?|es|está|más|aquí|pedido|pedidos|carrito|cuenta|ayuda|ingresar|buscar|volver|inicio|zona|entrega)\b/i;

describe("the shell in English (§19)", () => {
  it("writes no Spanish word in the shell's words or the shared pieces' words", () => {
    const found: string[] = [];
    for (const area of ["shell", "shared"] as const) {
      for (const [key, text] of leaves(webWords("en")[area])) {
        let rest = text;
        for (const kept of KEPT_IN_SPANISH) rest = rest.split(kept).join(" ");
        if (SPANISH.test(rest)) found.push(`${area}.${key}: ${text}`);
      }
    }
    expect(found).toEqual([]);
  });

  it("is not a copy of the Spanish, except for names", () => {
    const spanish = new Map(leaves(webWords("es").shell));
    const copied = leaves(webWords("en").shell)
      .filter(([key, text]) => spanish.get(key) === text)
      .map(([key]) => key);
    // Place names, the company's name, a sample phone number and each
    // language's own name.
    expect(copied).toEqual([
      "footer.areas.0",
      "footer.areas.1",
      "footer.areas.2",
      "footer.areas.3",
      "footer.aboutTitle",
      "address.phonePlaceholder",
      "language.spanish",
      "language.english",
    ]);
  });

  it("offers the other language in that language, on both sides", () => {
    expect(webWords("es").shell.language.offerOther).toBe("Read this page in English");
    expect(webWords("en").shell.language.offerOther).toBe("Ver esta página en español");
  });
});
