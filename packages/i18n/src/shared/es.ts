/**
 * The words the shared components show (SISTEMA.md §19.6), in Spanish (usted).
 *
 * Every component in packages/ui, packages/next-kit and packages/expo-kit
 * takes the words it shows as required props; an app passes them from here
 * (or from its own messages). The keys are grouped by the component that
 * shows the word, so the phone kit and the web kits use the same names.
 *
 * Kept free of run-time imports so plain Node (22, which strips the types)
 * can require this file by its path, as the journeys do with core's
 * status-words.ts. Money, dates, times and units are not here: they come from
 * packages/core (formatPrice, formatDay, formatTime, formatQuantity, §19.1–3),
 * and status words stay in core too (§4.3).
 */

/** «1 pedido», «2 pedidos»: a count with its noun, joined by U+00A0 (§3 rule 8). */
const counted = (n: number, one: string, many: string) => `${n}\u00a0${n === 1 ? one : many}`;

export const es = {
  /** The frame of every page (§7, §19.6). */
  shell: {
    skipToContent: "Saltar al contenido",
    sections: "Secciones",
    openSections: "Secciones",
    closeSections: "Cerrar",
    yourAccount: "Su cuenta",
    signOut: "Salir",
    changeShop: "Cambiar de tienda",
    change: "Cambiar",
    back: "Volver",
    /** The accessible name of the lockup link: «yuntera vende, inicio». */
    homeLink: (appName: string) => `${appName}, inicio`,
  },
  /** §5.22: the wordmark and the apps' descriptors (they stay Spanish in English, §19.7). */
  lockup: {
    wordmark: "yuntera",
    seller: "vende",
    ops: "central",
    driver: "ruta",
    warehouse: "bodega",
  },
  /** §5.1 loading words and the shared waits. */
  busy: {
    loading: "Cargando…",
    oneMoment: "Un momento…",
    saving: "Guardando…",
    sending: "Enviando…",
    signingIn: "Ingresando…",
  },
  /** §5.19 overlays. */
  overlay: {
    close: "Cerrar",
    menu: "Menú",
  },
  /** §5.2, §5.26, §10: fields and the result of a form. */
  form: {
    optional: "(opcional)",
    /** §5.4: «Revise 2 datos para continuar». */
    errorSummary: (n: number) =>
      `Revise ${n === 1 ? "1\u00a0dato" : `${n}\u00a0datos`} para continuar`,
    saved: "Guardamos los cambios.",
  },
  /** §5.34 */
  password: {
    label: "Contraseña",
    show: "Mostrar",
    hide: "Ocultar",
  },
  /** §5.30 */
  date: {
    calendar: "Calendario",
    format: "dd/mm/aaaa",
    /** «Desde (dd/mm/aaaa)». */
    label: (what: string) => `${what} (dd/mm/aaaa)`,
    /** «Escriba la fecha como 25/12/2026.» */
    formatError: (example: string) => `Escriba la fecha como ${example}.`,
  },
  /** §5.13, §9 */
  table: {
    sortBy: "Ordenar por",
    /** The button of the «Ordenar por» field. */
    sortApply: "Ordenar",
    sortedAscending: "orden ascendente",
    sortedDescending: "orden descendente",
    sortHint: "Toque un encabezado para ordenar",
    slideHint: "Toque un nombre para ver el detalle; deslice la tabla para ver las demás columnas",
    chooseRow: (row: string) => `Elegir ${row}`,
    chooseAll: "Elegir todas las filas",
  },
  /** §5.14: «2 pedidos elegidos». The caller gives the noun of what the rows are. */
  bulk: {
    chosen: (n: number, one: string, many: string) =>
      `${counted(n, one, many)} ${n === 1 ? "elegido" : "elegidos"}`,
    /** The same sentences with «{n}» for the count, for the bulk bar, which counts in the browser. */
    chosenOne: (one: string) => `{n}\u00a0${one} elegido`,
    chosenMany: (many: string) => `{n}\u00a0${many} elegidos`,
    clear: "Quitar la selección",
  },
  /** §5.29 */
  pager: {
    label: "Páginas",
    previous: "Anterior",
    next: "Siguiente",
    jump: "Ir a la página",
    go: "Ir",
    /** «Mostrando 1–7 de 214 pedidos. Página 1 de 31.» */
    summary: (from: number, to: number, total: number, noun: string, page: number, pages: number) =>
      `Mostrando ${from}–${to} de ${total}\u00a0${noun}. Página ${page} de ${pages}.`,
    /** «Página 1 de 1. Ya ve sus 4 productos.» */
    single: (total: number, noun: string) => `Página 1 de 1. Ya ve sus ${total}\u00a0${noun}.`,
  },
  /** §5.9 */
  quantity: {
    label: "Cantidad",
    decrease: "Quitar uno",
    increase: "Agregar uno",
    remove: "Quitar",
  },
  /** §5.11 and §5.21 */
  navigation: {
    breadcrumbs: "Usted está en",
    views: "Vistas",
  },
  /** §5.24 */
  scan: {
    search: "Buscar",
    camera: "Cámara",
  },
  /** §5.31: «Subiendo foto 2», «No se pudo subir la foto 3.» */
  upload: {
    uploading: (n: number) => `Subiendo foto ${n}`,
    failed: (n: number) => `No se pudo subir la foto ${n}.`,
    retry: "Intentar otra vez",
    done: (n: number) => `Foto ${n} lista`,
  },
  /** §5.28 */
  undo: "Deshacer",
  /** §4.1: the wheel's accessible names. */
  wheel: {
    delivered: "Entregado por Yuntera, con nuestros propios repartidores",
    here: "Aquí va su pedido",
  },
  /** §4.5: the route line's hidden «Paso 2 de 3: » and the position words. */
  route: {
    step: (n: number, of: number) => `Paso ${n} de ${of}: `,
    done: "Listo",
    now: "Ahora",
    todo: "Falta",
  },
  /** §5.3 count badge: «3 productos en el carrito». */
  count: {
    items: (n: number) => counted(n, "producto", "productos"),
  },
  /** §5.17: a task with nothing to do. */
  task: {
    open: "Abrir",
    nothing: (name: string) => `${name}: nada por hacer`,
  },
  /** §5.19 confirmation dialog: the shopper's «No, mantener el pedido». */
  confirm: {
    keepOrder: "No, mantener el pedido",
    reason: "Motivo",
  },
  /** §11 */
  states: {
    errorTitle: "No pudimos cargar esta información",
    errorBody: "No es culpa suya. Intente de nuevo en un momento.",
    retry: "Intentar de nuevo",
    offlineTitle: "Sin señal",
  },
  /** §5.32 */
  humanCheck: {
    legend: "Confirme que es una persona",
  },
} as const;
