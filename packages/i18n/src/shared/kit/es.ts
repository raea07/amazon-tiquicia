/**
 * The words of what packages/next-kit draws and answers by itself, the same
 * way in the four websites, in Spanish (usted): the account-security pages
 * and forms (password reset, e-mail links and codes, the second step,
 * password change, account deletion), their Server Actions' answers, the
 * sign-in limits, the district and pin pickers, the human check, and the
 * invoice files. `kitWords(locale)` in index.ts reads them; next-kit picks
 * the language a page or an action gives it and draws Spanish when it is
 * given none, so the seller centre, the console and the field app read
 * exactly what they read before (packages/next-kit spanish-unchanged.test).
 *
 * Kept free of run-time imports: next-kit's client and server code imports
 * this file by its path, and plain Node (the journeys) can require it.
 * Words from the database's codes and from Auth stay in packages/db.
 */

/** «45 segundos», «1 minuto», «15 minutos». */
const wait = (seconds: number) => {
  if (seconds < 60) return `${seconds} ${seconds === 1 ? "segundo" : "segundos"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
};

export const es = {
  /** Shared answers and buttons. */
  common: {
    genericError: "Algo salió mal de nuestro lado. Inténtelo de nuevo en un momento.",
    signInToContinue: "Inicie sesión para continuar.",
    emailInvalid: "Escriba un correo válido.",
    continue: "Continuar",
    signIn: "Ingresar",
    signOut: "Salir",
    backToAccount: "Volver a su cuenta",
    checking: "Comprobando…",
    sending: "Enviando…",
    saving: "Guardando…",
    preparing: "Preparando…",
    oneMoment: "Un momento…",
    deleting: "Eliminando…",
  },
  /** The 6-digit code field (§5.34). */
  code: {
    label: "Código de 6 dígitos",
    wrongLength: "El código tiene 6 dígitos.",
    appLabel: "Código de su aplicación de autenticación",
    appMissing: "Escriba los 6 dígitos que muestra su aplicación de autenticación.",
  },
  /** The new-password rules, shown before anything is sent. */
  password: {
    ruleLength: (min: number) => `Al menos ${min} caracteres.`,
    ruleGuess: "Que no sea su correo ni una palabra fácil de adivinar.",
    ruleSame: "Las dos contraseñas iguales.",
    rulesLabel: "Requisitos de la contraseña",
    met: " Cumple.",
    notMet: " Todavía no cumple.",
    newLabel: "Contraseña nueva",
    repeatLabel: "Escríbala de nuevo",
    tooShort: (min: number) => `La contraseña debe tener al menos ${min} caracteres.`,
    tooLong: "La contraseña es demasiado larga. Use una de menos de 70 caracteres.",
    isEmail: "La contraseña no puede ser su correo.",
    differ: "Las dos contraseñas no coinciden. Escríbala igual en ambos campos.",
  },
  /** /recuperar: asking for the reset e-mail, then its code. */
  recovery: {
    title: "Restablecer su contraseña",
    intro:
      "Escriba el correo con el que ingresa. Le enviaremos un enlace y un código para elegir una contraseña nueva.",
    remembered: "¿Se acordó?",
    backToSignIn: "Volver a ingresar",
    email: "Correo electrónico de su cuenta",
    send: "Enviarme un enlace",
    sent: "Si esa dirección tiene una cuenta en Yuntera, le acabamos de enviar un correo con un enlace y un código de 6 dígitos. Si no le llega en unos minutos, revise el correo no deseado.",
    checkTitle: "Revise su correo",
    codeIntro: "Abra el enlace del correo, o escriba aquí el código de 6 dígitos que trae.",
    continueWithCode: "Continuar con el código",
    sendAgain: "Enviarme otro correo",
  },
  /** /recuperar/nueva: the last step of a reset. */
  newPassword: {
    title: "Elija una contraseña nueva",
    linkDeadTitle: "El enlace ya no sirve",
    linkDead: "Venció o ya se usó. Pida un correo nuevo para restablecer su contraseña.",
    askAgain: "Pedir otro correo",
    doneTitle: "Contraseña cambiada",
    done: "Listo: su contraseña cambió. Cerramos las demás sesiones abiertas de su cuenta, en cualquier aparato; ahí tendrá que ingresar de nuevo.",
    wrongPageTitle: "Esta página es para restablecer la contraseña",
    wrongPage:
      "Solo funciona justo después de abrir el enlace o escribir el código del correo de restablecimiento. Para cambiar la contraseña estando dentro de su cuenta, hágalo en Mi cuenta: ahí le pedimos la contraseña actual.",
    toAccount: "Ir a Mi cuenta",
    askReset: "Pedir un correo de restablecimiento",
    notARecovery:
      "Para elegir una contraseña nueva aquí hace falta el enlace o el código del correo de restablecimiento, usado en la última media hora. Pida otro correo, o, si está dentro de su cuenta, cámbiela en «Mi cuenta», donde le pedimos la actual.",
    codeHint:
      "Su cuenta tiene verificación en dos pasos: escriba el código que muestra la aplicación.",
    save: "Guardar la contraseña nueva",
  },
  /** /auth/confirm: where every e-mail link lands. */
  links: {
    recoveryTitle: "Restablecer su contraseña",
    recoveryIntro: "Pulse el botón para continuar y elegir una contraseña nueva.",
    recoveryButton: "Continuar",
    emailChangeTitle: "Confirmar su nuevo correo",
    emailChangeIntro: "Pulse el botón para empezar a usar la dirección nueva en su cuenta.",
    emailChangeButton: "Confirmar el cambio",
    confirmTitle: "Confirmar su correo",
    confirmIntro: "Pulse el botón para confirmar su correo y entrar a su cuenta.",
    confirmButton: "Confirmar mi correo",
    incompleteTitle: "Este enlace no está completo",
    incomplete:
      "Puede que se haya cortado al copiarlo. Ábralo de nuevo desde el correo, o pida uno nuevo.",
    resetPassword: "Restablecer la contraseña",
    deadTitle: "Este enlace ya no sirve",
    askResetAgain: "Pedir otro correo para restablecer",
    signInAndAsk: "Ir a ingresar y pedir otro",
  },
  /** «Revise su correo» after a sign-up, with the code from the e-mail. */
  confirmEmail: {
    title: "Revise su correo",
    sentTo: (email: string) => `Le enviamos un correo a ${email}.`,
    howTo:
      "Abra el enlace que trae, o escriba aquí el código de 6 dígitos. Si no lo ve, revise el correo no deseado.",
    confirm: "Confirmar mi correo",
    notArrived: "¿No le llegó?",
    sendAgain: "Enviarme otro correo",
    sentAgain: (email: string, wait: string) =>
      `Le enviamos otro correo a ${email}. Si no le llega, puede pedir otro en ${wait}.`,
    elsewhere: "¿Ya confirmó su correo en otro aparato?",
  },
  /** Password change while signed in. */
  change: {
    title: "Contraseña",
    intro: "Al cambiarla, cerramos las demás sesiones abiertas de su cuenta.",
    current: "Contraseña actual",
    currentMissing: "Escriba su contraseña actual.",
    currentWrong: "La contraseña actual no coincide.",
    submit: "Cambiar la contraseña",
    done: "Listo: su contraseña cambió. Cerramos las demás sesiones abiertas de su cuenta.",
  },
  /** The second step and the authenticator. */
  secondFactor: {
    title: "Verificación en dos pasos",
    verifyIntro: "Su cuenta está protegida con una aplicación de autenticación.",
    signOutOther: "Salir e ingresar con otra cuenta",
    lostPhone:
      "¿Perdió el teléfono o la aplicación? Pida a una persona administradora de Yuntera que reinicie su verificación; después podrá configurarla de nuevo.",
    hint: "Abra la aplicación (por ejemplo, la de su teléfono) y escriba los 6 dígitos que muestra para Yuntera.",
    verify: "Verificar",
    setupIntro:
      "Además de la contraseña, al ingresar le pediremos un código que cambia cada 30 segundos en una aplicación de su teléfono. Así, una contraseña robada no basta para entrar.",
    activated:
      "Listo: la verificación en dos pasos quedó activada. Le pediremos un código cada vez que ingrese.",
    removed: "Quitamos la verificación en dos pasos de su cuenta.",
    replace: "Quitamos la aplicación anterior. Configure ahora la nueva para seguir protegido.",
    state: "Estado:",
    requiredRemove:
      "Su puesto exige la verificación: si la quita, tendrá que configurarla de nuevo antes de seguir usando la consola.",
    requiredTitle: "Su puesto requiere este paso",
    required:
      "Para usar la consola interna, configure ahora la verificación en dos pasos. Toma un minuto.",
    onBody: "Al ingresar le pedimos un código de su aplicación de autenticación.",
    offBody:
      "Proteja su cuenta con un código de una aplicación de su teléfono, además de la contraseña.",
    manage: "Administrar la verificación",
    activate: "Activar la verificación",
    on: "Activada",
    off: "Desactivada",
    steps: [
      "Instale en su teléfono una aplicación de autenticación, si todavía no tiene una (cualquiera que diga «códigos de verificación» o «TOTP»).",
      "Pulse «Empezar» y escanee con ella el código que aparecerá.",
      "Escriba el código de 6 dígitos que muestre la aplicación.",
    ],
    start: "Empezar",
    qrAlt: "Código QR para su aplicación de autenticación",
    scan: "Escanee el código con la aplicación.",
    typeKey: "Si no puede escanear, escriba esta clave en la aplicación:",
    keepKey: "Guárdela solo en la aplicación: quien la tenga puede generar sus códigos.",
    shownCode: "Código que muestra la aplicación",
    currentCode: "Código actual de su aplicación",
    currentCodeHint:
      "Para quitar o cambiar la verificación, confirme que todavía tiene la aplicación.",
    change: "Cambiar de aplicación o teléfono",
    remove: "Quitar la verificación",
    notOn: "Su cuenta no tiene la verificación en dos pasos activada.",
    lockedRetry: (locked: string, wait: string) =>
      `${locked} Podrá intentarlo de nuevo en ${wait}.`,
    wrongLocked: (wait: string) => ` Por seguridad, espere ${wait} antes de intentarlo de nuevo.`,
    wrongLeft: (left: number) =>
      ` Le quedan ${left} ${left === 1 ? "intento" : "intentos"} antes de una pausa de 15 minutos.`,
    wait,
  },
  /** The account page's section about deleting the account, and /cuenta/eliminar. */
  deletion: {
    title: "Eliminar su cuenta",
    sectionBody:
      "Borra sus datos personales de Yuntera. Antes de hacerlo le explicamos qué se borra y qué debemos conservar por ley.",
    link: "Eliminar mi cuenta",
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
      `Conservaremos ${n} ${n === 1 ? "pedido" : "pedidos"} sin sus datos, como se explica arriba.`,
    noOrders: "No tiene pedidos que debamos conservar.",
    keep: "Volver a su cuenta sin eliminarla",
    password: "Su contraseña",
    passwordHint: "La pedimos de nuevo para confirmar que es usted.",
    understand: "Entiendo que mi cuenta se elimina para siempre y que no se puede recuperar.",
    submit: "Eliminar mi cuenta para siempre",
    tickBox: "Marque la casilla para confirmar que entiende que esto no se puede deshacer.",
    wrongPassword: "La contraseña no coincide. Escríbala de nuevo para confirmar.",
  },
  /** Shown once the account is gone. */
  deleted: {
    title: "Su cuenta fue eliminada",
    body: "Borramos sus datos personales y cerramos todas sus sesiones. Los pedidos y comprobantes que la ley nos obliga a guardar quedaron sin su nombre ni sus datos de contacto.",
    again: "Si quiere volver, puede crear una cuenta nueva con cualquier correo, también el mismo.",
    home: "Ir al inicio",
  },
  /** What signing in and up answer. */
  signIn: {
    passwordShort: "La contraseña debe tener al menos 8 caracteres.",
    noMatch: "El correo o la contraseña no coinciden.",
    fullName: "Escriba su nombre completo.",
    consent: "Para crear la cuenta debe aceptar los términos y la política de privacidad.",
    signUpFailed: "No pudimos crear la cuenta. Revise los datos e inténtelo de nuevo.",
    signUpSent: (email: string) =>
      `Le enviamos un correo a ${email} con un enlace y un código de 6 dígitos para confirmar la cuenta.`,
  },
  /** The apps' own limit on attempts (the same words whether or not the address has an account). */
  limits: {
    wait,
    sign_in: (wait: string) =>
      `Hubo demasiados intentos de ingreso. Por seguridad, espere ${wait} y vuelva a intentarlo. Si no recuerda la contraseña, puede restablecerla con «Olvidé mi contraseña».`,
    sign_up: (wait: string) =>
      `Hubo demasiados intentos de crear una cuenta. Por seguridad, espere ${wait} y vuelva a intentarlo.`,
    email: (wait: string) =>
      `Hubo varios pedidos de correo hace poco. Por seguridad, espere ${wait} antes de pedir otro. Si le llegó alguno, use el enlace del más reciente; revise también el correo no deseado.`,
    code: (wait: string) =>
      `Hubo demasiados códigos equivocados. Por seguridad, espere ${wait} y vuelva a intentarlo, o pida un correo nuevo.`,
    reauth: (wait: string) =>
      `Hubo demasiados intentos con la contraseña actual. Por seguridad, espere ${wait} y vuelva a intentarlo.`,
  },
  /** Why the sign-in page is shown again after the proxy ended a session. */
  ended: {
    idle: "Cerramos su sesión porque pasó un rato sin actividad. Ingrese de nuevo para seguir donde estaba.",
    expired:
      "Su sesión llegó al tiempo máximo y la cerramos por seguridad. Ingrese de nuevo para seguir donde estaba.",
  },
  /** The download of a document's XML. */
  invoiceFile: {
    notFound: "No encontramos ese archivo.",
    failed: "No pudimos preparar el archivo. Inténtelo de nuevo en un momento.",
  },
  /** Provincia → cantón → distrito. */
  district: {
    province: "Provincia",
    canton: "Cantón",
    district: "Distrito",
    choose: "Elija…",
    notServed: " (por ahora no entregamos)",
    served: (code: string) => `Código postal ${code}. Sí entregamos aquí.`,
    notServedHint: (code: string) =>
      `Código postal ${code}. Por ahora no entregamos en esta zona. Elija otro distrito.`,
  },
  /** The exact point of an address. */
  pin: {
    legend: "Ubicación exacta",
    outside: "Esa ubicación está fuera de Costa Rica.",
    noLocation: "Este dispositivo no comparte la ubicación. Escriba el código Plus.",
    unreadable:
      "No pudimos leer su ubicación. Revise el permiso del navegador o escriba el código Plus.",
    badCode: "Ese código Plus no es válido. Tiene esta forma: 66XQWWMX+GG.",
    locating: "Buscando su ubicación…",
    useMine: "Usar mi ubicación actual",
    or: "o",
    plusCode: "Código Plus",
    optional: "(opcional)",
    use: "Usar",
    marked: "Ubicación marcada",
    markedAt: (code: string, lat: string, lng: string) => `Código Plus ${code} (${lat}, ${lng}).`,
  },
  /** §5.32 */
  humanCheck: {
    legend: "Confirme que es una persona",
  },
  /**
   * The fiscal document keeps its Spanish (§19.3); on an English page the
   * legal name of the number is followed by this note.
   */
  fiscal: {
    companyIdNote: "",
  },
} as const;
