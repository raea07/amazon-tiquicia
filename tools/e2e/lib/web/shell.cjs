// Screen steps of the shop (apps/web) for the frame of every shop page: opening pages, the header (search,
// account and cart, the department menu), the footer, and the readers
// every area uses.
// Split out of tools/e2e/lib/web.cjs without a change of behaviour, so each
// page group of the rebuild edits only its own area's file; web.cjs
// re-exports every area (rule 20.5.4 of docs/brand/system/SISTEMA.md).
//
// How things are found (rule 20.5.1): by role and accessible name, by
// [name=…] for a form field, or by data-testid. Never by a CSS class, never
// by a text match on a container (kit.withValue matches a data value only).

const {
  squash,
  text,
  main,
  field,
  link,
  mainText,
  heading,
  statusText,
  alertText,
  hydrated,
} = require("../kit.cjs");

const BASE = process.env.WEB_URL || "http://127.0.0.1:3000";

const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";

const open = (page, path, waitUntil = "networkidle") => page.goto(BASE + path, { waitUntil });

/** The header's account links (cart, orders, account) as one line. */
const accountNav = async (page) => text(page.getByRole("navigation", { name: "Su cuenta" }));

/** The cart link in the header, as one line («Carrito 2»). */
const cartBadge = async (page) =>
  text(link(page.getByRole("navigation", { name: "Su cuenta" }), "Carrito"));

/** Types in the header's search box and presses Enter; waits for the results. */
async function search(page, words) {
  await field(page.getByRole("search"), "q").fill(words);
  await page.keyboard.press("Enter");
  await page.waitForURL(/buscar/);
  await page.getByRole("article").first().waitFor();
}

/** How many h1 the document holds that are not visible (earlier pages kept hidden). */
const hiddenHeadings = async (page) =>
  (await page.locator("h1").count()) - (await page.getByRole("heading", { level: 1 }).count());

/** The first heading of main (h1 or h2), as a page that is not found shows it. */
const firstHeading = (page) => main(page).getByRole("heading").first().innerText();

/** Opens a page and waits until React has taken over its forms. */
async function openReady(page, path) {
  await page.goto(BASE + path, { waitUntil: "load" });
  await hydrated(page);
}

/** The departments of the header's category menu. */
const categoryMenu = (page) =>
  page
    .getByRole("banner")
    .getByRole("navigation", { name: "Categorías" })
    // The departments past the fifth sit under «Más (N)», closed until opened:
    // they are read by their text, which a closed disclosure does not draw.
    .getByRole("link", { includeHidden: true })
    .allTextContents();

/** The first error the page shows, once it shows one. */
async function firstAlert(page) {
  await main(page).getByRole("alert").first().waitFor();
  return text(main(page).getByRole("alert").first());
}

/** The first message of main (status or alert, as asked), once it shows. */
async function firstMessage(page, role) {
  await main(page).getByRole(role).first().waitFor();
  return text(main(page).getByRole(role).first());
}

/** Opens a full address (a link from an e-mail) and waits until React has taken over its forms. */
async function openLink(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await hydrated(page);
}

/** The visible text of the whole page. */
const pageText = (page) => text(page.locator("body"));

/** How many visible times the page says `words` (product words, named by a helper). */
const timesSaid = async (page, words) => (await pageText(page)).split(words).length - 1;

/** Where the footer's «Presentar un reclamo» leads. */
const footerComplaintHref = (page) =>
  link(page.getByRole("contentinfo"), "Presentar un reclamo").getAttribute("href");

module.exports = {
  BASE,
  PASSWORD,
  open,
  accountNav,
  cartBadge,
  search,
  hiddenHeadings,
  firstHeading,
  openReady,
  categoryMenu,
  firstAlert,
  firstMessage,
  openLink,
  pageText,
  timesSaid,
  footerComplaintHref,
  text,
  squash,
  mainText,
  heading,
  statusText,
  alertText,
};
