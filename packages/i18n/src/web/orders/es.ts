/**
 * The words of the shop's orders pages (/pedidos, /pedidos/[numero], /comprobantes/[id], /reclamo and /cuenta/casos), in Spanish (usted).
 * Owned by the orders page group: add keys here as the pages move their words
 * out of the code. Keep it free of run-time imports. Status words stay in
 * packages/core; money, dates, times and units come from core's formats.
 *
 * Amounts (`amount`, `fee`), days (`day`) and times reach these functions
 * already written by core's formatPrice and formatDay, so they keep U+202F
 * and U+00A0 (§3 rule 8).
 *
 * `fromCore`: sentences packages/core writes in Spanish for both shopper apps
 * (cancellationWords, awaitingNewAttemptLine, deliveryFeeKeptLine,
 * returnRequestedText, COMPLAINT_PROMISE). The Spanish is core's own sentence,
 * passed in as `es`, so the two apps never drift; the English twin writes the
 * same facts from the other arguments.
 */

/** «1 producto», «2 productos»: a count and its noun joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const es = {
  /** The browser tab's titles. */
  meta: {
    list: "Sus pedidos",
    order: "Su pedido",
    document: "Comprobante electrónico",
    complaint: "Presentar un reclamo",
    cases: "Sus consultas",
  },
  /** The trail above a page (§5.21). */
  crumbs: {
    account: "Su cuenta",
    orders: "Pedidos",
    order: (number: string) => `Pedido ${number}`,
    document: "Comprobante",
    cases: "Sus consultas",
    complaint: "Reclamo",
  },
  /** /pedidos (T5, pedidos.html). */
  list: {
    title: "Sus pedidos",
    /** The link of a row, the row's title. */
    order: (number: string) => `Pedido ${number}`,
    /** «Realizado el lunes 23» / «Realizado hoy»: `relative` when the day is «hoy», «ayer». */
    placed: (day: string, relative: boolean) =>
      relative ? `Realizado ${day}` : `Realizado el ${day}`,
    /** «2 productos». */
    items: (n: number) => counted(n, "producto", "productos"),
    /** The first product's name and how many more. */
    firstAndMore: (title: string, more: number) => (more > 0 ? `${title} y ${more} más` : title),
    /** The arrival date in achiote (a sentence: long form). */
    arrives: (day: string) => `Llega el ${day}`,
    received: (day: string) => `Lo recibió el ${day}`,
    /** An unpaid order promises no date: what to do instead. */
    payFirst: "Abra el pedido para pagarlo",
    cancelledOn: (day: string) => `Pedido el ${day}`,
    /** The pager's name and the noun it counts. */
    pagerLabel: "Páginas de pedidos",
    noun: "pedidos",
    /** The list keeps the latest 50: said instead of «Ya ve sus 50 pedidos». */
    latest: (n: number) => `Mostramos sus ${n} pedidos más recientes.`,
    empty: {
      title: "Todavía no tiene pedidos.",
      body: "Cuando compre, aquí podrá seguir cada entrega, desde que la preparamos hasta que llega a su puerta.",
      action: "Ver productos",
    },
    error: {
      title: "No pudimos cargar sus pedidos",
      body: "No es culpa suya. Vuelva a intentarlo en un momento; sus pedidos siguen guardados.",
      action: "Intentar de nuevo",
    },
  },
  /** The words of an order that is not «En camino» (lifecycle.ts orderComingBack, orderAwaitingNewAttempt). */
  condition: {
    /** The stamp while every parcel left comes back. */
    cancelling: "Se está cancelando",
    parcelBack: "Un paquete regresa a la bodega",
    rescheduled: "Entrega reprogramada",
    /** The list's line for an order coming back (cancels: it ends cancelled; paid: null when unknown). */
    listLine: (cancels: boolean, paid: boolean | null) =>
      cancels
        ? paid
          ? "Se cancela cuando la bodega reciba el paquete; entonces le devolvemos el dinero."
          : paid === false
            ? "Se cancela cuando la bodega reciba el paquete. No se le cobró nada."
            : "Se cancela cuando la bodega reciba el paquete."
        : paid
          ? "Le devolvemos lo de ese paquete cuando la bodega lo reciba."
          : "Ese paquete vuelve a nuestra bodega sin entregarse.",
    /** The order page's notice. */
    backTitle: (cancels: boolean) =>
      cancels ? "Estamos cancelando su pedido" : "Un paquete regresa a nuestra bodega",
    backWhy: (stopped: boolean, cancels: boolean) =>
      stopped
        ? "Detuvimos su pedido en nuestra bodega: ya no saldrá hacia usted."
        : cancels
          ? "Su pedido regresa a nuestra bodega sin entregarse."
          : "Un paquete de su pedido regresa a nuestra bodega sin entregarse.",
    nothingCharged: "No se le cobró nada, así que no hay nada que devolver.",
    /** `amount` comes back; `withFee` when the delivery fee comes back too. */
    backMoney: (amount: string, withFee: boolean) =>
      `Cuando la bodega confirme que lo recibió, le devolvemos ${amount}${
        withFee ? ", el envío incluido," : ""
      } por el mismo medio con que pagó.`,
    backParcelMoney: "Cuando la bodega lo reciba, le devolvemos lo que pagó por ese paquete.",
  },
  /** /pedidos/[numero] (T5, pedido.html). */
  order: {
    title: (number: string) => `Pedido ${number}`,
    placed: (moment: string) => `Realizado el ${moment}`,
    /** The notices of the moment the shopper comes back (?nuevo=1, ?pago=…). */
    paidTitle: "¡Pago recibido!",
    paidBody: "Ya estamos preparando su pedido. Le avisamos por correo en cada paso.",
    notChargedTitle: "No se hizo ningún cobro",
    notChargedBody: "Volvió sin pagar. Puede pagar cuando quiera mientras guardamos sus productos.",
    newTitle: "¡Recibimos su pedido!",
    newPay: "Complete el pago para que empecemos a prepararlo.",
    newPreparing: "Ya lo estamos preparando. Aquí puede seguirlo en todo momento.",
    /** The side column's name (it holds the summary, help and cancelling). */
    side: "Resumen y ayuda",
  },
  /** The delivery code block (§4.2, T5): shopper's own order page only. */
  code: {
    title: "Su código de entrega",
    sentence:
      "Dígaselo al repartidor solo cuando tenga el paquete en sus manos. Es la prueba de que usted lo recibió; nadie de Yuntera se lo va a pedir por teléfono ni por mensaje.",
  },
  /** «Dónde va su pedido»: the route line (§4.5) and the arrival. */
  tracking: {
    title: "Dónde va su pedido",
    lineLabel: "Pasos de su pedido",
    wheel: "Aquí va su pedido",
    /** The hidden words before each station: «Paso 2 de 4: ». */
    step: (n: number, of: number) => `Paso ${n} de ${of}: `,
    done: "Hecho",
    now: "Ahora",
    todo: "Falta",
    /** The four stations; the first, second and last are the shopper's order words (core). */
    onItsWay: "En camino",
    /** The time under a station still to come. */
    arrivesOn: (day: string) => day,
    arrives: (day: string) => `Llega el ${day}`,
    arrivesBetween: (from: string, to: string) => `Llega entre el ${from} y el ${to}`,
    delivered: (moment: string) => `Entregado el ${moment}`,
    /** «María F. · De la iglesia… San Pedro, Montes de Oca.» */
    address: (name: string, senas: string, place: string) => `${name} · ${senas}. ${place}.`,
    place: (district: string, canton: string) => [district, canton].filter(Boolean).join(", "),
  },
  /** «Paquetes». */
  packages: {
    title: "Paquetes",
    one: "Paquete",
    nth: (n: number, of: number) => `Paquete ${n} de ${of}`,
    /** What the parcel's contents are. */
    contents: (titles: string) => titles,
    driver: (name: string) =>
      `${name} va en camino con su paquete. Tenga a mano su código de entrega.`,
    stopped: (paid: boolean) =>
      `Este paquete no saldrá de nuestra bodega.${
        paid ? " Le devolvemos lo que pagó por él cuando la bodega confirme que lo recibió." : ""
      }`,
    returning: (paid: boolean) =>
      `Este paquete regresa a nuestra bodega sin entregarse.${
        paid ? " Le devolvemos lo que pagó por él cuando la bodega lo reciba." : ""
      }`,
    rescheduled:
      "Reprogramamos la entrega de este paquete. Le avisaremos cuando vuelva a salir hacia usted; si necesita cambiar algo, escríbanos.",
    failed:
      "No pudimos entregarlo. Lo intentaremos de nuevo el próximo día hábil; si necesita cambiar algo, escríbanos.",
  },
  /** «Productos» and what the shopper does on a line. */
  products: {
    title: "Productos",
    /** «2 × ₡4 950 · Vendido por Cafetal Los Santos». */
    line: (variant: string, quantity: number, unitPrice: string, seller: string | null) =>
      `${variant ? `${variant} · ` : ""}${quantity} × ${unitPrice}${seller ? ` · Vendido por ${seller}` : ""}`,
    hiddenReviewTitle: "Retiramos su reseña",
    /** `day` null when the database does not say when. */
    hiddenReview: (day: string | null, reason: string, email: string) =>
      `${day ? `El ${day} la quitamos` : "La quitamos"} de la página del producto y ya no cuenta en su calificación. ${reason} Si cree que es un error, escríbanos a ${email} y la revisamos de nuevo.`,
    hiddenReason: {
      offensive: "El motivo: tenía insultos o lenguaje ofensivo.",
      personal_data: "El motivo: incluía datos personales, suyos o de otra persona.",
      off_topic: "El motivo: no hablaba del producto ni de su compra.",
      spam: "El motivo: tenía publicidad o enlaces.",
      not_genuine: "El motivo: no describía una experiencia real con el producto.",
      illegal: "El motivo: incluía contenido que la ley no permite publicar.",
      rules: "El motivo: no cumplía las reglas para publicar reseñas.",
    },
  },
  /** The review form of a delivered line. */
  review: {
    open: "Escribir una reseña",
    edit: (rating: number) => `Su reseña: ${rating} de 5 (editar)`,
    rating: "Su calificación",
    choose: "Elija…",
    stars: {
      "5": "5 estrellas: excelente",
      "4": "4 estrellas: bueno",
      "3": "3 estrellas: regular",
      "2": "2 estrellas: malo",
      "1": "1 estrella: muy malo",
    },
    body: "Cuéntele a otros compradores",
    bodyHint: "Su reseña se publica con su nombre y la inicial de su apellido.",
    submit: "Publicar reseña",
    sending: "Publicando…",
    done: "Gracias por su reseña. Ya está publicada.",
    errors: {
      rating: "Elija de 1 a 5 estrellas.",
      body: "La reseña puede tener hasta 4000 caracteres.",
    },
  },
  /** Returns on a line: the form and what each request waits for. */
  returns: {
    open: "Devolver o reclamar garantía",
    kind: "Motivo",
    choose: "Elija…",
    kinds: {
      withdrawal: "Ya no lo quiero (sin dar motivo)",
      damaged: "Llegó dañado",
      wrong_item: "No es lo que pedí",
      warranty: "Falló (garantía)",
    },
    quantity: "Cantidad",
    reason: "Detalle",
    reasonHint:
      "No hace falta si simplemente ya no lo quiere. Para daños o garantía, cuéntenos qué pasó.",
    submit: "Solicitar devolución",
    sending: "Enviando…",
    /** A withdrawal is approved at once. */
    withdrawalDone:
      "Devolución aprobada. Le contactaremos para recoger el producto, sin costo para usted; cuando llegue a nuestra bodega le reembolsamos por el mismo medio de pago.",
    errors: {
      kind: "Elija el motivo.",
      quantity: "Elija cuántas unidades devuelve.",
      reason: "El detalle puede tener hasta 2000 caracteres.",
    },
    /** The name of a request. */
    title: (kind: "withdrawal" | "warranty" | "damaged" | "wrong_item", units: string) =>
      `${
        {
          withdrawal: "Devolución",
          warranty: "Garantía",
          damaged: "Devolución por producto dañado",
          wrong_item: "Devolución por producto equivocado",
        }[kind]
      } de ${units}`,
    units: (n: number) => counted(n, "unidad", "unidades"),
    approved:
      "Aprobada. Le contactaremos para recoger el producto, sin costo para usted. Téngalo listo y completo; cuando llegue a nuestra bodega le reembolsamos por el mismo medio de pago.",
    received:
      "Ya recibimos el producto. Estamos registrando su reembolso por el mismo medio de pago.",
    refunded: (amount: string | null) =>
      amount
        ? `Reembolsada: le devolvimos ${amount} por el mismo medio de pago.`
        : "Reembolsada por el mismo medio de pago.",
    withdrawn: "Retirada: usted retiró esta solicitud.",
    closed: (note: string | null) => (note ? `Cerrada: ${note}` : "Cerrada."),
    withdrawOpen: "¿La abrió por error? Retirar la solicitud",
    withdrawSentence:
      "La cerramos sin cambios en su pedido. Mientras no la revisemos, puede retirarla y, si después lo necesita, pedir la devolución de nuevo.",
    withdraw: "Retirar la solicitud",
    withdrawing: "Retirando…",
    withdrawDone: "Retiramos su solicitud. Si lo necesita, puede pedir la devolución de nuevo.",
  },
  /** «Dinero»: refunds and money under review (§8.1 money section). */
  money: {
    title: "Dinero",
    refundDone: "Completado", // not a status word
    refundOnItsWay: "En camino", // not a status word
    refundProblem: "En revisión", // not a status word
    completed: (moment: string, channel: "transfer" | "gateway" | "other") =>
      `Completado el ${moment}: ${
        channel === "transfer"
          ? "se lo transferimos a la cuenta que nos indicó."
          : channel === "gateway"
            ? "volvió al mismo medio con el que pagó; su banco puede tardar unos días en mostrarlo."
            : "en modo de prueba, sin dinero real."
      }`,
    failed:
      "Su banco no aceptó el reembolso por el medio original. Nuestro equipo de finanzas lo está resolviendo y le escribirá; no tiene que hacer nada.",
    requested: (moment: string, transfer: boolean) =>
      transfer
        ? `Solicitado el ${moment}: le haremos una transferencia y le escribiremos para pedirle la cuenta.`
        : `Solicitado el ${moment}: va de vuelta al mismo medio con el que pagó; le avisamos cuando se complete.`,
    /** «En total le devolvemos ₡12 900: todo lo que pagó, el envío incluido.» */
    totalLead: "En total le devolvemos",
    totalAll: ": todo lo que pagó, el envío incluido.",
    totalEnd: ".",
    /** Money that arrived and waits for finance, or goes back. */
    refundingTitle: (amount: string) => `Le estamos devolviendo ${amount}`,
    refundingBody:
      "Va de vuelta al mismo medio con el que pagó, o por transferencia si no se puede. Le avisamos cuando se complete; no tiene que hacer nada.",
    refundedTitle: (amount: string) => `Le devolvimos ${amount}`,
    refundedBody: "El reembolso se completó. Su banco puede tardar unos días en mostrarlo.",
    reviewTitle: "Recibimos un pago que estamos revisando",
    reviewWhy: (kind: string, amount: string) =>
      kind === "late"
        ? `Recibimos su pago de ${amount} cuando el pedido ya se había cancelado, así que no lo aplicamos.`
        : kind === "paid_twice"
          ? `Recibimos un segundo pago de ${amount} por este pedido, que ya estaba pagado.`
          : kind === "wrong_environment"
            ? `Recibimos su pago de ${amount}, pero llegó justo cuando cambiamos nuestro sistema de pagos, así que no se aplicó solo.`
            : `Recibimos un pago de ${amount} que no coincide con este pedido (por ejemplo, otro monto), así que no lo aplicamos.`,
    reviewNext:
      "Nuestro equipo de finanzas lo revisa y le escribirá: lo aplicará al pedido o se lo devolverá. No vuelva a pagar.",
  },
  /** The payment of an unpaid order (the page's one notice while unpaid, §8.1). */
  payment: {
    due: (amount: string) => `Falta el pago de ${amount}`,
    until: (moment: string) =>
      `Guardamos sus productos hasta el ${moment}; si no recibimos el pago, el pedido se cancela solo y no se le cobra nada.`,
    cardIntro:
      "Pague con su tarjeta de crédito o débito en la página segura de ONVO, nuestro procesador de pagos. Su banco puede pedirle una confirmación adicional. Nosotros nunca vemos los datos de su tarjeta.",
    payByCard: (amount: string) => `Pagar ${amount} con tarjeta`,
    sinpeIntro:
      "Le pedimos la identificación y el celular de quien paga: ONVO, nuestro procesador de pagos, acepta solo una transferencia que salga de esa cuenta y por el monto exacto. Así su pago se confirma solo, sin que nadie tenga que revisarlo.",
    sinpeShow: "Ver los datos para transferir",
    preparingTitle: "Estamos preparando su pago",
    preparingBody: "Tarda unos segundos. Todavía no se le ha cobrado nada.",
    payReady:
      "Su página de pago está lista. Allí escribe los datos de la tarjeta; su banco puede pedirle una confirmación adicional.",
    goPay: (amount: string) => `Ir a pagar ${amount}`,
    confirmingTitle: "Estamos confirmando su pago",
    confirmingBody:
      "Volvió de la página de pago y estamos esperando la confirmación del procesador. Suele tardar unos segundos.",
    doNotPayAgain: "No vuelva a pagar.",
    closedEarly: "¿Cerró la página antes de terminar?",
    backToGateway: "Volver a la página de pago",
    transferTitle: "Haga la transferencia por SINPE Móvil",
    transferSteps: {
      open: "Abra la aplicación de su banco, desde la cuenta del celular que nos indicó.",
      sendLead: "Envíe exactamente",
      sendMiddle: "por SINPE Móvil al número",
      sendEnd: ".",
      payee:
        "Su banco mostrará como destinatario a ONVO, nuestro procesador de pagos, no a Yuntera. Es correcto.",
      detail: (text: string) => `En el detalle puede escribir «${text}». No es obligatorio.`,
    },
    transferAfter:
      "Cuando llegue, el pedido se confirma solo y le avisamos. Si el monto no es exacto o sale de otra cuenta, el banco rechaza la transferencia y el dinero no sale de su cuenta.",
    failedTitle: "El pago no se completó",
    errorTitle: "No pudimos preparar el pago",
    decline: {
      declined: "Su banco no aprobó el pago.",
      authentication_failed: "No se completó la verificación que pidió su banco.",
      insufficient_funds: "La tarjeta no tiene fondos suficientes.",
      expired_card: "La tarjeta está vencida.",
      other: "El pago no se aprobó.",
    },
    notCharged: "No se le cobró nada.",
    gatewayProblem: "Hubo un problema al conectar con el procesador de pagos. No se le cobró nada.",
    retry: (card: boolean) =>
      `Puede intentarlo de nuevo${card ? " con la misma u otra tarjeta" : ""}.`,
    attemptsLeft: (n: number) => (n === 1 ? "Le queda 1 intento." : `Le quedan ${n} intentos.`),
    retryCard: (amount: string) => `Intentar de nuevo: pagar ${amount}`,
    retrySinpe: "Intentar de nuevo",
    noMoreTries:
      "Ya no se puede reintentar en este pedido. Si quiere sus productos, haga el pedido de nuevo con otro medio de pago.",
    autoRefresh: "Esta página se actualiza sola.",
    autoRefreshStopped: "Recargue la página para ver si ya llegó la confirmación.",
    /** The sandbox and hand-confirmed orders. */
    cannotPayOnlineTitle: "Este pedido ya no se puede pagar en línea",
    cannotPayOnlineBody:
      "No se le ha cobrado nada. Haga el pedido de nuevo para pagarlo con tarjeta; este se cancela solo cuando se acabe el tiempo de reserva.",
    sinpeOpen: "Abra la aplicación de su banco y elija SINPE Móvil.",
    sinpeSend: (amount: string) => `Envíe exactamente ${amount} al número que le indicamos.`,
    sinpeCode: (code: string) => `En el detalle escriba el código ${code}.`,
    cardElsewhere: "Complete el pago con su tarjeta en la página segura del procesador de pagos.",
    hold: "Guardamos sus productos por 30 minutos. Si no recibimos el pago, el pedido se cancela solo y no se le cobra nada.",
    sandboxLead: "Modo de prueba:",
    sandbox:
      "este sitio todavía no está conectado a un procesador de pagos. Use este botón para simular que el pago llegó.",
    simulate: "Simular pago (modo de prueba)",
    simulating: "Registrando…",
    simulated: "Pago de prueba registrado. Ya estamos preparando su pedido.",
    /** The SINPE Móvil form: who pays. */
    payerKind: "Identificación de quien paga",
    payerKinds: {
      national: "Cédula de identidad",
      resident: "DIMEX (residente)",
      legal_entity: "Cédula jurídica (empresa)",
    },
    payerNumber: "Número de identificación",
    payerNumberHint: "Tal como lo tiene su banco. Ejemplo: 1-1393-1919.",
    payerPhone: "Celular con SINPE Móvil desde el que paga",
    payerPhoneHint: "8 dígitos. Solo se acepta la transferencia que salga de esa cuenta.",
    opening: "Abriendo la página de pago…",
    preparingTransfer: "Preparando la transferencia…",
    errors: {
      order: "No pudimos leer el pedido. Recargue la página.",
      kind: "Elija el tipo de identificación de quien paga.",
      number: "Escriba el número de identificación tal como lo tiene su banco.",
      phone: "Escriba el celular con SINPE Móvil, de 8 dígitos.",
      gateway:
        "No pudimos conectar con el procesador de pagos. No se le cobró nada; inténtelo de nuevo en un momento.",
    },
    preparingPage: "Estamos preparando la página de pago. Esta página se actualiza sola.",
    transferReady: "Listo: ya puede hacer la transferencia con los datos de arriba.",
  },
  /** «Comprobantes electrónicos» of the order. */
  invoices: {
    title: "Comprobantes electrónicos",
    kind: {
      delivery: "Entrega a domicilio",
      fees: "Cargos de Yuntera",
      credit: "Devolución",
    },
    to: (name: string) => `a nombre de ${name}`,
    open: "Ver comprobante",
    xml: "Descargar XML",
    ours: "Yuntera le emite el comprobante por la entrega.",
    sellers:
      "Los productos los factura cada vendedor con su propio sistema de facturación electrónica.",
    noFee: "Este pedido no tuvo costo de entrega, así que Yuntera no le emite ningún comprobante.",
    sellerDelivers: "El comprobante por la entrega a domicilio lo emite el vendedor, no Yuntera.",
    sandboxPaid:
      "Este pedido se pagó en modo de prueba, sin dinero real, así que no se emite ningún comprobante electrónico.",
    sandbox:
      "Este pedido es de prueba: se paga sin dinero real, así que no se emite ningún comprobante electrónico.",
    /** The document Yuntera issues: a factura when asked for, a tiquete otherwise. */
    factura: "la factura electrónica a su nombre",
    tiquete: "el tiquete electrónico",
    notReady: (document: string, paid: boolean) =>
      paid
        ? `Yuntera todavía no emite comprobantes electrónicos. Le emitiremos ${document} por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.`
        : `Yuntera todavía no emite comprobantes electrónicos. Cuando pague al recibir el pedido, le emitiremos ${document} por la entrega a domicilio en cuanto quede habilitado, y aparecerá aquí.`,
    soon: (document: string) =>
      `${document.charAt(0).toUpperCase()}${document.slice(1)} por la entrega a domicilio estará aquí en unos minutos.`,
    onPayment: (document: string) =>
      `Le emitiremos ${document} por la entrega a domicilio cuando pague al recibir el pedido. Aparecerá aquí.`,
  },
  /** «Historial» (§5.15: sentences and their moment). */
  history: {
    title: "Historial",
    note: "Nota",
    payment: "Pago",
    update: "Actualización",
    /** «Paquete: preparando». */
    parcel: (word: string) => `Paquete: ${word}`,
    /** A note the database writes on the timeline (Spanish), in the page's language. */
    databaseNote: (note: string) => note,
  },
  /** The side column (§5.15, T5). */
  summary: {
    title: "Resumen",
    products: "Productos",
    shipping: "Envío",
    free: "Gratis",
    discount: "Descuento",
    total: "Total",
    tax: (amount: string) => `Incluye ${amount} de IVA.`,
    payment: "Pago:",
    methods: {
      card: "Tarjeta",
      sinpe_movil: "SINPE Móvil",
      cash_on_delivery: "Efectivo contra entrega",
      bank_transfer: "Transferencia",
    },
    received: "recibido",
    refunded: "reembolsado",
    partlyRefunded: "reembolsado en parte",
    refundOnItsWay: "reembolso en camino",
  },
  help: {
    title: "¿Necesita ayuda?",
    body: (email: string) => `Escríbanos a ${email} con el número de su pedido.`,
    complaint: "Presentar un reclamo",
  },
  /** «¿Cambió de opinión?» (§5.15) and the confirmation dialog (§5.19). */
  cancel: {
    title: "¿Cambió de opinión?",
    canCancel: "Puede cancelar mientras no hayamos empezado a prepararlo.",
    /**
     * A return gives back the products (private.refund_units), never the
     * delivery fee: `amount` is what the products cost, or null when a
     * discount makes the figure uncertain; `feeStays` when the order paid one.
     */
    tooLate: (amount: string | null, feeStays: boolean) =>
      `Ya empezamos a prepararlo, así que no se puede cancelar. Si no lo quiere, puede devolverlo cuando lo reciba: tiene 8\u00a0días hábiles y le devolvemos ${
        amount ? `${amount} por los productos` : "lo que pagó por los productos"
      }${feeStays ? "; el costo del envío no se devuelve" : ""}.`,
    howToReturn: "Cómo devolver un producto",
    open: (number: string) => `Cancelar el pedido ${number}`,
    question: (number: string) => `¿Cancelar el pedido ${number}?`,
    consequencePaid: (amount: string) =>
      `Dejamos de prepararlo y le devolvemos ${amount} por el mismo medio con que pagó.`,
    consequenceUnpaid: "Dejamos de prepararlo y liberamos sus productos. No se le cobró nada.",
    keep: "No, mantener el pedido",
    confirm: (number: string) => `Sí, cancelar el pedido ${number}`,
    cancelling: "Cancelando…",
    doneRefund: "Pedido cancelado. El reembolso va por el mismo medio con el que usted pagó.",
    doneNothing: "Pedido cancelado. No se le cobró nada.",
  },
  /** After delivery: the shopper's rights. */
  rights: {
    title: "Sus derechos sobre esta compra",
    withdrawal: (day: string) => `Devolución sin dar motivo hasta el ${day}.`,
    warranty: (day: string) => `Garantía legal hasta el ${day}.`,
    how: "Para devolver un producto, ábralo en «Productos» y elija «Devolver o reclamar garantía».",
  },
  /** «Sus consultas» (/cuenta/casos) and the order's cases. */
  cases: {
    title: "Sus consultas",
    intro:
      "Sus reclamos, devoluciones y lo que nos consultó por WhatsApp, teléfono o correo, con nuestras respuestas.",
    onOrder: "Sus consultas sobre este pedido",
    since: (day: string) => `Desde el ${day}`,
    order: "pedido",
    /** The link to the order, a 44 px target. */
    orderLink: (number: string) => `Pedido ${number}`,
    answerBy: (author: string | null, moment: string) =>
      `Respuesta de ${author ?? "Yuntera"} · ${moment}`,
    emptyTitle: "No tiene consultas",
    emptyBody:
      "Si algo no salió bien con una compra, cuéntenos en un reclamo y le respondemos por escrito.",
    emptyAction: "Presentar un reclamo",
    listLabel: "Sus consultas",
  },
  /** /reclamo. */
  complaint: {
    title: "Presentar un reclamo",
    category: "¿De qué trata su reclamo?",
    chooseCategory: "Elija una opción",
    orderNumber: "Número de pedido",
    orderNumberHint:
      "Si el reclamo es sobre un pedido, por ejemplo YT-100123. Lo ve en «Sus pedidos».",
    description: "Qué pasó",
    descriptionHint:
      "Cuéntenos qué pasó y qué espera de nosotros. De 10 a 4000 caracteres. No escriba su código de entrega ni datos de tarjetas.",
    submit: "Enviar el reclamo",
    sending: "Enviando…",
    myCases: "Ver sus consultas",
    elsewhere: (email: string) =>
      `También puede escribirnos a ${email}. Si no queda conforme con nuestra respuesta, puede acudir a la Comisión Nacional del Consumidor del Ministerio de Economía, Industria y Comercio.`,
  },
  /** /comprobantes/[id]: the document keeps its Spanish (§19.3); only the way back is the page's. */
  document: {
    backToOrder: (number: string) => `Volver al pedido ${number}`,
  },
  /**
   * The not-found answer of an order page and of a document page (T14). The
   * same words whether it does not exist or belongs to someone else: nothing
   * may tell that another shopper's order exists.
   */
  notFound: {
    orderTitle: "No encontramos ese pedido en su cuenta",
    orderBody: "Revise el número del pedido. Todos sus pedidos están en «Sus pedidos».",
    documentTitle: "No encontramos ese comprobante en su cuenta",
    documentBody:
      "Los comprobantes de cada pedido están en la página del pedido, en «Sus pedidos».",
    toOrders: "Ver sus pedidos",
  },
  /**
   * Sentences packages/core writes in Spanish for both shopper apps. `es` is
   * core's own sentence; the English writes the same facts.
   */
  fromCore: {
    /** cancellationWords(): `kind` from cancelReasonKind; `feeKept` the fee line or "". */
    cancelTitle: (es: string, _kind: string) => es,
    cancelBody: (es: string, _kind: string, _paid: boolean, _feeKept: string) => es,
    cancelHistory: (es: string, _kind: string) => es,
    /** awaitingNewAttemptLine(). */
    awaiting: (es: string, _failedAttempt: boolean) => es,
    /** deliveryFeeKeptLine(): the fee as money. */
    feeKept: (es: string, _fee: string) => es,
    /** returnRequestedText(): the time to answer. */
    returnRequested: (es: string, _amount: number, _unit: string) => es,
    /** COMPLAINT_PROMISE: the times of the acknowledgement and of the answer. */
    complaintPromise: (
      es: string,
      _first: number,
      _firstUnit: string,
      _answer: number,
      _answerUnit: string,
    ) => es,
  },
} as const;
