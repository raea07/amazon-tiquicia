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
const { word } = require("../words.cjs");

const BASE = process.env.WEB_URL || "http://127.0.0.1:3000";

const PASSWORD = process.env.SEED_PASSWORD || "yuntera-local-dev";

// The language a run of the shop's journeys reads the shop in (SISTEMA.md
// §19.5): Spanish by default, at today's addresses; with E2E_LOCALE=en every
// page is opened at its English address (/en in front, owner decision D8) and
// every word of the shell is read from packages/i18n in English:
//
//   E2E_LOCALE=en tools/dev/stack.sh e2e <lane> web
//
// Pages whose group has not moved its words to packages/i18n still show
// Spanish under /en; their helpers keep reading those words as they are.
const LOCALE = process.env.E2E_LOCALE === "en" ? "en" : "es";
const I18N = `${__dirname}/../../../../packages/i18n/src`;
// No run-time import in these files, so plain Node loads them as they are (it strips the types).
const { localePath, splitLocale } = require(`${I18N}/web/paths.ts`);
const SHELL_WORDS = {
  es: require(`${I18N}/web/shell/es.ts`).es,
  en: require(`${I18N}/web/shell/en.ts`).en,
};
const SHARED_WORDS = {
  es: require(`${I18N}/shared/es.ts`).es,
  en: require(`${I18N}/shared/en.ts`).en,
};
/** The shell's words in the run's language: `shellWords.header.cart`. */
const shellWords = SHELL_WORDS[LOCALE];

/**
 * A status word as the shop shows it, in the run's language (core's
 * status-words.ts, and the shop's own words of tools/e2e/lib/words.cjs
 * SCREEN_ONLY): `shopWord("order_status", "shipped", { viewer: "shopper" })`.
 * For the other apps, which are Spanish only, journeys keep `word`.
 */
const shopWord = (kind, value, options) => word(kind, value, { ...options, locale: LOCALE });

/**
 * Reads a sentence the shop builds from a word function with days in it
 * (`purchaseWords.arrives`, `catalogueWords.product.arrivesOn`…): tries each
 * form in turn and returns { form, days } for the first whose whole sentence
 * it is (form: the index among `forms`, days: what stands in each argument),
 * or null when it is none of them.
 */
function daysOf(sentence, ...forms) {
  const marks = ["\u0001", "\u0002", "\u0003"];
  const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const [index, form] of forms.entries()) {
    let pattern = literal(form(...marks.slice(0, form.length)));
    for (const mark of marks) pattern = pattern.replace(mark, "(.+?)");
    const match = new RegExp(`^${pattern}$`).exec(sentence);
    if (match) return { form: index, days: match.slice(1) };
  }
  return null;
}

/** A shop address in the run's language: `localPath("/pagar")` → "/en/pagar" in English. */
const localPath = (path) => localePath(LOCALE, path);

/**
 * The page's address without its language, for comparing with a Spanish
 * address ("/pagar"): "/en/pagar" → "/pagar" in an English run. An address in
 * the other language than the run's is returned marked, so it never matches.
 */
function plainPath(url) {
  const { pathname } = new URL(url);
  const { locale, path } = splitLocale(pathname);
  return locale === LOCALE ? path : `(${locale}) ${pathname}`;
}

/** Every plain string of a message object. */
const strings = (value) =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(strings)
      : [];

/** The Spanish words of the shell and the shared pieces that English does not share. */
const SPANISH_SHELL = (() => {
  const english = new Set([...strings(SHELL_WORDS.en), ...strings(SHARED_WORDS.en)]);
  return [...new Set([...strings(SHELL_WORDS.es), ...strings(SHARED_WORDS.es)])].filter(
    (word) => word.length >= 4 && !english.has(word),
  );
})();

/**
 * In an English run: the page is marked English (`<html lang="en">`), and its
 * frame (the language offer when drawn, the header and the footer) shows no Spanish word
 * of the shell. Throws, naming what it found. Nothing in a Spanish run.
 */
async function checkShellLanguage(page) {
  if (LOCALE !== "en") return;
  const lang = await page.locator("html").getAttribute("lang");
  const frame = [
    // The offer above the header is drawn only for a browser that prefers the other language.
    (await page.getByTestId("language-offer").count())
      ? await text(page.getByTestId("language-offer"))
      : "",
    await text(page.getByRole("banner")).catch(() => ""),
    await text(page.getByRole("contentinfo")).catch(() => ""),
  ].join(" ");
  const spanish = SPANISH_SHELL.filter((word) => frame.includes(word));
  if (lang !== "en" || spanish.length > 0) {
    throw new Error(
      `${new URL(page.url()).pathname}: lang="${lang}", Spanish shell words: ${spanish.join(" | ")}`,
    );
  }
}

/** Opens a shop page at its address in the run's language. */
async function open(page, path, waitUntil = "networkidle") {
  const response = await page.goto(BASE + localPath(path), { waitUntil });
  await checkShellLanguage(page);
  return response;
}

/** The header's account links (cart, orders, account) as one line. */
const accountNav = async (page) =>
  text(page.getByRole("navigation", { name: shellWords.header.accountNav }));

/** The cart link in the header, as one line («Carrito 2»). */
const cartBadge = async (page) =>
  text(
    link(
      page.getByRole("navigation", { name: shellWords.header.accountNav }),
      shellWords.header.cart,
    ),
  );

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
  await page.goto(BASE + localPath(path), { waitUntil: "load" });
  await hydrated(page);
  await checkShellLanguage(page);
}

/** The departments of the header's category menu. */
const categoryMenu = (page) =>
  page
    .getByRole("banner")
    .getByRole("navigation", { name: shellWords.header.departments })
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
  link(page.getByRole("contentinfo"), shellWords.footer.help.complaint).getAttribute("href");

/** How many level-1 headings named exactly `title` the page has (a T14 page's title is its h1). */
const titleHeadings = (page, title) =>
  page.getByRole("heading", { level: 1, name: title, exact: true }).count();

/**
 * A full-page screenshot of a shop page as it reads from the top. A capture
 * of the whole page draws the sticky header where the page is scrolled to,
 * not at the top (a scrolled order page showed its title above an empty
 * header row), so this goes back to the top first and waits until the
 * header sits in its place.
 */
async function shopShot(page, path) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .getByRole("banner")
    .first()
    .evaluate(
      (header) =>
        new Promise((resolve) => {
          const started = performance.now();
          const settled = () =>
            !header.hasAttribute("data-hidden") &&
            Math.abs(header.getBoundingClientRect().top - header.offsetTop) < 1;
          const wait = () =>
            settled() || performance.now() - started > 2000
              ? requestAnimationFrame(() => resolve())
              : requestAnimationFrame(wait);
          wait();
        }),
    )
    .catch(() => undefined);
  await page.screenshot({ path, fullPage: true });
}

module.exports = {
  shopShot,
  titleHeadings,
  BASE,
  PASSWORD,
  LOCALE,
  shellWords,
  shopWord,
  daysOf,
  localPath,
  plainPath,
  checkShellLanguage,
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
