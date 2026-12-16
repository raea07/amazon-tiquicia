/**
 * The words of the shop's account pages (/ingresar, /verificar, /recuperar,
 * /auth/confirm, /cuenta and its sub-pages, /cuenta-eliminada and /ayuda), in
 * Spanish (usted). Owned by the account page group. Keep it free of run-time
 * imports. Status words stay in packages/core; money, dates, times and units
 * come from core's formats: a function here receives them already written
 * and only puts the words around them.
 *
 * Some sentences are repeated word for word elsewhere and must change
 * together: the notification sentences of `notifications` are the shopper
 * phone app's too (packages/expo-kit account/notification-rules.ts and its
 * test), and the sign-in, sign-up and deletion sentences are next-kit's
 * (packages/next-kit server/actions.ts, server/account-actions.ts,
 * account/pages.tsx), which the seller centre and the other websites show.
 */

/** «3 pedidos»: a count with its noun, joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const es = {
  /** T13, ingresar.html: /ingresar. */
  signIn: {
    metaTitle: "Ingresar",
    title: "Ingresar",
    email: "Correo electrónico",
    password: "Contraseña",
    show: "Mostrar",
    hide: "Ocultar",
    submit: "Ingresar",
    submitting: "Ingresando…",
    forgot: "Olvidé mi contraseña",
    endedTitle: "Ingrese de nuevo",
    endedIdle:
      "Cerramos su sesión porque pasó un rato sin actividad. Ingrese de nuevo para seguir donde estaba.",
    endedExpired:
      "Su sesión llegó al tiempo máximo y la cerramos por seguridad. Ingrese de nuevo para seguir donde estaba.",
    firstTimeTitle: "¿Primera vez en Yuntera?",
    firstTimeBody:
      "Con una cuenta sigue sus pedidos, guarda su dirección y recibe su código de entrega.",
    createAccount: "Crear una cuenta",
    loading: "Cargando el formulario…",
  },
  /** T13: /ingresar?modo=crear. */
  signUp: {
    metaTitle: "Crear su cuenta",
    title: "Crear su cuenta",
    intro: "Para comprar y seguir sus pedidos.",
    fullName: "Nombre completo",
    email: "Correo electrónico",
    password: "Contraseña",
    rulesLabel: "Requisitos de la contraseña",
    ruleLength: (min: number) => `Al menos ${min}\u00a0caracteres.`,
    ruleGuess: "Que no sea su correo ni una palabra fácil de adivinar.",
    ruleMet: " Cumple.",
    ruleNotMet: " Todavía no cumple.",
    acceptBefore: "Acepto los ",
    terms: "términos y condiciones",
    acceptMiddle: " y la ",
    privacy: "política de privacidad",
    acceptAfter: ".",
    submit: "Crear cuenta",
    submitting: "Creando su cuenta…",
    haveAccountTitle: "¿Ya tiene cuenta?",
    haveAccountBody: "Ingrese con su correo y su contraseña.",
    signIn: "Ingresar",
  },
  /** What the sign-in and sign-up forms answer (the same words as next-kit's). */
  authErrors: {
    emailInvalid: "Escriba un correo válido.",
    passwordShort: (min: number) => `La contraseña debe tener al menos ${min} caracteres.`,
    passwordLong: "La contraseña es demasiado larga. Use una de menos de 70 caracteres.",
    passwordIsEmail: "La contraseña no puede ser su correo.",
    passwordsDiffer: "Las dos contraseñas no coinciden. Escríbala igual en ambos campos.",
    noMatch: "El correo o la contraseña no coinciden.",
    fullName: "Escriba su nombre completo.",
    consent: "Para crear la cuenta debe aceptar los términos y la política de privacidad.",
    signUpFailed: "No pudimos crear la cuenta. Revise los datos e inténtelo de nuevo.",
    signUpSent: (email: string) =>
      `Le enviamos un correo a ${email} con un enlace y un código de 6 dígitos para confirmar la cuenta.`,
    /** Written after the e-mail is shown again on the confirmation step. */
    sentTo: (email: string) => `Lo enviamos a ${email}.`,
    tooManySignIns: (wait: string) =>
      `Hubo demasiados intentos de ingreso. Por seguridad, espere ${wait} y vuelva a intentarlo. Si no recuerda la contraseña, puede restablecerla con «Olvidé mi contraseña».`,
    tooManySignUps: (wait: string) =>
      `Hubo demasiados intentos de crear una cuenta. Por seguridad, espere ${wait} y vuelva a intentarlo.`,
    /** «15 minutos». */
    wait: (n: number, unit: "second" | "minute") =>
      unit === "second" ? counted(n, "segundo", "segundos") : counted(n, "minuto", "minutos"),
    fallback: "No pudimos completar el paso. Inténtelo de nuevo en un momento.",
  },
  /** /verificar (T13 second step). */
  verify: {
    metaTitle: "Verificación en dos pasos",
    title: "Verificación en dos pasos",
    intro: "Su cuenta está protegida con una aplicación de autenticación.",
    lostPhone:
      "¿Perdió el teléfono o la aplicación? Pida a una persona administradora de Yuntera que reinicie su verificación; después podrá configurarla de nuevo.",
    signOut: "Salir e ingresar con otra cuenta",
    signingOut: "Saliendo…",
  },
  /** /recuperar, /recuperar/nueva and /auth/confirm (their forms are next-kit's). */
  recovery: {
    metaTitle: "Restablecer su contraseña",
    newMetaTitle: "Contraseña nueva",
    confirmMetaTitle: "Confirmar",
  },
  /** T11, cuenta.html: /cuenta. */
  account: {
    metaTitle: "Su cuenta",
    title: "Su cuenta",
    /** «María Fernández Solís · maria.f@correo.cr». */
    who: (name: string, email: string) => (name ? `${name} · ${email}` : email),
    hubLabel: "En su cuenta",
    orders: "Sus pedidos",
    ordersValue: "Siga sus pedidos, pague y pida devoluciones.",
    cases: "Sus consultas",
    casesValue: "Reclamos y preguntas que nos hizo, con nuestras respuestas.",
    addresses: "Direcciones",
    addressesNone: "Todavía no ha guardado ninguna.",
    /** «San Pedro, Montes de Oca (principal)». */
    addressesValue: (district: string, canton: string, main: boolean, more: number) =>
      `${district}, ${canton}${main ? " (principal)" : ""}${more > 0 ? ` y ${counted(more, "más", "más")}` : ""}`,
    notices: "Avisos",
    noticesValue: (email: boolean, whatsapp: boolean) =>
      `Correo ${email ? "sí" : "no"}, WhatsApp ${whatsapp ? "sí" : "no"}`,
    security: "Contraseña y seguridad",
    securityValue: "Cambie su contraseña cuando quiera.",
    help: "Ayuda",
    helpValue: "Entregas, devoluciones, medios de pago",
    detailsTitle: "Sus datos",
    profile: {
      fullName: "Nombre completo",
      phone: "Teléfono",
      phonePlaceholder: "8888-1234",
      optional: "(opcional)",
      noticesBefore: "La publicidad y los avisos por WhatsApp se eligen en ",
      noticesLink: "Avisos",
      noticesAfter: ".",
      save: "Guardar sus datos",
      saving: "Guardando…",
      saved: "Guardamos sus datos.",
      errorName: "Escriba su nombre completo.",
      errorPhone: "Escriba un teléfono costarricense de 8 dígitos.",
    },
    addressesTitle: "Direcciones de entrega",
    main: "(principal)",
    plusCode: (code: string) => `Código Plus ${code}`,
    notServedTitle: "Por ahora no entregamos aquí",
    notServedBody: "La dirección queda guardada para cuando volvamos a entregar en esta zona.",
    removeAddress: (name: string) => `Eliminar la dirección de ${name}`,
    removing: "Eliminando…",
    addAddress: "Agregar una dirección",
    securityTitle: "Contraseña y seguridad",
    securityBody: "Al cambiarla, cerramos las demás sesiones abiertas de su cuenta.",
    signOutTitle: "Salir",
    signOutBody: "Cierra su sesión en este navegador. En sus otros aparatos sigue abierta.",
    signOut: "Cerrar sesión",
    signingOut: "Saliendo…",
    deleteTitle: "Eliminar su cuenta",
    deleteBody:
      "Borramos sus datos personales. Los comprobantes se guardan 5\u00a0años porque la ley lo pide.",
    deleteLink: "Eliminar mi cuenta",
    failedTitle: "No pudimos abrir su cuenta",
    failedBody: "No es culpa suya. Intente de nuevo en un momento.",
    retry: "Intentar de nuevo",
  },
  /** /cuenta/notificaciones (T11, §8.1, §5.27). */
  notifications: {
    metaTitle: "Avisos",
    /** The page's H1. The journeys find the page by it. */
    title: "Avisos",
    intro:
      "Elija por dónde quiere que le avisemos de sus pedidos. Nunca le enviaremos su código de entrega, su dirección ni datos de pago: para eso, abra la página del pedido.",
    back: "Su cuenta",
    channelsLegend: "Avisos sobre sus pedidos",
    email: "Correo electrónico",
    emailLocked:
      "No se puede desactivar mientras tenga un pedido en curso: los avisos de ese pedido son su comprobante.",
    emailHint:
      "Los avisos de cada pedido le llegan siempre por correo: son su comprobante. Si lo desactiva, dejará de recibir los demás avisos, como las respuestas a sus reclamos.",
    whatsapp: "WhatsApp",
    whatsappHint:
      "Le avisamos por WhatsApp de Yuntera cuando recibimos su pedido, el día que va en camino y si no lo pudimos entregar.",
    sms: "Mensaje de texto (SMS)",
    smsHint:
      "Solo el día de la entrega, y solo si no le llega el aviso por WhatsApp ni en la aplicación.",
    push: "Notificaciones en la aplicación",
    pushHint: "En los teléfonos donde haya abierto sesión en la aplicación de Yuntera.",
    phone: "Número de celular para WhatsApp y SMS",
    phoneHint: "Un celular de Costa Rica, de 8 dígitos. Solo lo usamos para estos avisos.",
    phonePlaceholder: "8888-1234",
    optional: "(opcional)",
    commercialLegend: "Publicidad",
    commercialIntro:
      "Aparte de los avisos de sus pedidos, podemos enviarle ofertas y novedades de Yuntera por correo. Es opcional: no hace falta para comprar, y puede retirarlo cuando quiera, aquí o con el enlace que trae cada mensaje. Cada mensaje dirá que es publicidad.",
    commercial: "Acepto recibir ofertas y novedades de Yuntera por correo",
    /** «Lo aceptó el domingo 1 de noviembre de 2026.» */
    commercialGranted: (day: string) =>
      `Lo aceptó el ${day}. Desmarque la casilla y guarde para retirarlo.`,
    commercialNone: "Si no marca la casilla, no le enviaremos publicidad.",
    legal: "Las casillas de publicidad empiezan sin marcar. Puede cambiar esto cuando quiera.",
    save: "Guardar avisos",
    saving: "Guardando…",
    saved: "Guardamos sus preferencias. Se aplican desde el próximo aviso.",
    errorForm: "Revise los datos del formulario.",
    errorPhone:
      "Escriba un número de celular costarricense de 8 dígitos, que empiece por 5, 6, 7 u 8.",
    errorPhoneNeeded: "Para recibir avisos por WhatsApp o SMS, escriba su número de celular.",
  },
  /** /cuenta/eliminar (T14 destructive confirmation) and /ayuda/eliminar-cuenta. */
  deletion: {
    metaTitle: "Eliminar su cuenta",
    title: "¿Eliminar su cuenta?",
    intro: "Esto borra sus datos personales. No se puede deshacer.",
    /** The §11 error state when the check before deleting fails. */
    checkFailedTitle: "No pudimos revisar si su cuenta se puede eliminar",
    checkFailedBody: "No es culpa suya y su cuenta sigue igual. Intente de nuevo en un momento.",
    erasedTitle: "Qué borramos",
    erased: [
      "Su nombre, teléfono y correo, y la contraseña: ya no podrá ingresar.",
      "Sus direcciones de entrega y la ubicación marcada en el mapa.",
      "Sus consentimientos y preferencias de comunicación.",
      "En sus pedidos anteriores, el nombre, el teléfono y las señas de entrega; la ubicación queda solo aproximada (cerca de un kilómetro).",
      "Su verificación en dos pasos y todas sus sesiones abiertas.",
      "Su nombre en las reseñas que escribió: quedan publicadas como «Cliente».",
    ],
    keptTitle: "Qué conservamos y por qué",
    kept: "Los pedidos, sus pagos, los comprobantes electrónicos y los registros contables se conservan durante el plazo que exige la ley tributaria (cinco años para los comprobantes electrónicos), porque Yuntera y los vendedores deben poder demostrar cada venta ante Hacienda. Quedan sin su nombre ni sus datos de contacto: ya no se pueden relacionar con usted. Guardamos además que hubo una eliminación, con la fecha, sin datos de quién fue.",
    afterTitle: "Después",
    after:
      "La eliminación es inmediata y no se puede deshacer. Si más adelante quiere volver, puede crear una cuenta nueva con el mismo correo; empezará desde cero.",
    blockedTitle: "Todavía no podemos eliminar su cuenta",
    blockedNext: "Cuando se resuelva, vuelva a esta página.",
    confirmTitle: "Confirmar",
    keptOrders: (n: number) =>
      `Conservaremos ${counted(n, "pedido", "pedidos")} sin sus datos, como se explica arriba.`,
    noOrders: "No tiene pedidos que debamos conservar.",
    keep: "No, volver a mi cuenta",
    loading: "Cargando lo que se borra…",
  },
  /** /cuenta-eliminada (T14 done). */
  deleted: {
    metaTitle: "Cuenta eliminada",
    title: "Su cuenta fue eliminada",
    body: "Borramos sus datos personales y cerramos todas sus sesiones. Los pedidos y comprobantes que la ley nos obliga a guardar quedaron sin su nombre ni sus datos de contacto.",
    again: "Si quiere volver, puede crear una cuenta nueva con cualquier correo, también el mismo.",
    home: "Ir a la tienda",
  },
  /** /ayuda/eliminar-cuenta: the public page both app stores ask for. */
  deletionHelp: {
    metaTitle: "Eliminar su cuenta",
    metaDescription:
      "Cómo eliminar su cuenta de Yuntera, qué datos borramos y qué registros debemos conservar por ley.",
    title: "Eliminar su cuenta de Yuntera",
    intro:
      "Vale para la tienda y para las aplicaciones de vendedores, repartidores y bodega: es la misma cuenta.",
    howTitle: "Cómo hacerlo",
    steps: [
      "Ingrese a su cuenta, en la web o en la aplicación.",
      "Abra «Su cuenta» y, al final, «Eliminar mi cuenta».",
      "Lea qué se borra, escriba su contraseña y confirme.",
    ],
    immediate:
      "La eliminación es inmediata: al terminar, su sesión se cierra en todos sus aparatos.",
    deleteLink: "Eliminar mi cuenta",
    forgotLink: "Olvidé mi contraseña",
    byEmail: (email: string) =>
      `Si no puede ingresar ni recuperar el acceso a su correo, escríbanos a ${email} desde la dirección de su cuenta y lo hacemos por usted en un plazo de 10\u00a0días hábiles. No hay ningún costo.`,
    waitTitle: "Cuándo hay que esperar",
    waitIntro:
      "No podemos eliminar una cuenta mientras tenga algo pendiente que la necesita. La pantalla le dice cuál es y qué hacer:",
    waitReasons: [
      "Un pedido en camino, una devolución, un reembolso o un reclamo sin cerrar.",
      "Una tienda con inventario, pedidos sin entregar o dinero pendiente.",
      "Un puesto de repartidor, de bodega o de personal de Yuntera: primero lo retira una persona administradora.",
    ],
    contents: "En esta página",
  },
  /** T15, ayuda.html: /ayuda. */
  help: {
    metaTitle: "Ayuda",
    metaDescription:
      "Entregas, medios de pago, devoluciones, garantía y cómo presentar un reclamo.",
    title: "Ayuda",
    contents: "En esta página",
    supportEmail: (email: string) => `Correo: ${email}`,
    deliveries: {
      title: "Entregas y zonas",
      body: "Hoy entregamos con nuestros propios repartidores en el Gran Área Metropolitana, de lunes a sábado; al elegir su distrito le decimos si llegamos ahí. Si pide antes de las 2 p. m. en la zona central, lo recibe al día siguiente. La fecha exacta se muestra en cada producto y antes de confirmar su compra.",
      code: "Al entregar, el repartidor le pide su código de entrega de cuatro dígitos. Lo ve en su pedido. No se lo dé a nadie por teléfono ni por mensaje.",
      retry: "Si no hay nadie, lo intentamos de nuevo el siguiente día hábil.",
      late: "Si no cumplimos la fecha prometida, usted puede cancelar y le devolvemos todo lo que pagó.",
      checkZone: "Vea si llegamos a su distrito",
    },
    payments: {
      title: "Medios de pago",
      sinpeName: "SINPE Móvil:",
      sinpe: "transfiere el monto exacto con el código de referencia de su pedido.",
      cardName: "Tarjeta:",
      card: (brand: string) =>
        `los datos se ingresan en la página del procesador de pagos. ${brand} nunca ve ni guarda el número de su tarjeta.`,
      cashName: "Efectivo contra entrega:",
      cash: "paga el monto exacto al recibir. Disponible hasta cierto monto.",
      prices:
        "Todos los precios están en colones e incluyen el IVA. El envío se muestra antes de confirmar.",
    },
    returns: {
      title: "Devoluciones y garantía",
      withdrawalName: "Derecho de retracto:",
      withdrawal:
        "tiene 8\u00a0días hábiles desde que recibe su compra para devolverla sin dar explicaciones. La ley cuenta ese plazo desde la compra; nosotros lo contamos desde la entrega, que nunca es menos.",
      refundName: "Reembolso:",
      refund: (time: string) => `en un máximo de ${time}, por el mismo medio con el que pagó.`,
      warrantyName: "Garantía:",
      warranty:
        "todo producto tiene al menos 30\u00a0días hábiles de garantía por ley. Muchos vendedores ofrecen más; se indica en cada producto.",
      exceptions:
        "No aplica el retracto a productos perecederos o de uso personal ya abiertos, ni a los hechos a la medida.",
      how: "Solicite la devolución desde la página de su pedido.",
      orders: "Ver sus pedidos",
    },
    hours: {
      title: "Horario de atención",
    },
    complaints: {
      title: "Presentar un reclamo",
      formBefore: "Use el ",
      formLink: "formulario de reclamos",
      formAfter: "; desde la página de su pedido ya lleva el número. También puede escribirnos a ",
      formEnd: ".",
      authority:
        "Si no queda conforme con nuestra respuesta, puede acudir a la Comisión Nacional del Consumidor del Ministerio de Economía, Industria y Comercio.",
      report:
        "Para reportar un producto ilegal, falsificado o peligroso, use el mismo correo indicando el enlace del producto. Lo revisamos y le informamos qué hicimos.",
      action: "Presentar un reclamo",
    },
    ranking: {
      title: "Cómo ordenamos los resultados",
      intro:
        "No hay nada oculto en el orden en que usted ve los productos. Primero cuenta qué tan bien coincide el producto con lo que buscó. Entre los que coinciden, pesan:",
      rating: (p: string) => `Las calificaciones de quienes lo compraron (${p}).`,
      sales: (popularity: string, conversion: string) =>
        `Cuánto se vende (${popularity}) y qué tanto se compra al verlo (${conversion}).`,
      speed: (speed: string, price: string) =>
        `Qué tan rápido llega (${speed}) y qué tan buen precio tiene (${price}).`,
      down: "Los productos agotados o con muchas devoluciones bajan.",
      offers: (brand: string) =>
        `Cuando varias tiendas venden el mismo producto, mostramos primero la oferta nueva que tiene existencias y el precio más bajo para usted. Si dos cuestan lo mismo, va primero la que se publicó antes. No pesa nada más: ni el tamaño de la tienda ni lo que le paga a ${brand}. Las demás ofertas siempre se muestran debajo, cada una con la tienda que la vende, y usted puede comprar la que prefiera. Los resultados pagados, cuando existan, llevarán la etiqueta «Patrocinado».`,
    },
    draft: "Borrador de trabajo, pendiente de revisión legal antes del lanzamiento.",
    draftTitle: "Borrador",
    terms: {
      title: "Términos y condiciones",
      body: (brand: string) =>
        `${brand} es un mercado en línea: cada producto lo vende el vendedor indicado en su página, quien emite la factura electrónica. ${brand} cobra, almacena cuando corresponde, entrega y atiende los reclamos.`,
    },
    privacy: {
      title: "Privacidad",
      use: "Usamos sus datos para procesar y entregar sus pedidos, y nada más sin su permiso.",
      seller:
        "El vendedor no recibe su teléfono ni su dirección. El repartidor solo ve los datos de la entrega mientras la ruta está activa.",
      rights: (email: string) =>
        `Puede pedir acceso, corrección o eliminación de sus datos escribiendo a ${email}.`,
      deleteLink: "Cómo eliminar su cuenta",
    },
  },
} as const;
