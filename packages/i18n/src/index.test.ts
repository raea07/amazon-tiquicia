import { readFileSync } from "node:fs";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  DEFAULT_LOCALE,
  isLocale,
  kitWords,
  LOCALES,
  type Locale,
  type Messages,
  phoneStoryWords,
  storyWords,
  t,
} from "./index";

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

describe("@yuntera/i18n", () => {
  it("has Spanish and English, Spanish first and by default", () => {
    expect(LOCALES).toEqual(["es", "en"]);
    expect(DEFAULT_LOCALE).toBe("es");
  });

  it("recognises only the two languages", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("es-CR")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("gives the same keys, and the same kind of value, in both languages", () => {
    expect(shape(t("en"))).toEqual(shape(t("es")));
    expect(shape(storyWords("en"))).toEqual(shape(storyWords("es")));
    expect(shape(phoneStoryWords("en"))).toEqual(shape(phoneStoryWords("es")));
    expect(shape(kitWords("en"))).toEqual(shape(kitWords("es")));
  });

  it("holds the shared words the shells used to default to (§19.6)", () => {
    expect(t("es").shell.skipToContent).toBe("Saltar al contenido");
    expect(t("es").shell.sections).toBe("Secciones");
    expect(t("es").busy.loading).toBe("Cargando…");
    expect(t("es").password.show).toBe("Mostrar");
    expect(t("es").password.hide).toBe("Ocultar");
    expect(t("en").shell.skipToContent).toBe("Skip to content");
  });

  it("joins a count and its noun with a no-break space (§3 rule 8)", () => {
    expect(t("es").bulk.chosen(2, "pedido", "pedidos")).toBe("2\u00a0pedidos elegidos");
    expect(t("es").bulk.chosen(1, "producto", "productos")).toBe("1\u00a0producto elegido");
    expect(t("en").bulk.chosen(3, "parcel", "parcels")).toBe("3\u00a0parcels chosen");
    expect(t("es").form.errorSummary(1)).toBe("Revise 1\u00a0dato para continuar");
    expect(t("es").form.errorSummary(2)).toBe("Revise 2\u00a0datos para continuar");
    expect(t("es").pager.summary(1, 7, 214, "pedidos", 1, 31)).toBe(
      "Mostrando 1–7 de 214\u00a0pedidos. Página 1 de 31.",
    );
    expect(t("en").pager.single(4, "products")).toContain("4\u00a0products");
  });

  it("keeps the lockup descriptors in Spanish in English (§19.7)", () => {
    expect(t("en").lockup).toEqual(t("es").lockup);
  });

  it("never writes a long weekday or month in short form, nor a bare ASCII minus in money", () => {
    for (const locale of LOCALES) {
      for (const text of [
        ...strings(t(locale)),
        ...strings(storyWords(locale)),
        ...strings(phoneStoryWords(locale)),
        ...strings(kitWords(locale)),
      ]) {
        expect(text).not.toMatch(/\b(lun|mar|mié|jue|vie|sáb|dom|ene|feb|nov|dic)\.\s/i);
        expect(text).not.toMatch(/₡-/);
      }
    }
  });

  it("story data names no real contact: no e-mail other than the example, no phone, no code", () => {
    for (const locale of LOCALES) {
      for (const text of [...strings(storyWords(locale)), ...strings(phoneStoryWords(locale))]) {
        expect(text).not.toMatch(/\b\d{4}[- ]?\d{4}\b/); // a phone number
        expect(text).not.toMatch(/@(?!ejemplo\.com|example\.com)/);
      }
    }
  });

  it("keeps every message file free of run-time imports, so plain Node can require it", () => {
    for (const file of [
      "shared/es.ts",
      "shared/en.ts",
      "stories/es.ts",
      "stories/en.ts",
      "phone-stories/es.ts",
      "phone-stories/en.ts",
      "shared/kit/es.ts",
      "shared/kit/en.ts",
    ]) {
      const source = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
      for (const line of source.split("\n").filter((l) => /^import\b/.test(l))) {
        expect(line).toMatch(/^import type\b/);
      }
    }
  });

  it("gives the phone story screens the web story pages' page words and long strings, and the shared words", () => {
    for (const locale of LOCALES) {
      const book = phoneStoryWords(locale);
      expect(book.page).toBe(storyWords(locale).page);
      expect(book.long).toBe(storyWords(locale).long);
      expect(book.shared).toBe(t(locale));
    }
  });

  it("types English from Spanish: same keys, strings and sentence builders", () => {
    const es = {
      skip: "Saltar al contenido",
      cart: { count: (n: number) => `${n} productos` },
    } as const;
    type En = Messages<typeof es>;
    expectTypeOf<En>().toEqualTypeOf<{
      readonly skip: string;
      readonly cart: { readonly count: (n: number) => string };
    }>();
    // A missing key does not compile.
    // @ts-expect-error `cart` is missing
    const missing: En = { skip: "Skip to content" };
    expect(missing.skip).toBe("Skip to content");
    expectTypeOf<Locale>().toEqualTypeOf<"es" | "en">();
  });
});
