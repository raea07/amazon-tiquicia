import { describe, expect, it } from "vitest";
import {
  htmlLang,
  localePath,
  otherLocale,
  preferredShopLocale,
  splitLocale,
  switchedPath,
  switchHref,
} from "./paths";

describe("the shop's addresses in two languages (D8)", () => {
  it("keeps every Spanish address as it is today", () => {
    for (const path of ["/", "/carrito", "/p/cafe-molido-tarrazu-340g", "/buscar?q=cafe", "/#x"]) {
      expect(localePath("es", path)).toBe(path);
    }
  });

  it("puts /en in front of an English address, keeping its query and fragment", () => {
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/carrito")).toBe("/en/carrito");
    expect(localePath("en", "/buscar?q=cafe")).toBe("/en/buscar?q=cafe");
    expect(localePath("en", "/?token_hash=x")).toBe("/en?token_hash=x");
    expect(localePath("en", "/#departamentos")).toBe("/en#departamentos");
    expect(localePath("en", "/ingresar?siguiente=%2Fpagar")).toBe(
      "/en/ingresar?siguiente=%2Fpagar",
    );
  });

  it("never prefixes twice, and leaves an address that names its language alone", () => {
    expect(localePath("en", "/en/carrito")).toBe("/en/carrito");
    expect(localePath("en", "/en")).toBe("/en");
    expect(localePath("es", "/en/carrito")).toBe("/en/carrito");
  });

  it("leaves addresses of other sites, fragments and other schemes alone", () => {
    for (const href of [
      "https://example.com/x",
      "//example.com/x",
      "#contenido",
      "mailto:a@b.c",
      "",
    ]) {
      expect(localePath("en", href)).toBe(href);
    }
  });

  it("does not take a path that merely starts with the letters for a language", () => {
    expect(splitLocale("/envios")).toEqual({ locale: "es", path: "/envios", explicit: false });
    expect(localePath("en", "/envios")).toBe("/en/envios");
  });

  it("reads the language of an address", () => {
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/", explicit: false });
    expect(splitLocale("/en/p/x")).toEqual({ locale: "en", path: "/p/x", explicit: false });
    expect(splitLocale("/p/x")).toEqual({ locale: "es", path: "/p/x", explicit: false });
    expect(splitLocale("/es/p/x")).toEqual({ locale: "es", path: "/p/x", explicit: true });
    expect(splitLocale("/es")).toEqual({ locale: "es", path: "/", explicit: true });
  });

  it("gives the same page in the other language", () => {
    expect(switchedPath("/p/cafe?x=1", "en")).toBe("/en/p/cafe?x=1");
    expect(switchedPath("/en/p/cafe?x=1", "es")).toBe("/p/cafe?x=1");
    expect(switchedPath("/en", "es")).toBe("/");
    expect(switchedPath("https://example.com", "en")).toBe("/en");
    expect(otherLocale("es")).toBe("en");
    expect(otherLocale("en")).toBe("es");
    expect(htmlLang("es")).toBe("es-CR");
    expect(htmlLang("en")).toBe("en");
  });

  it("never leaves the shop once the language is taken off (no //other-site)", () => {
    // Each passes a check that refuses only a leading "//" (next-kit's
    // safeReturnPath), and would become "//evil.example" without its language.
    for (const back of [
      "/en//evil.example/x",
      "/es//evil.example",
      decodeURIComponent("%2Fen%2F%2Fevil.example"),
      "/en/\\evil.example",
      "/en/\t/evil.example",
      "/en\\evil.example",
    ]) {
      for (const to of ["es", "en"] as const) {
        const home = to === "en" ? "/en" : "/";
        expect(switchedPath(back, to), `${back} → ${to}`).toBe(home);
        const link = new URL(switchHref(to, back), "https://shop.example");
        expect(link.searchParams.get("volver"), `${back} → ${to}`).toBe(home);
        // What a browser makes of the answer stays on the shop's host.
        expect(new URL(switchedPath(back, to), "https://shop.example").host).toBe("shop.example");
      }
    }
    // An address with a doubled slash later on is still the shop's own.
    expect(switchedPath("/en/p//x", "es")).toBe("/p//x");
  });

  it("links the switch with the page to come back to, encoded", () => {
    expect(switchHref("en", "/buscar?q=cafe")).toBe(
      "/idioma?a=en&volver=%2Fen%2Fbuscar%3Fq%3Dcafe",
    );
    expect(switchHref("es", "/en/carrito")).toBe("/idioma?a=es&volver=%2Fcarrito");
  });

  it("reads which of the two languages a browser puts first, for the offer only", () => {
    expect(preferredShopLocale("en-US,en;q=0.9")).toBe("en");
    expect(preferredShopLocale("es-CR,es;q=0.9,en;q=0.8")).toBe("es");
    expect(preferredShopLocale("fr-FR,fr;q=0.9,en;q=0.5,es;q=0.4")).toBe("en");
    expect(preferredShopLocale("en;q=0.3, es;q=0.7")).toBe("es");
    expect(preferredShopLocale("EN-gb")).toBe("en");
    expect(preferredShopLocale("es;q=0, en;q=0")).toBeNull();
    expect(preferredShopLocale("fr, de")).toBeNull();
    expect(preferredShopLocale("")).toBeNull();
    expect(preferredShopLocale(null)).toBeNull();
    expect(preferredShopLocale("*")).toBeNull();
  });
});
