// Screen steps of the warehouse app (apps/warehouse-native, "Yuntera
// Bodega"), for the native journeys. Journeys keep the flow and the checks;
// how a screen is found and worked lives here, so a rebuilt screen changes
// this file only (SISTEMA.md §20.5). Elements are found by testID
// (testids/warehouse.json and expo-kit.json) or by role and accessible name;
// the names are the words the screens show today.

const { allText, heading, on, rowWith, shows, squash, testIds } = require("./screen.cjs");

const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";

/** Signs in on the kit's sign-in screen and waits for the board. */
async function signIn(page, email, password = PASSWORD) {
  await on(page, "sign-in-email").fill(email);
  await on(page, "sign-in-password").fill(password);
  await on(page, "sign-in-submit").click();
}

/** Ubicaciones: opens a location by its code, as the scanner field does. */
async function openLocation(page, base, code) {
  await page.goto(`${base}/ubicaciones`, { waitUntil: "networkidle" });
  await on(page, "location-scan-input").fill(code);
  await on(page, "location-scan-submit").click();
  await locationOpen(page, code);
}

/** The location screen of `code` has drawn. */
const locationOpen = (page, code) => shows(page, "location-title", code);

/** On a location: «Contar un producto que no está en la lista», opened. */
async function openCountIn(page) {
  await page.getByTestId("count-in").first().waitFor();
  // The search (and on a phone its camera) opens only when asked for.
  if ((await page.getByTestId("count-in-open").count()) > 0)
    await page.getByTestId("count-in-open").first().click();
}

/** The board's row of a parcel that came back, by its tracking code. */
const returnedRow = (page, tracking) => rowWith(page, "returned-row", tracking).first();

/** The board's title: the name of the warehouse chosen. */
const boardTitle = (page, name) => page.getByRole("heading", { name, exact: true }).first();

/** Waits until the row of location `code` in Ubicaciones says `words` («3 unidades · 1 producto»). */
const locationRowSays = (page, code, words) => shows(page, `location-${code}`, words);

/** The board of a warehouse with no parcel on the floor says so. */
const noShipments = (page) => shows(page, "board-no-shipments", "No hay pedidos en el piso ahora.");
/** The board's list of announced stock, with how many are announced. */
const inboundHeading = (page, count) =>
  heading(page, new RegExp(`Mercadería por recibir \\(${count}\\)`));

/** True when nothing on the page speaks of a camera (the web export has none). */
const speaksOfCamera = async (page) => /linterna|Permitir la cámara/.test(await allText(page));

/** Waits until a scanner's answer (testID `<scanner>-feedback`) says `words`. */
const scannerSays = (page, scanner, words, options) =>
  shows(page, `${scanner}-feedback`, words, options);

/** Waits until a line of a receipt says `words` («esperadas 12 · recibidas 10 …»). */
const receiveLineSays = (page, words) => shows(page, /^receive-line/, words);

/**
 * The notes of a location, found by their testID, that say moves and counts
 * need signal. The words are checked on the elements found, never used to
 * find them: `count()` is the number of such notes that say «necesitan señal».
 */
const signalNote = (page) => ({
  count: async () =>
    (await testIds(page, "location-signal-note").allTextContents()).filter((words) =>
      squash(words).includes("necesitan señal"),
    ).length,
});

/** Waits until the form `id` (move-error, count-error, count-difference) of a card says `words`. */
const cardSays = (card, id, words) => shows(card, id, words);

/** On a location: what the last move or count says («Se movió…», «ahora hay…»). */
const stockResult = (page, words, options) => shows(page, "stock-result", words, options);

module.exports = {
  boardTitle,
  cardSays,
  inboundHeading,
  locationOpen,
  locationRowSays,
  noShipments,
  receiveLineSays,
  scannerSays,
  signalNote,
  speaksOfCamera,
  openCountIn,
  openLocation,
  returnedRow,
  signIn,
  stockResult,
};
