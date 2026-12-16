/**
 * The words of the shop's purchase pages (/carrito and /pagar (checkout, invoice request)), in Spanish (usted).
 * Owned by the purchase page group: add keys here as the pages move their words
 * out of the code. Keep it free of run-time imports. Status words stay in
 * packages/core; money, dates, times and units come from core's formats: a
 * function here receives them already written («₡19 500», «viernes 27 de
 * noviembre») and only puts the words around them.
 *
 * Some cart sentences are repeated word for word by the shopper phone app
 * (apps/shop-native cart-wording.ts, checked by its cart-wording test):
 * «se agotó.», «ya no está a la venta.», «La oferta que eligió ya no está a la
 * venta.», «lo vende a», «(le quedan», «Cambiar a la oferta de», «y ninguna
 * otra tienda lo vende ahora. Quítelo para continuar con su compra.» and the
 * two `unavailableFooter` sentences. Change them together.
 */

export const es = {
  /** /carrito (T4, carrito.html). */
  cart: {
    metaTitle: "Carrito",
    title: "Su carrito",
    linesLabel: "Productos en su carrito",
    empty: {
      title: "Su carrito está vacío",
      body: "Cuando agregue productos los verá aquí.",
      action: "Ver productos",
    },
    failed: {
      title: "No pudimos abrir su carrito",
      body: "No es culpa suya y sus productos siguen guardados. Intente de nuevo en un momento.",
      action: "Intentar de nuevo",
    },
    soldBy: (seller: string) => `Vendido por ${seller}`,
    /** «Negro · Vendido por Tienda Sendero». */
    variantSoldBy: (variant: string, seller: string) => `${variant} · Vendido por ${seller}`,
    /** «₡19 500 c/u». */
    each: (price: string) => `${price} c/u`,
    quantityOf: (title: string) => `Cantidad de ${title}`,
    quantity: "Cantidad",
    less: "Quitar uno",
    more: "Agregar uno",
    remove: "Quitar",
    removeLabel: (title: string) => `Quitar ${title} del carrito`,
    removeUnnamed: "Quitar este producto del carrito",
    stepperHint: "La cantidad se actualiza al tocar − o +.",
    /**
     * The line asks for more units than are left («1 unidad», «3 unidades»,
     * already written by core; `count` chooses «queda» or «quedan»).
     */
    fewLeft: (left: string, count: number) =>
      `Solo ${count === 1 ? "queda" : "quedan"} ${left}. Baje la cantidad con −: con más unidades no podremos confirmar su pedido.`,
    /** §5.28: the notice after «Quitar», with «Deshacer». */
    removed: {
      named: (title: string) => `Quitó «${title}» del carrito.`,
      unnamed: "Quitó un producto del carrito.",
      undo: "Deshacer",
      undoing: "Devolviendo al carrito…",
    },
    unavailable: {
      unnamed: "Producto no disponible",
      gone: (seller: string) => `La oferta de ${seller} ya no está disponible`,
      goneUnnamed: "Ya no está disponible",
      /** After `gone`/`goneUnnamed`: nobody else sells it now. */
      nobodyElse: (gone: string) =>
        `${gone} y ninguna otra tienda lo vende ahora. Quítelo para continuar con su compra.`,
      /** After `gone`/`goneUnnamed`: the other shops could not be checked. */
      unchecked: (gone: string) =>
        `${gone}. No pudimos revisar si otra tienda lo vende: recargue la página para intentarlo de nuevo, o quítelo para continuar con su compra.`,
      soldOut: (seller: string) => `La oferta de ${seller} se agotó.`,
      offSale: (seller: string) => `La oferta de ${seller} ya no está a la venta.`,
      offSaleUnnamed: "La oferta que eligió ya no está a la venta.",
      /** «Tienda Sendero lo vende a ₡19 500» (the caller adds the left count and the period). */
      otherSells: (seller: string, price: string) => `${seller} lo vende a ${price}`,
      /** « (le quedan 2)», written right after `otherSells`. */
      otherLeft: (left: number) => ` (le quedan ${left})`,
      swap: (seller: string) => `Cambiar a la oferta de ${seller}`,
      allOffers: "Ver todas las ofertas",
    },
    /** What the summary says while a line cannot be bought (repeated by the phone app). */
    unavailableFooter: {
      withOther:
        "Cambie o quite los productos que ya no están disponibles para continuar. El total cambia cuando lo haga.",
      withoutOther:
        "Quite los productos no disponibles para continuar. El total cambia cuando lo haga.",
    },
    summary: {
      title: "Resumen",
      items: "Productos",
      shipping: "Envío",
      shippingEstimated: "Envío (estimado)",
      free: "Gratis",
      unknown: "—",
      total: "Total",
      tax: (amount: string) => `Incluye ${amount} de IVA.`,
      chooseZone: "Elija su zona",
      chooseZoneAfter: "para ver el envío y la fecha exactos.",
      zoneOff: "Por ahora no entregamos en la zona elegida.",
      continue: "Continuar con la compra",
      /** Every line cannot be bought: no total, no date. Word for word core's NOTHING_TO_BUY_NOTE (the phone app's). */
      nothingToBuy:
        "Ahora no hay nada en su carrito que se pueda comprar. Cambie cada producto por la oferta de otra tienda, si la hay, o quítelo; entonces le mostramos el total y la fecha de entrega.",
    },
  },
  /** One arrival date or a range, as the product page says it (core formatDay, long form). */
  arrives: (day: string) => `Llega el ${day}`,
  arrivesBetween: (first: string, last: string) => `Llega entre el ${first} y el ${last}`,
  /** /pagar (T4, pago.html). */
  checkout: {
    /** §5.4: the title of the error summary when one field needs fixing. */
    fixOne: "Revise 1 dato para continuar",
    metaTitle: "Finalizar compra",
    title: "Finalizar compra",
    failed: {
      title: "No pudimos abrir el pago",
      body: "No es culpa suya y su carrito sigue guardado. Intente de nuevo en un momento.",
      action: "Intentar de nuevo",
    },
    firstAddress: {
      title: "Primero, ¿dónde se lo entregamos?",
      body: "La guardamos para sus próximas compras.",
    },
    reviewCart: {
      title: "Revise su carrito antes de continuar",
      body: "Algún producto cambió o ya no está disponible.",
      action: "Volver al carrito",
    },
    noZone: {
      title: "Por ahora no entregamos en sus direcciones guardadas",
      body: "Para comprar ahora, agregue una dirección en una zona donde sí entregamos. Sus direcciones quedan guardadas: cuando volvamos a entregar ahí, podrá elegirlas de nuevo.",
    },
    sandbox: {
      title: "Sitio en modo de prueba",
      body: "Los pagos son simulados: no se cobra dinero real ni se entrega ningún producto.",
    },
    testPayments: {
      title: "Pagos de prueba",
      body: "El cobro pasa por el entorno de pruebas del procesador de pagos: no se cobra dinero real.",
    },
    address: {
      legend: "¿Dónde lo entregamos?",
      /** «Casa · María Pérez». */
      labelled: (label: string, name: string) => `${label} · ${name}`,
      /** «De la iglesia 200 m norte. San Pedro, Montes de Oca.» */
      place: (senas: string, district: string, canton: string) =>
        `${senas}. ${district}, ${canton}.`,
      notServed: "Por ahora no entregamos aquí. Elija otra dirección.",
      other: "Agregar o cambiar direcciones",
    },
    payment: {
      legend: "¿Cómo quiere pagar?",
      sinpe: {
        title: "SINPE Móvil",
        text: "Le damos el número y un código de referencia. Preparamos el pedido al recibir la transferencia.",
        gateway:
          "En el paso siguiente nos indica la identificación y el celular de quien paga, y le damos el número. El pedido se confirma solo al llegar la transferencia.",
      },
      card: {
        title: "Tarjeta de crédito o débito",
        text: "Los datos de la tarjeta se ingresan en la página segura del procesador de pagos; nosotros nunca los vemos.",
        gateway:
          "En el paso siguiente pasa a la página segura de ONVO, nuestro procesador de pagos; nosotros nunca vemos los datos de la tarjeta.",
      },
      cash: {
        title: "Efectivo contra entrega",
        text: "Paga el monto exacto al repartidor cuando recibe.",
      },
      notForThisAmount: "No disponible para pedidos de este monto.",
      sinpeLimit: (limit: string) =>
        `Muchos bancos permiten enviar hasta ${limit} al día por SINPE Móvil. Si su límite es menor, pague con tarjeta.`,
    },
    invoice: {
      legend: "¿Necesita factura electrónica?",
      body: "Por la entrega a domicilio le enviamos un tiquete electrónico. Si necesita una factura a su nombre o al de su empresa (por ejemplo, para deducir el gasto), márquelo aquí. Los productos los factura cada vendedor.",
      want: "Quiero factura electrónica a mi nombre",
      kind: "Tipo de identificación",
      kinds: {
        fisica: "Cédula física",
        juridica: "Cédula jurídica",
        dimex: "DIMEX",
        nite: "NITE",
      },
      number: "Número de identificación",
      numberHint: "Sin guiones o con ellos, como prefiera.",
      name: "Nombre o razón social",
      nameHint: "Tal como está inscrito en Hacienda.",
      email: "Correo para la factura",
      emailHint: "Si lo deja vacío, la factura queda disponible en su pedido.",
      freeLegend: "Facturas electrónicas",
      freeBody:
        "Este pedido tiene entrega gratis, así que Yuntera no le cobra nada que deba facturarle. Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
    },
    /** «Confirmar pedido por ₡29 400». */
    confirm: (total: string) => `Confirmar pedido por ${total}`,
    confirming: "Confirmando su pedido…",
    terms:
      "Al confirmar acepta los términos y condiciones. Puede devolver su compra hasta 8\u00a0días hábiles después de recibirla, sin dar explicaciones, y le reembolsamos por el mismo medio de pago.",
    summary: {
      title: "Resumen del pedido",
      /** «2 × Café molido de altura». */
      line: (quantity: number, title: string) => `${quantity} × ${title}`,
      unnamed: "Producto no disponible",
      items: "Productos",
      /** «Productos (3)»: the units in the order. */
      itemsCount: (units: number) => `Productos (${units})`,
      shipping: "Envío",
      free: "Gratis",
      total: "Total a pagar",
      tax: (amount: string) => `Precio final en colones. Incluye ${amount} de IVA.`,
      /** «Llega el viernes 27 de noviembre a San Pedro.» */
      arrivesIn: (day: string, district: string) => `Llega el ${day} a ${district}.`,
      editCart: "Editar carrito",
    },
  },
  /** The answers of the purchase Server Actions. */
  actions: {
    chooseAddress: "Elija la dirección de entrega.",
    choosePayment: "Elija cómo desea pagar.",
    pageExpired: "La página de pago venció. Recárguela e intente de nuevo.",
    cartEmpty: "Su carrito está vacío.",
    /** Why the order was refused: which line, and what to do. */
    problem: {
      someProduct: "un producto de su carrito",
      quoted: (title: string) => `«${title}»`,
      ofShop: (seller: string) => ` de ${seller}`,
      noneLeft: (name: string, shop: string) => `ya no quedan unidades de ${name}${shop}`,
      offSale: (name: string, shop: string) => `${name}${shop} ya no está a la venta`,
      fewLeft: (name: string, shop: string, left: string, count: number) =>
        `de ${name}${shop} ${count === 1 ? "queda" : "quedan"} ${left}`,
      gone: (list: string) =>
        `No pudimos confirmar el pedido: ${list}. Vuelva al carrito: si otra tienda lo vende, puede cambiarlo por esa oferta; si no, quítelo.`,
      quantity: (list: string) =>
        `No pudimos confirmar el pedido: ${list}. Vuelva al carrito y ajuste la cantidad.`,
    },
    invoice: {
      kind: "Elija el tipo de identificación para la factura.",
      number: "Escriba el número de identificación para la factura.",
      nameLong: "El nombre para la factura puede tener hasta 100 caracteres.",
      nameShort: "Escriba el nombre o la razón social para la factura.",
      email: "Revise el correo para la factura; debe ser como nombre@dominio.com.",
      mismatch:
        "Ese número no corresponde al tipo de identificación elegido. La cédula física tiene 9 dígitos (por ejemplo 1-0987-0654); la jurídica, 10 (por ejemplo 3-101-123456).",
    },
  },
} as const;
