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
