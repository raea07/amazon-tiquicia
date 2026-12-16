/**
 * The shop's frame and its shared pieces, in Spanish (usted): the header, the
 * delivery strip, the footer, the root states (not found, error, loading) and
 * the pieces more than one page group draws (product card, price unit, zone
 * notice, breadcrumb, address form). Owned by the shop's shell.
 *
 * Kept free of run-time imports, like every message file (plain Node can
 * require it). Money, dates, times and units come from packages/core;
 * status words stay there too (§4.3, §19.1–3). The words shared with the
 * other apps (skip link, loading, pager…) are in `shared/` (`t(locale)`).
 */

/** «1 producto», «2 productos»: a count and its noun joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const es = {
  /** The page's title and description (the root metadata). */
  meta: {
    /** «Yuntera — <the brand's tagline>»: the tagline comes from packages/brand. */
    description:
      "Compre a vendedores costarricenses y reciba su pedido con nuestros propios repartidores; hoy entregamos en el Gran Área Metropolitana. Pague con SINPE Móvil, tarjeta o contra entrega.",
  },
  /** §7: the header. */
  header: {
    /** The lockup link's accessible name. */
    home: "Yuntera, inicio",
    searchLabel: "Buscar en Yuntera",
    searchPlaceholder: "¿Qué ocupa?",
    searchButton: "Buscar",
    /** The navigation that holds Ayuda, the account and the cart. */
    accountNav: "Su cuenta",
    signIn: "Ingresar",
    /** When a signed-in person has no name yet. */
    myAccount: "Mi cuenta",
    cart: "Carrito",
    /** The cart count's words for assistive technology: «2 productos». */
    cartCount: (n: number) => counted(n, "producto", "productos"),
    help: "Ayuda",
    /** The department bar (from 900 px). */
    departments: "Categorías",
    allDepartments: "Todas las categorías",
    /** «Más (9)»: the departments that do not fit the bar. */
    more: (n: number) => `Más (${n})`,
    /** The closed header of checkout and sign-in (§7). */
    backToShop: "Volver a la tienda",
    backToCart: "Volver al carrito",
  },
  /** §5.5: the delivery strip. The sentence itself is core's deliveryStripSentence. */
  strip: {
    /** The zone the strip names before the shopper chooses one. */
    defaultPlace: "el GAM",
    chooseZone: "Elija su zona",
    changeZone: "Cambiar zona",
    /** A district the shopper chose that we do not serve. */
    notServed: (district: string) => `Por ahora no entregamos en ${district}.`,
    notServedNext: "Elija otro distrito para ver cuándo le llega.",
    /** When the estimate cannot be read: no promise at all. */
    unknown: "Entregamos en el Gran Área Metropolitana con nuestros propios repartidores.",
  },
  /** §7: the footer. */
  footer: {
    facts: {
      payTitle: "Pague como prefiera:",
      pay: "SINPE Móvil, tarjeta o en efectivo cuando recibe.",
      returnsTitle: "Devoluciones sin enredos:",
      returns: "8 días hábiles desde que recibe, sin dar explicaciones.",
      deliveryTitle: "Entrega propia:",
      delivery: "con nuestros propios repartidores, hasta su puerta.",
    },
    whereTitle: "Dónde entregamos",
    where:
      "En el Gran Área Metropolitana. La fecha y el costo del envío a su distrito aparecen en cada producto.",
    areas: ["San José", "Heredia", "Alajuela", "Cartago"],
    checkZone: "Vea si llegamos a su distrito",
    helpTitle: "Ayuda",
    help: {
      delivery: "Entregas y zonas",
      returns: "Devoluciones y garantía",
      payments: "Medios de pago",
      complaint: "Presentar un reclamo",
    },
    aboutTitle: "Yuntera",
    about: {
      ranking: "Cómo ordenamos los resultados",
      terms: "Términos y condiciones",
      privacy: "Privacidad",
      deleteAccount: "Eliminar su cuenta",
    },
    /**
     * The legal line: «<legal name>. Cédula jurídica: … Contacto: <e-mail>. …».
     * `name` is the plain brand name, for a language that describes the
     * entity in its own words (the legal name is a Spanish placeholder until
     * the company is incorporated).
     */
    legal: (legalName: string, _name: string, email: string) =>
      `${legalName}. Cédula jurídica: pendiente de inscripción. Contacto: ${email}. Todos los precios están en colones e incluyen el IVA.`,
  },
  /** §11, T14: the root states. */
  states: {
    notFoundTitle: "No encontramos esa página",
    notFoundBody: "Puede que el enlace esté mal escrito o que el producto ya no esté a la venta.",
    goHome: "Ir al inicio",
    /** What the error page adds for a shopper who was paying. */
    errorPaying:
      "Si estaba pagando, revise “Sus pedidos” antes de intentarlo otra vez: no le cobraremos dos veces.",
    loading: "Cargando la página…",
    /** T14 error page: the title (the error-reports journey waits for this heading). */
    errorTitle: "Algo falló de nuestro lado",
    /** The sentence before the advice. */
    errorNotYours: "No es culpa suya.",
    /** Added once the report reached the error tracker. */
    errorTeamTold: "Ya le avisamos al equipo de Yuntera.",
    retry: "Intentar de nuevo",
    /** The error page's way back (a plain link to the home page). */
    backHome: "Volver al inicio",
    /** The page that fails on purpose for the error-reports journey (local runs only). */
    drillTitle: "Prueba de errores",
  },
  /** §5.7: the product card as the shop draws it. */
  card: {
    madeHere: "Hecho en Costa Rica",
    deliveredByUs: "Entregado por Yuntera",
    shippedBySeller: "Enviado por el vendedor",
    outOfStock: "Agotado por ahora",
    noReviews: "Sin reseñas todavía",
    regularPrice: "Precio regular:",
    /** «4,5 de 5». The score is written by the caller with a decimal comma. */
    ratingValue: (score: string) => `${score} de 5`,
    /** «(2 reseñas)». */
    ratingCount: (n: number) => `(${counted(n, "reseña", "reseñas")})`,
    /** «Vendido por Cafetal Los Santos». */
    soldBy: (shop: string) => `Vendido por ${shop}`,
  },
  /** §5.7, §5.12: the unit price under a price: «₡1 456 por 100 g». */
  unitPrice: (price: string, quantity: string) => `${price} por ${quantity}`,
  /** §5.21 */
  breadcrumb: {
    label: "Ruta",
    home: "Inicio",
  },
  /** The zone notice: a page that cannot deliver to the shopper's district. */
  zone: {
    title: "Por ahora no entregamos en su zona",
    body: "Elija otro distrito para ver la fecha y el costo del envío.",
    action: "Elegir otra zona",
  },
  /** §11: the empty state's default action. */
  empty: {
    backHome: "Volver al inicio",
  },
  /** The address form (checkout and the account page). */
  address: {
    recipient: "Nombre de quien recibe",
    phone: "Teléfono",
    phonePlaceholder: "8888-1234",
    phoneHint: "El repartidor llama o escribe a este número si no encuentra la casa.",
    senas: "Señas",
    senasPlaceholder:
      "De la iglesia 200 metros al sur y 50 al este, casa esquinera con portón negro",
    senasHint:
      "Como se las daría a un vecino: referencias, color de la casa, portón, número de apartamento.",
    pinLegend: "Ubicación exacta de la entrega",
    pinExplanation:
      "Las señas ayudan al repartidor; el punto en el mapa es lo que lo lleva hasta su puerta.",
    pinEmptyHint:
      "Si pide para otra casa, abra ese lugar en Google Maps y copie el código Plus que aparece.",
    save: "Guardar dirección",
    saving: "Guardando…",
    /** What saving the address says when a field is wrong (app/address-actions.ts). */
    errors: {
      recipient: "Escriba el nombre completo de quien recibe.",
      district: "Elija la provincia, el cantón y el distrito.",
      senas: "Agregue más detalle a las señas: referencias, color de la casa, portón.",
      pin: "Marque la ubicación de entrega: use su ubicación actual o escriba su código Plus.",
      phone: "Escriba un teléfono costarricense de 8 dígitos.",
    },
  },
  /**
   * D7 A: a Spanish page offers English in one line (above the header), and
   * the account's language choice. Each language's name is written in that
   * language, on Spanish and English pages alike.
   */
  language: {
    /** Written in the language it offers. */
    offerOther: "Read this page in English",
    /** The name of the offer's row (a labelled region), in the page's language. */
    offerRegion: "Idioma de la página",
    otherName: "English",
    /** The language choice of the account page (components/shell/language-choice.tsx). */
    choiceTitle: "Idioma",
    choiceHint:
      "La tienda se muestra en el idioma que elija. Los montos se escriben igual en los dos idiomas.",
    spanish: "Español",
    english: "English",
    /** After the language in use. */
    current: "(el que usa ahora)",
    /**
     * Said on an English page above a form that is still Spanish only
     * (next-kit's account forms); never shown on a Spanish page.
     */
    keptSpanish: "Este formulario todavía está solo en español.",
  },
  /** What a Server Action says when something failed that has no message of its own. */
  actions: {
    genericError: "Algo salió mal de nuestro lado. Inténtelo de nuevo en un momento.",
  },
} as const;
