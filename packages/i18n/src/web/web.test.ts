import { describe, expect, it } from "vitest";
import { kitWords, LOCALES, phoneStoryWords, storyWords, t } from "../index";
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
    // The shopper app keeps its own not-found words equal to these
    // (apps/shop-native/src/lib/wording.test.ts, to read them from here).
    expect(shell.states.notFoundTitle).toBe("No encontramos esa página");
    expect(shell.states.notFoundBody).toBe(
      "Puede que el enlace esté mal escrito o que el producto ya no esté a la venta.",
    );
    expect(shell.states.goHome).toBe("Ir al inicio");
    expect(shared.shell.skipToContent).toBe("Saltar al contenido");
  });

  it("says an arrival day one way in the cart, the checkout and on the product page", () => {
    for (const locale of LOCALES) {
      const { purchase, catalogue } = webWords(locale);
      const product = catalogue.product;
      expect(purchase.arrives("D"), locale).toBe(`${product.arrives} ${product.arrivesOn("D")}`);
      expect(purchase.arrivesBetween("A", "B"), locale).toBe(
        `${product.arrives} ${product.arrivesBetween("A", "B")}`,
      );
      expect(purchase.checkout.summary.arrivesIn("D", "X").startsWith(purchase.arrives("D"))).toBe(
        true,
      );
    }
  });

  it("refuses a wrong sign-in with the same sentence on the page and in the shared sign-in action", () => {
    // The shop's sign-in page and next-kit's passwordSignIn say the same words
    // (next-kit's test also holds them equal to the database's message).
    for (const locale of LOCALES) {
      expect(webWords(locale).account.authErrors.noMatch, locale).toBe(
        kitWords(locale).signIn.noMatch,
      );
    }
    expect(kitWords("en").signIn.noMatch).toBe("The email or password does not match.");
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
  if (typeof value === "function") return [[prefix, called(value)]];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, inner]) =>
    leaves(inner, prefix ? `${prefix}.${key}` : key),
  );
}

/**
 * A message function's text with sample arguments: a number first and words
 * after; if it needs words where a number was given, words throughout.
 */
// biome-ignore lint/complexity/noBannedTypes: any message function, whatever it takes
function called(fn: Function): string {
  const call = fn as (...a: unknown[]) => unknown;
  const tries = [
    Array.from({ length: fn.length }, (_, i) => (i === 0 ? 2 : `x${i}`)),
    Array.from({ length: fn.length }, (_, i) => `x${i}`),
    Array.from({ length: fn.length }, () => 2),
  ];
  for (const args of tries) {
    try {
      return String(call(...args));
    } catch {
      // try the next set of arguments
    }
  }
  throw new Error(`no sample arguments fit ${fn.name || "a message function"}`);
}

/**
 * What an English page of the shop may still write in Spanish (§19.3,
 * §19.7): the fiscal documents' and identity numbers' legal names and the
 * consumer authority's name (each with its English beside it), proper nouns,
 * the legal name of the company number, place names,
 * the apps' names, the offer of Spanish (written in Spanish on purpose), the
 * name of the Spanish language, and «señas», the Costa Rican word for
 * directions to a house, given beside its English.
 */
const KEPT_IN_SPANISH = [
  // The fiscal and legal names, each given beside its English (§19.3).
  "(factura)",
  "(factura electrónica)",
  "(tiquete electrónico)",
  "Cédula física",
  "cédula física",
  "cédula jurídica",
  "Cédula de identidad",
  "(Comisión Nacional del Consumidor)",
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

/**
 * Letters and words that give Spanish away; none may stay on an English page.
 * Besides accents and the most common Spanish words, it knows the verbs the
 * shop says to a shopper in the usted form («pague», «escriba», «elija»…), so
 * a sentence half translated («Pague as you like», «Pay como prefiera») fails.
 */
const SPANISH = new RegExp(
  [
    "[ñáéíóú¿¡]",
    "\\b(?:su|sus|usted|ustedes|el|la|los|las|del|al|lo|le|les|se|que|qué|por|para|con|sin|una?|unos|unas|es|son|está|están|fue|hay|muy|ya|más|menos|aquí|como|pero|también|todo|toda|todos|todas|este|esta|esto|estos|estas|ese|esa|hoy|ayer|nuestro|nuestra|nuestros|nuestras|mi|mis|de|en|y|o|si|cuando|donde|desde|hasta|entre|sobre|gracias)\\b",
    "\\b(?:pedido|pedidos|carrito|cuenta|ayuda|ingresar|buscar|volver|inicio|zona|entrega|tienda|tiendas|contraseña|correo|compra|compras|precio|precios|producto|productos|vendedor|vendedores|dirección|direcciones|reseña|reseñas|factura|devolución|reclamo|consulta|consultas|aviso|avisos)\\b",
    "\\b(?:pague|escriba|elija|revise|pulse|compre|reciba|quite|agregue|prefiera|intente|ingrese|abra|marque|vuelva|siga|guarde|cambie|confirme|cancele|pida|espere|llame|cuéntenos|díganos|mire|vea|lea|busque|deje|ponga|haga|tenga|puede|pueden|quiere|necesita|ocupa)\\b",
  ].join("|"),
  "i",
);

/** The words of a text, lower case, two letters or more. */
const wordsOf = (text: string): string[] => text.toLowerCase().match(/[a-záéíóúñü]{2,}/g) ?? [];

/**
 * Words both languages' messages use for the same thing: place and brand
 * names, the kept fiscal names, units, and English words that are also
 * Spanish words. Any other word of the Spanish messages on an English page
 * is Spanish left behind («Llega», «como»…). A new shared word is added
 * here on purpose, never to quiet the test.
 */
const BOTH_LANGUAGES = new Set<string>([
  "alajuela",
  "cartago",
  "colones",
  "color",
  "com",
  "complete",
  "costa",
  "dd",
  "dimex",
  "english",
  "error",
  "final",
  "gam",
  "general",
  "google",
  "hacienda",
  "heredia",
  "in",
  "legal",
  "maps",
  "mm",
  "nite",
  "no",
  "onvo",
  "original",
  "page",
  "personal",
  "plus",
  "postal",
  "read",
  "real",
  "regular",
  "rica",
  "sale",
  "sms",
  "this",
  "tiquete",
  "total",
  "undefined",
  "use",
  "web",
  "whatsapp",
  "xml",
  "yt",
  "yuntera",
]);

/**
 * British spellings and words that American English says otherwise
 * («cancelled», «tick the box», «e-mail», «licence», «-ise» verbs).
 */
// A copy lives in packages/db/src/english.test.ts for the database's messages:
// change both together.
const BRITISH =
  /\b(?:cancell(?:ed|ing)|(?:un)?tick(?:s|ed|ing)?|e-mails?|licence|authoris\w*|organis\w*|recognis\w*|colour\w*|favourite\w*|centre|behaviour)\b/i;

/** The areas of the shop's words; every one is checked in English. */
const AREAS = ["shell", "shared", "catalogue", "purchase", "orders", "account"] as const;

describe("the shop in English (§19)", () => {
  it("writes no Spanish word in any area's words", () => {
    const found: string[] = [];
    for (const area of AREAS) {
      for (const [key, text] of leaves(webWords("en")[area])) {
        let rest = text;
        for (const kept of KEPT_IN_SPANISH) rest = rest.split(kept).join(" ");
        if (SPANISH.test(rest)) found.push(`${area}.${key}: ${text}`);
      }
    }
    expect(found).toEqual([]);
  });

  it("uses no word of the Spanish messages that English does not share", () => {
    const spanish = new Set(
      AREAS.flatMap((area) => leaves(webWords("es")[area])).flatMap(([, text]) => wordsOf(text)),
    );
    const found: string[] = [];
    for (const area of AREAS) {
      for (const [key, text] of leaves(webWords("en")[area])) {
        let rest = text;
        for (const kept of KEPT_IN_SPANISH) rest = rest.split(kept).join(" ");
        const borrowed = wordsOf(rest).filter((w) => spanish.has(w) && !BOTH_LANGUAGES.has(w));
        if (borrowed.length > 0) found.push(`${area}.${key}: ${borrowed.join(", ")}`);
      }
    }
    expect(found).toEqual([]);
  });

  it("catches a sentence that is half Spanish (the guard itself)", () => {
    for (const half of [
      "Pague as you like:",
      "Pay como prefiera:",
      "Paying with su card:",
      "Your tienda is ready.",
      "Llega mañana",
    ]) {
      expect(SPANISH.test(half), half).toBe(true);
    }
    for (const english of [
      "Pay as you prefer:",
      "Your order is on its way.",
      "Delivered by Yuntera",
      "Cash on delivery",
    ]) {
      expect(SPANISH.test(english), english).toBe(false);
    }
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

  it("spells the American way, in the shop's words, next-kit's and the story books' (decision 84)", () => {
    const sources = [
      ...AREAS.map((area) => [area, webWords("en")[area]] as const),
      ["kit", kitWords("en")] as const,
      ["stories", storyWords("en")] as const,
      ["phone-stories", phoneStoryWords("en").phone] as const,
    ];
    const found = sources.flatMap(([area, words]) =>
      leaves(words)
        .filter(([, text]) => BRITISH.test(text))
        .map(([key, text]) => `${area}.${key}: ${text}`),
    );
    expect(found).toEqual([]);
    // The guard itself.
    for (const british of ["Untick the box", "It was cancelled", "by e-mail", "Authorised"]) {
      expect(BRITISH.test(british), british).toBe(true);
    }
    for (const american of ["Uncheck the box", "Canceled", "by email", "Check your email"]) {
      expect(BRITISH.test(american), american).toBe(false);
    }
  });

  it("offers the other language in that language, on both sides", () => {
    expect(webWords("es").shell.language.offerOther).toBe("Read this page in English");
    expect(webWords("en").shell.language.offerOther).toBe("Ver esta página en español");
  });
});
