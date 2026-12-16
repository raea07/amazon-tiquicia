/**
 * The words of the shop's catalogue pages (/, /buscar, /c/[slug], /p/[slug], /tienda/[slug], /zona and /reportar), in Spanish (usted).
 * Owned by the catalogue page group: add keys here as the pages move their words
 * out of the code. Keep it free of run-time imports. Status words stay in
 * packages/core; money, dates, times and units come from core's formats and
 * reach these sentences already written (a price is «₡4 950», a count «2 productos»).
 */

export const es = {
  /** T1: the home page. */
  home: {
    /** The page's one h1 (read by assistive technology; the page shows departments first). */
    heading: "Yuntera: compre a vendedores costarricenses y se lo llevamos a su puerta",
    departments: "Departamentos",
    /** «Todas las categorías (14)». */
    allDepartments: (count: string) => `Todas las categorías (${count})`,
    madeHere: "Hecho en Costa Rica",
    seeAll: "Ver todo",
    popular: "Lo que más se está llevando",
    /** When the catalogue cannot be read. */
    emptyTitle: "Todavía no hay productos a la venta",
    emptyBody: "Estamos sumando vendedores. Vuelva pronto.",
  },
  /** T2: search, category and the filters. */
  list: {
    searchTitle: "Buscar",
    resultsFor: (query: string) => `Resultados para “${query}”`,
    allProducts: "Todos los productos",
    /** The heading over the grid, for assistive technology. */
    resultsHeading: "Productos",
    /** The words the shop's phone app also reads (apps/shop-native brand-filter). */
    loading: "Cargando productos…",
    categoryNotFound: "Categoría no encontrada",
    categoryDescription: (name: string) =>
      `${name} de vendedores costarricenses, con entrega propia.`,
    /** «24 productos» (the count written by core's formatQuantity). */
    count: (products: string) => products,
    /** «2 productos con los filtros elegidos». */
    countFiltered: (products: string) => `${products} con los filtros elegidos`,
    filtersTitle: "Filtrar",
    /** «Filtrar y ordenar (2)»: the phone's button that opens the filters. */
    openFilters: (applied: number) =>
      applied > 0 ? `Filtrar y ordenar (${applied})` : "Filtrar y ordenar",
    closeFilters: "Cerrar los filtros",
    filtersLabel: "Filtros y orden",
    sortBy: "Ordenar por",
    sorts: {
      relevance: "Más relevantes",
      price_asc: "Precio: menor a mayor",
      price_desc: "Precio: mayor a menor",
      rating: "Mejor calificados",
      newest: "Más nuevos",
    },
    subcategories: "Subcategoría",
    brand: "Marca",
    allBrands: "Todas las marcas",
    /** «Volcán (5)». */
    brandOption: (name: string, count: number) => `${name} (${count})`,
    availability: "Disponibilidad",
    inStockOnly: "Solo disponibles",
    apply: "Aplicar los filtros",
    applied: "Filtros aplicados:",
    /** A chip's accessible name: «Quitar el filtro Volcán». */
    removeFilter: (what: string) => `Quitar el filtro ${what}`,
    removeAll: "Quitar todos",
    /** «Mostrando 5 productos de Volcán»; «esa marca» when its name is unknown. */
    brandSummary: (products: string, brand: string | null) =>
      `Mostrando ${products} de ${brand ?? "esa marca"}`,
    pagerLabel: "Páginas de resultados",
    /** The plural the pager counts. */
    pagerNoun: "productos",
    brandEmptyTitle: "No hay productos de esa marca aquí",
    brandEmptyBody: "Pruebe con otra marca o quite el filtro para ver todos los productos.",
    brandEmptyClear: "Quitar el filtro de marca",
    noResultsTitle: (query: string) => `No encontramos resultados para “${query}”`,
    noResultsBody:
      "Revise la ortografía o pruebe con una palabra más general. También puede buscar por departamento.",
    emptyTitle: "Todavía no hay productos aquí",
    emptyBody: "Estamos sumando vendedores. Vuelva pronto.",
    seeAllProducts: "Ver todos los productos",
    inStockEmptyTitle: "No hay productos disponibles con estos filtros",
    inStockEmptyBody: "Quite «Solo disponibles» para ver también los que están agotados por ahora.",
  },
  /** T3: the product page. */
  product: {
    notFound: "Producto no encontrado",
    loading: "Cargando el producto…",
    /** The buy box's accessible name (the journeys find it by it). */
    buy: "Comprar",
    finalPrice: "Precio final, IVA incluido.",
    /** «Llega» before the date the offer gives («Llega el viernes 27 de noviembre»). */
    arrives: "Llega",
    /** The date part, written by core's formatDay in the long form. */
    arrivesOn: (day: string) => `el ${day}`,
    arrivesBetween: (first: string, last: string) => `entre el ${first} y el ${last}`,
    ownDrivers: "Lo llevan nuestros propios repartidores.",
    quantity: "Cantidad",
    addToCart: "Agregar al carrito",
    adding: "Agregando…",
    addOffer: "Agregar esta oferta al carrito",
    /** The answer of the action, read by the journeys. */
    added: "Agregado al carrito.",
    goToCart: "Ver el carrito",
    /** «Envío ₡1 500.» */
    shipping: (fee: string) => `Envío ${fee}.`,
    /** «Envío ₡1 500; gratis en pedidos desde ₡25 000.» */
    shippingFree: (fee: string, threshold: string) =>
      `Envío ${fee}; gratis en pedidos desde ${threshold}.`,
    chooseZone: "Elija su zona para confirmar la fecha",
    /** «Quedan 3 unidades» (the count written by core's formatQuantity). */
    fewLeft: (units: string) => `Quedan ${units}`,
    oneLeft: "Queda 1 unidad",
    soldOutNow: "Agotado por ahora",
    soldOutNowBody: "Ningún vendedor tiene existencias de esta opción en este momento.",
    unavailableTitle: "No disponible por ahora",
    unavailableBody: "Ningún vendedor tiene este producto en este momento.",
    soldBy: "Vendido por",
    fromWarehouse: "Entrega: sale de la bodega de Yuntera.",
    fromSeller: "Entrega: el vendedor lo despacha y Yuntera lo entrega.",
    returnsTerm: "Devolución",
    returns: "8 días hábiles desde que lo recibe, sin dar explicaciones.",
    warrantyTerm: "Garantía",
    /** «12 meses con el vendedor.» (the months written by core's formatQuantity). */
    warrantySeller: (months: string) => `${months} con el vendedor.`,
    warrantyLaw: "30 días hábiles por ley.",
    paymentTerm: "Pago",
    payment: "SINPE Móvil, tarjeta o contra entrega.",
    variants: "Elija una opción",
    variantsSelect: "Opción",
    showVariant: "Ver esta opción",
    /** «₡19 500 · llega el viernes 27». */
    variantSentence: (price: string, arrival: string | null) =>
      arrival ? `${price} · llega ${arrival}` : price,
    /**
     * The variant's arrival in core's short day form (§5.33): «el viernes 27»,
     * or «mañana» as it is (`word`: the day is «hoy» or «mañana»).
     */
    variantOn: (day: string, word: boolean) => (word ? day : `el ${day}`),
    /** «entre el viernes 27 y el sábado 28», «entre mañana y el viernes 27». */
    variantBetween: (first: string, firstWord: boolean, last: string, lastWord: boolean) =>
      `entre ${firstWord ? first : `el ${first}`} y ${lastWord ? last : `el ${last}`}`,
    variantSoldOut: "Agotado por ahora",
    about: "Sobre el producto",
    report: "Reportar un problema",
    offersTitle: "Otras ofertas de este producto",
    /** «Otras ofertas de este producto (1)». */
    offersHeading: (n: number) => `Otras ofertas de este producto (${n})`,
    offersExplain:
      "Mostramos primero la oferta nueva con existencias y el precio más bajo; si cuestan lo mismo, la que se publicó antes. Puede comprar cualquiera de estas.",
    offersHow: "Cómo las ordenamos",
    soldOut: "Agotado",
    /** The stamp of an offer that arrives before the one in the buy box. */
    arrivesSooner: "Llega antes",
    /** «−20 %», the discount stamp (the figure written by core's formatQuantity). */
    discount: (percent: string) => `−${percent}`,
    reviewsTitle: "Reseñas de quienes lo compraron",
    /** «de 5 · 2 reseñas» after the big score. */
    reviewsOutOf: (reviews: string) => `de 5 · ${reviews}`,
    noReviews: "Todavía no tiene reseñas. Solo puede reseñar quien compró y recibió el producto.",
    /** «5 estrellas», «1 estrella». */
    stars: (n: number) => (n === 1 ? "1 estrella" : `${n} estrellas`),
    /** The histogram's words for assistive technology: «5 estrellas: 1 reseña». */
    starsCount: (stars: string, reviews: string) => `${stars}: ${reviews}`,
    reviewsPolicy:
      "Publicamos las reseñas de compras verificadas, buenas y malas. Solo retiramos las que incumplen las reglas, como insultos o datos personales.",
    /** «5 de 5». */
    reviewScore: (n: number) => `${n} de 5`,
    sellerReply: "Respuesta del vendedor:",
    boughtTogether: "Quienes compraron esto también llevaron",
    similar: "Productos parecidos",
    /** The gallery (§13). */
    gallery: {
      /** The gallery's accessible name: «Fotos de <product>» (the journeys find it by «Fotos de»). */
      label: (title: string) => `Fotos de ${title}`,
      roleCarousel: "carrusel",
      rolePhoto: "foto",
      keys: "Use las flechas para cambiar de foto",
      /** «2 de 3». */
      position: (n: number, count: number) => `${n} de ${count}`,
      previous: "Foto anterior",
      next: "Foto siguiente",
      /** «Foto 2 de 3» (the journeys wait for it). */
      counter: (n: number, count: number) => `Foto ${n} de ${count}`,
      thumbnails: "Miniaturas",
      /** «Ver foto 2: <what it shows>». */
      show: (n: number, alt: string) => `Ver foto ${n}: ${alt}`,
      none: "Este producto todavía no tiene fotos.",
    },
    /** The bar that stays at the bottom of a phone once the buy box has scrolled away. */
    stickyLabel: "Comprar este producto",
  },
  /** T2 storefront: a shop's page. */
  shop: {
    notFound: "Tienda no encontrada",
    loading: "Cargando la tienda…",
    /** The description used for search engines when the shop wrote none. */
    metaDescription: (shop: string) => `Productos de ${shop} en Yuntera.`,
    trail: "Tiendas",
    about: "Sobre la tienda",
    /** «Vende en Yuntera desde el lunes 2 de noviembre de 2026». */
    since: (day: string) => `Vende en Yuntera desde el ${day}`,
    products: "Sus productos",
    productsNote:
      "Con el precio de esta tienda. En cada producto puede ver si otras tiendas también lo venden.",
    deliveredByUs: "Entrega: Yuntera",
    emptyTitle: "Esta tienda no tiene productos a la venta ahora",
    emptyBody: "Vuelva pronto o busque el producto en otras tiendas.",
    emptyAction: "Buscar en todo Yuntera",
    pagerLabel: "Páginas de productos de la tienda",
  },
  /** T12: the delivery zone. */
  zone: {
    metaTitle: "Su zona de entrega",
    title: "¿Dónde le entregamos?",
    intro:
      "Con su distrito le decimos la fecha exacta y el costo del envío, o si por ahora no entregamos ahí.",
    loading: "Cargando los distritos…",
    save: "Usar esta zona",
    saving: "Actualizando…",
    updating: "Actualizando la fecha de entrega y el envío para su zona…",
    invalid: "Elija la provincia, el cantón y el distrito.",
    /** The three lists of the district picker (provincia → cantón → distrito). */
    province: "Provincia",
    canton: "Cantón",
    district: "Distrito",
    /** The empty first choice of each list. */
    choose: "Elija…",
    /** After a district that is not served yet, in its list. */
    notServedMark: " (por ahora no entregamos)",
    /**
     * The hint under «Distrito» once one is chosen: «Código postal 10101. Sí
     * entregamos aquí.» (plain strings: the picker is a client component).
     */
    postalCode: "Código postal",
    served: "Sí entregamos aquí.",
    notServed: "Por ahora no entregamos en esta zona. Elija otro distrito.",
  },
  /** T12: reporting a listing, a review or a shop. */
  report: {
    metaTitle: "Reportar un problema",
    title: "Reportar un problema",
    intro:
      "Si algo en la tienda es ilegal, peligroso, falso o engañoso, avísenos. Revisamos cada reporte y, si incumple las reglas, lo retiramos.",
    loading: "Cargando el formulario…",
    unknownTitle: "No sabemos qué quiere reportar",
    unknownBody:
      "Use el enlace «Reportar un problema» de la página del producto. Para otra cosa, escríbanos desde la página de ayuda.",
    unknownAction: "Ir a la ayuda",
    /** «Qué pasa con esta publicación». */
    what: {
      product: "Qué pasa con esta publicación",
      review: "Qué pasa con esta reseña",
      seller: "Qué pasa con esta tienda",
    },
    reasonLegend: "¿Qué problema tiene?",
    reasons: {
      illegal_product: "Es ilegal venderlo",
      counterfeit: "Es falsificado",
      unsafe: "Es peligroso",
      misleading: "La información es engañosa",
      intellectual_property: "Usa una marca, fotos o textos ajenos",
      abuse: "Tiene contenido ofensivo",
      other: "Otro problema",
    },
    reasonSentences: {
      illegal_product: "Un producto que la ley no permite vender en Costa Rica.",
      counterfeit: "Una copia que se hace pasar por una marca.",
      unsafe: "Puede hacer daño a quien lo use.",
      misleading: "El precio, la foto o la descripción no dicen la verdad.",
      intellectual_property: "Usa algo de otra persona o empresa sin permiso.",
      abuse: "Insultos, amenazas o datos personales de alguien.",
      other: "Cuéntenos qué pasa en el campo de abajo.",
    },
    details: "Cuéntenos qué pasa",
    detailsHint:
      "Lo que nos ayude a revisarlo: qué vio y dónde. Hasta 2000 caracteres. Obligatorio si eligió «Otro problema».",
    email: "Su correo",
    emailHintVisitor:
      "Para escribirle sobre este reporte si necesitamos más datos. No le enviamos mensajes automáticos.",
    emailHintSignedIn: "Si quiere respuesta en otro correo. No le enviamos mensajes automáticos.",
    send: "Enviar el reporte",
    sending: "Enviando…",
    back: "Volver a la tienda",
    /** The way back once sent, when the report came from a product page. */
    backToProduct: "Volver al producto",
    /** The answers of the action. */
    chooseReason: "Elija qué problema tiene.",
    detailsTooLong: "Los detalles pueden tener hasta 2000 caracteres.",
    detailsRequired: "Cuéntenos qué pasa: con «Otro problema» lo necesitamos para revisarlo.",
    unknownTarget: "No sabemos qué quiere reportar. Vuelva a la página y use el enlace de nuevo.",
    emailRequired: "Escriba su correo para que podamos pedirle más datos si hace falta.",
    emailInvalid: "Revise el correo: debe tener la forma nombre@dominio.com.",
    sent: "Recibimos su reporte. Lo revisamos y, si incumple las reglas, lo retiramos de la tienda. Gracias por avisarnos.",
  },
  /** The answers of the cart action of the product page. */
  actions: {
    invalidQuantity: "Elija una cantidad válida.",
    cartFull: "Su carrito está lleno. Complete este pedido antes de agregar más productos.",
  },
} as const;
