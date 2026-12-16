// Screen steps of the shop's frame in both languages, for the language
// journey: the language offer and links, the delivery strip, the open and
// closed header, the delivery code. Unlike the other area files these take
// the words to look for as arguments, because one journey reads the shop in
// Spanish and in English in the same run.

const { settledText } = require("../settle.cjs");
const { text, testid } = require("../kit.cjs");

/** The page's <html lang>. */
const pageLang = (page) => page.locator("html").getAttribute("lang");

/** Whether the one-line offer of the other language is drawn and visible above the header. */
const offerVisible = (page) =>
  page
    .getByTestId("language-offer")
    .isVisible()
    .catch(() => false);

/** How many offers above the header the page has (drawn or hidden). */
const offerCount = (page) => page.getByTestId("language-offer").count();

/** The offer's link, its words, and following it. */
const offerLink = (page) => page.getByTestId("language-offer").getByRole("link");
const offerText = (page) => text(offerLink(page));
const followOffer = (page) => offerLink(page).click();

/** The footer's link to the other language (always drawn). */
const footerLanguageLink = (page) => page.getByRole("contentinfo").getByTestId("language-footer");
const footerLanguageLinks = (page) => footerLanguageLink(page).count();
const followFooterLanguage = (page) => footerLanguageLink(page).click();

/** The header's text and its height in px. */
const bannerText = (page) => text(page.getByRole("banner"));
const bannerHeight = async (page) => (await page.getByRole("banner").boundingBox())?.height ?? 999;

/** The delivery strip: its sentence, whether it links `zoneLink`, whether it is visible. */
const stripSentence = (page) => text(page.getByTestId("delivery-strip").first());
const stripLinks = (page, zoneLink) =>
  page.getByTestId("delivery-strip").first().getByRole("link", { name: zoneLink }).count();
const stripVisible = (page) =>
  page
    .getByTestId("delivery-strip")
    .first()
    .isVisible()
    .catch(() => false);

/** How many of the links named `names` the header has. */
async function bannerLinks(page, names) {
  let found = 0;
  for (const name of names)
    found += await page.getByRole("banner").getByRole("link", { name }).count();
  return found;
}

/** How many search forms the page has in the accessibility tree. */
const searchForms = (page) => page.getByRole("search").count();

/** Follows the closed header's first link (back to the shop) and waits for the search form. */
async function leaveClosedHeader(page) {
  await page.getByRole("banner").getByRole("link").first().click();
  await page.waitForURL((u) => new URL(u).pathname === "/");
  await page
    .getByRole("search")
    .first()
    .waitFor({ timeout: 10_000 })
    .catch(() => undefined);
}

/**
 * Presses Tab `stops` times from the top of the page and counts the focused
 * controls whose own centre is covered by something else (a sticky header).
 */
async function focusHiddenCount(page, stops) {
  let hidden = 0;
  for (let i = 0; i < stops; i += 1) {
    await page.keyboard.press("Tab");
    hidden += await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return 0;
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return 0;
      const y = box.top + box.height / 2;
      if (y < 0 || y > innerHeight) return 0;
      const hit = document.elementFromPoint(box.left + box.width / 2, y);
      return hit && (hit === el || el.contains(hit)) ? 0 : 1;
    });
  }
  return hidden;
}

/**
 * Presses Tab from the top of the page through every stop, round to the top
 * and through again (at most `limit` presses), and lists the focused controls
 * that are covered: none of the boxes they are drawn in shows the control
 * itself at its centre (something sits over it, or it is off the screen).
 * Controls drawn with no size (visually hidden until focused) are skipped.
 * Returns { stops, rounds, covered: ["A «Read this page in English» at y 0", …] }.
 */
async function focusCoveredRounds(page, limit = 400) {
  const covered = [];
  let first = null;
  let rounds = 0;
  let stops = 0;
  while (stops < limit && rounds < 2) {
    await page.keyboard.press("Tab");
    stops += 1;
    const seen = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      const name = `${el.tagName} «${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}»`;
      const id = `${name} ${el.getAttribute("href") ?? el.getAttribute("name") ?? ""}`;
      const boxes = [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      if (boxes.length === 0) return { id, covered: null };
      const shows = boxes.some((r) => {
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit && (hit === el || el.contains(hit)));
      });
      return { id, covered: shows ? null : `${name} at y ${Math.round(boxes[0].top)}` };
    });
    if (!seen) continue;
    if (first === null) first = seen.id;
    else if (seen.id === first) rounds += 1;
    if (seen.covered) covered.push(seen.covered);
  }
  return { stops, rounds, covered };
}

/** Follows the account page's language choice named `name` (data-testid language-choice). */
const chooseAccountLanguage = (page, name) =>
  page.getByTestId("language-choice").getByRole("link", { name }).click();

/** The order page's delivery code block: how many there are, and its text. */
const deliveryCodeBlocks = (page) => page.getByTestId("delivery-code").count();
async function deliveryCodeText(page) {
  await testid(page, "delivery-code").waitFor();
  return text(testid(page, "delivery-code"));
}

/** Everything the page shows, as one line. */
const bodyText = (page) => text(page.locator("body"));

/** Adds the product to the cart from its buy box, with the product page's words (`product`). */
async function addToCartWith(page, product) {
  const box = page.getByRole("complementary", { name: product.buy });
  await box.getByRole("button", { name: product.addToCart, exact: true }).click();
  const added = new RegExp(product.added.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  await settledText(box.getByRole("status"), added, { what: "the buy box" });
}

/** Waits until the page's main shows `words`. */
const waitForMain = (page, words) =>
  settledText(page.locator("main"), (shown) => shown.includes(words), { what: "the page" });

/**
 * The browser's own text size at 200 % (its default font from 16 to 32 px,
 * as a person sets it in the browser's settings; §17), for this page and
 * the pages it goes to next. Chromium only (a DevTools session).
 */
async function largeText(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
}

/** The body's computed font size in px (32 once largeText is on). */
const bodyFontPx = (page) =>
  page.locator("body").evaluate((body) => Number.parseFloat(getComputedStyle(body).fontSize));

// The words of next-kit's account pieces in both languages (decision 86).
// No run-time import in these files, so plain Node loads them as they are.
const KIT = `${__dirname}/../../../../packages/i18n/src/shared/kit`;
const KIT_WORDS = { es: require(`${KIT}/es.ts`).es, en: require(`${KIT}/en.ts`).en };

/** Every sentence a words object can say, its functions called with sample values. */
const said = (value) =>
  typeof value === "string"
    ? [value]
    : typeof value === "function"
      ? [[1], [8], ["X", "X", "X"]].flatMap((args) => {
          try {
            const out = value(...args);
            return typeof out === "string" ? [out] : [];
          } catch {
            return [];
          }
        })
      : Array.isArray(value)
        ? value.flatMap(said)
        : value && typeof value === "object"
          ? Object.values(value).flatMap(said)
          : [];
const wordsOf = (sentence) => sentence.match(/\p{L}+/gu) ?? [];

// Every English word the shop itself writes: the Costa Rican words its English
// keeps on purpose («Directions (señas)», SISTEMA §19.3) are not Spanish left behind.
const I18N_WEB = `${__dirname}/../../../../packages/i18n/src/web`;
const SHOP_ENGLISH = [
  ...["account", "catalogue", "orders", "purchase", "shell"].map(
    (area) => require(`${I18N_WEB}/${area}/en.ts`).en,
  ),
  require(`${__dirname}/../../../../packages/i18n/src/shared/en.ts`).en,
];

/**
 * The Spanish interface words of next-kit's account pieces that English never
 * uses: every word of four letters or more of the Spanish sentences that no
 * English sentence of the kit or the shop has («Restablecer», «contraseña»,
 * «Enviarme», «Elija»…).
 */
const KIT_SPANISH_WORDS = (() => {
  const english = new Set([KIT_WORDS.en, ...SHOP_ENGLISH].flatMap(said).flatMap(wordsOf));
  return [...new Set(said(KIT_WORDS.es).flatMap(wordsOf))].filter(
    (word) => word.length >= 4 && !english.has(word) && word !== word.toUpperCase(),
  );
})();

/**
 * The Spanish interface words of the account pieces that `scope` (a locator)
 * shows or reads aloud: its visible text, and the labels, alternative texts
 * and placeholders of what it holds. Empty on an English page whose forms are
 * all English.
 */
async function kitSpanishWords(scope) {
  const shown = await scope.evaluate((root) => {
    const read = [root.innerText];
    for (const element of root.querySelectorAll("[aria-label], [alt], [placeholder], [title]")) {
      for (const name of ["aria-label", "alt", "placeholder", "title"]) {
        const value = element.getAttribute(name);
        if (value) read.push(value);
      }
    }
    return read.join(" ");
  });
  const present = new Set(wordsOf(shown));
  return KIT_SPANISH_WORDS.filter((word) => present.has(word));
}

/** Where the link named `name` inside `scope` goes (its href as written). */
const linkHref = (scope, name) =>
  scope.getByRole("link", { name, exact: true }).getAttribute("href");

/** How many elements inside `scope` say they are in another language than the page (`[lang]`). */
const otherLanguageParts = (scope) => scope.locator("[lang]").count();

module.exports = {
  largeText,
  bodyFontPx,
  KIT_WORDS,
  KIT_SPANISH_WORDS,
  kitSpanishWords,
  linkHref,
  otherLanguageParts,
  pageLang,
  offerVisible,
  offerCount,
  offerText,
  followOffer,
  footerLanguageLinks,
  followFooterLanguage,
  bannerText,
  bannerHeight,
  stripSentence,
  stripLinks,
  stripVisible,
  bannerLinks,
  searchForms,
  leaveClosedHeader,
  focusHiddenCount,
  focusCoveredRounds,
  chooseAccountLanguage,
  deliveryCodeBlocks,
  deliveryCodeText,
  bodyText,
  addToCartWith,
  waitForMain,
};
