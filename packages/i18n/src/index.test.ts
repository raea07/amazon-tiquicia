import { describe, expect, expectTypeOf, it } from "vitest";
import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale, type Messages, t } from "./index";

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

  it("gives the same keys in both languages", () => {
    expect(Object.keys(t("en")).sort()).toEqual(Object.keys(t("es")).sort());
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
