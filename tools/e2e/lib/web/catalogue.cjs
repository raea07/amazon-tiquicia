// Screen steps of the shop (apps/web) for the catalogue pages: home, search and category lists, the product
// page, a shop's page, the zone chooser and the report form.
// Split out of tools/e2e/lib/web.cjs without a change of behaviour, so each
// page group of the rebuild edits only its own area's file; web.cjs
// re-exports every area (rule 20.5.4 of docs/brand/system/SISTEMA.md).
//
// How things are found (rule 20.5.1): by role and accessible name, by
// [name=…] for a form field, or by data-testid. Never by a CSS class, never
// by a text match on a container (kit.withValue matches a data value only).

const { settledText } = require("../settle.cjs");
const kit = require("../kit.cjs");
const {
  text,
  main,
  field,
  button,
  link,
  testid,
  withValue,
  mainText,
  hydrated,
} = require("../kit.cjs");
const { open, plainPath, LOCALE, shellWords } = require("./shell.cjs");

// The catalogue's words in the run's language (SISTEMA.md §19.5), read from
// the same module the shop uses (packages/i18n/src/web/catalogue), by path as
// shell.cjs reads the shell's (no run-time import in those files).
const I18N = `${__dirname}/../../../../packages/i18n/src`;
const CATALOGUE_WORDS = {
  es: require(`${I18N}/web/catalogue/es.ts`).es,
  en: require(`${I18N}/web/catalogue/en.ts`).en,
};
/** The catalogue's words in the run's language: `words.product.addToCart`. */
const words = CATALOGUE_WORDS[LOCALE];

/** A literal piece of text as a regular expression. */
const literal = (value) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

/** What the home page shows first: its title, main heading and how many product cards. */
async function homeSummary(page) {
  return {
    title: await page.title(),
    heading: await page.getByRole("heading", { level: 1 }).first().innerText(),
    cards: await page.getByRole("article").count(),
  };
}

/** The names of the product cards on the page, in order. */
const cardTitles = (page) =>
  page.getByRole("article").getByRole("heading", { level: 3 }).allInnerTexts();

const buyBox = (page) => page.getByRole("complementary", { name: words.product.buy });

/** The product page's heading, its buy box and how many other offers and reviews it lists. */
async function productSummary(page) {
  return {
    heading: await page.getByRole("heading", { level: 1 }).innerText(),
    buyBox: await text(buyBox(page)),
    otherOffers: await page
      .getByRole("region", { name: words.product.offersTitle })
      .getByRole("listitem")
      .count(),
    reviews: await page
      .getByRole("region", { name: words.product.reviewsTitle })
      .getByRole("listitem")
      .count(),
  };
}

/** Puts the product of the buy box in the cart (with a quantity, if given) and waits for the confirmation. */
async function addToCart(page, { quantity } = {}) {
  const box = buyBox(page);
  if (quantity) await field(box, "quantity").selectOption(String(quantity));
  await button(box, words.product.addToCart, true).click();
  await settledText(box.getByRole("status"), literal(words.product.added), {
    what: "the buy box",
  });
}

/** The arrival date the product page's buy box gives now (opens the page, waits for the date). */
async function productArrival(page, slug) {
  await open(page, `/p/${slug}`, "load");
  const date = testid(buyBox(page), "offer-arrival").first();
  await date.waitFor({ timeout: 30_000 });
  return text(date);
}

/** The names of the product cards in main. */
const resultTitles = (page) =>
  main(page).getByRole("article").getByRole("heading", { level: 3 }).allInnerTexts();

/** The links to sub-categories a category page lists. */
const subCategories = (page) =>
  main(page)
    .getByRole("navigation", { name: words.list.subcategories })
    .getByRole("link")
    .allInnerTexts();

/** The options of the brand filter. */
const brandOptions = (page) => field(page, "marca").locator("option").allInnerTexts();

/** Chooses a brand in the filter (by its label) and applies it. */
async function filterByBrand(page, label) {
  // Under 900 px the filters wait behind «Filtrar y ordenar»: open them first.
  if (!(await field(page, "marca").isVisible())) {
    await main(page)
      .getByRole("link", { name: literal(words.list.openFilters(0)) })
      .first()
      .click();
  }
  await field(page, "marca").selectOption({ label });
  await button(main(page), words.list.apply).click();
}

/** The brand the filter has chosen (its value). */
const chosenBrand = (page) => field(page, "marca").inputValue();

/** What the list says it shows for the chosen brand («Mostrando 5 productos de Volcán»). */
const brandFilterSummary = (page) => text(testid(page, "brand-filter-summary").first());

/** The reviews section of the product page, as one line. */
const reviewsSection = (page) =>
  text(page.getByRole("region", { name: words.product.reviewsTitle }));

/**
 * The product page's rating link (to the reviews), found by its written
 * rating («4,5 de 5»), and the star drawing inside it: whether the drawing
 * is hidden from assistive technology, its drawn score and its width.
 */
const productRatingStars = async (page) => {
  const [before, after] = shellWords.card.ratingValue("\u0000").split("\u0000");
  const name = new RegExp(`^${literal(before).source}[0-9.,]+${literal(after).source}`);
  const rating = main(page).getByRole("link", { name }).first();
  // The drawing's own svg, a child of the link (its filled share is an inner svg).
  const drawings = rating.locator(":scope > svg");
  const stars = drawings.first();
  return {
    name: await text(rating),
    count: await drawings.count(),
    hidden: await stars.getAttribute("aria-hidden"),
    score: Number(await stars.getAttribute("data-score")),
    width: (await stars.boundingBox())?.width ?? 0,
  };
};

/** The first product card that shows `name` (a product name from the seed), as one line. */
const resultCard = (page, name) => text(withValue(main(page).getByRole("article"), name).first());

/** Fills the report form and sends it. */
async function sendReport(page, { reason, details, email }) {
  await main(page).locator(`input[name="reason"][value="${reason}"]`).check();
  await field(main(page), "details", "textarea").fill(details);
  await field(main(page), "email").fill(email);
  await button(main(page), words.report.send).click();
}

/** The report form's reason, as chosen (the value of the chosen row, "" when none). */
const reportReason = (page) =>
  main(page)
    .locator('input[name="reason"]:checked')
    .first()
    .inputValue()
    .catch(() => "");

/** From a product page, «Reportar un problema», and waits for the form. */
async function openReport(page) {
  await link(main(page), words.product.report).click();
  await page.waitForURL((u) => plainPath(u) === "/reportar");
  await field(main(page), "reason", "input").waitFor();
}

/** From a product page, the link to choose the delivery zone; waits for /zona. */
async function openZoneChooser(page) {
  // The buy box's «Elija su zona para confirmar la fecha», or the zone notice's «Elegir otra zona».
  await main(page)
    .getByRole("link", { name: words.product.chooseZone })
    .or(main(page).getByRole("link", { name: shellWords.zone.action }))
    .first()
    .click();
  await page.waitForURL((u) => plainPath(u) === "/zona");
  await hydrated(page);
}

/**
 * Chooses province, canton and district on /zona: in each, the first that is
 * served (the second one in the third list, so the district is not the one
 * the page assumed).
 */
async function chooseOtherDistrict(page) {
  for (let i = 0; i < 3; i++) {
    const select = main(page).locator("select").nth(i);
    await select.waitFor();
    const options = await select.locator("option").allTextContents();
    const usable = options
      .map((option, index) => ({ option, index }))
      .filter(({ option, index }) => index > 0 && !option.includes("aún no"));
    await select.selectOption({ index: ((i === 2 && usable[1]) || usable[0]).index });
  }
}

/** «Usar esta zona». */
const useZone = (page) => button(main(page), words.zone.save).click();

const ZONE_UPDATING = words.zone.updating.replace(/…$/, "");

/** Waits for the notice that the date and price are being updated for the zone. */
const waitForZoneUpdating = (page, timeout) =>
  kit.findMessage(main(page), ZONE_UPDATING, { roles: "status", timeout });

/** Waits for that notice to go. */
async function waitForZoneUpdated(page, timeout = 15000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const all = await main(page).getByRole("status").allInnerTexts();
    if (!all.some((t) => t.includes(ZONE_UPDATING))) return;
    if (Date.now() >= deadline) throw new Error(`the zone notice did not go within ${timeout} ms`);
    await page.waitForTimeout(200);
  }
}

/** Waits until the product page shows its delivery price; tells whether it still asks for a zone. */
async function zoneApplied(page) {
  // «Envío ₡» / «Shipping ₡»: the shipping sentence with its amount.
  await settledText(main(page), literal(words.product.shipping("₡").replace(/\.$/, "")), {
    what: "the product page",
  });
  return !(await mainText(page)).includes(words.product.chooseZone);
}

/** How many values the page marks as being updated. */
const busyValues = (page) => main(page).locator('[aria-busy="true"]').count();

const otherOffers = (page) => page.getByRole("region", { name: words.product.offersTitle });

/** The other offers of a product page, as one line. */
const otherOffersText = (page) => text(otherOffers(page));

/** A shop's arrival date on the product page, wherever the page lists that shop's offer (data). */
const shopOfferArrival = (page, shop) =>
  text(
    testid(
      withValue(buyBox(page).or(otherOffers(page).getByRole("listitem")), shop).first(),
      "offer-arrival",
    ).first(),
  );

const aboutShop = (page) => page.getByRole("region", { name: words.shop.about });

/** A shop's public page: its description, how many bold marks it renders, whether its logo loaded and what it sells. */
async function shopPage(page) {
  return {
    about: await text(aboutShop(page)),
    bold: await aboutShop(page).locator("b").count(),
    logoLoaded: await main(page)
      .locator("header img")
      .first()
      .evaluate((img) => img.complete && img.naturalWidth > 0),
    products: await text(main(page).getByRole("region", { name: words.shop.products })),
  };
}

/** A shop's offer among the other offers (data): how many logos it shows. */
const offerLogos = (page, shop) =>
  withValue(otherOffers(page).getByRole("listitem"), shop).first().locator("img").count();

/** Follows a shop's link from its offer and waits for the shop's page. */
async function openShopFromOffer(page, shop, slug) {
  await link(withValue(otherOffers(page).getByRole("listitem"), shop).first(), shop).click();
  await page.waitForURL((u) => plainPath(u) === `/tienda/${slug}`);
}

const galleryOf = (page) =>
  main(page)
    .getByRole("region", { name: words.product.gallery.label("").trim() })
    .first();

/** Alternative texts of the gallery's photos, in order, and whether each loaded. */
const galleryPhotos = (page) =>
  galleryOf(page)
    .locator("li img")
    .evaluateAll((imgs) =>
      imgs.map((img) => ({
        alt: img.alt,
        loaded: img.complete && img.naturalWidth > 0,
        src: img.currentSrc || img.src,
        srcset: img.srcset,
        fetchpriority: img.getAttribute("fetchpriority"),
        loading: img.getAttribute("loading"),
      })),
    );

/** Waits for the gallery's counter to say this («Foto 2 de 2»). */
const waitForGalleryAt = (page, words) =>
  settledText(galleryOf(page).locator("[aria-live]"), (t) => t.includes(words), {
    what: "the gallery's counter",
  });

/** Moves the gallery one photo on with the keyboard's right arrow. */
async function nextPhotoByKeyboard(page) {
  await galleryOf(page).getByRole("list").first().focus();
  await page.keyboard.press("ArrowRight");
}

/** Chooses a photo by its thumbnail («Ver foto n»). */
const showPhoto = (page, n) =>
  button(main(page), words.product.gallery.show(n, "").replace(/:\s*$/, "")).click();

/** The address of a search result's picture (the result by its title, data). */
const resultPictureSrc = (page, title) =>
  withValue(main(page).getByRole("article"), title)
    .locator("img")
    .first()
    .evaluate((img) => img.currentSrc || img.src)
    .catch(() => "");

/** Opens a category page. */
const openCategory = (page, slug) => open(page, `/c/${slug}`);

const breadcrumb = (page) =>
  page.getByRole("navigation", { name: shellWords.breadcrumb.label, exact: true });

/** The breadcrumb's «Inicio» (for its size). */
const breadcrumbHome = (page) => link(breadcrumb(page), shellWords.breadcrumb.home);

/** The breadcrumb's second link, the parent category (for its size). */
const breadcrumbParent = (page) => breadcrumb(page).getByRole("link").nth(1);

/** The breadcrumb's list (for the height of its line). */
const breadcrumbLine = (page) => breadcrumb(page).getByRole("list").first();

module.exports = {
  catalogueWords: words,
  homeSummary,
  cardTitles,
  buyBox,
  productSummary,
  addToCart,
  productArrival,
  resultTitles,
  subCategories,
  brandOptions,
  filterByBrand,
  chosenBrand,
  brandFilterSummary,
  reviewsSection,
  productRatingStars,
  resultCard,
  sendReport,
  reportReason,
  openReport,
  openZoneChooser,
  chooseOtherDistrict,
  useZone,
  waitForZoneUpdating,
  waitForZoneUpdated,
  zoneApplied,
  busyValues,
  otherOffersText,
  shopOfferArrival,
  shopPage,
  offerLogos,
  openShopFromOffer,
  galleryPhotos,
  waitForGalleryAt,
  nextPhotoByKeyboard,
  showPhoto,
  resultPictureSrc,
  openCategory,
  breadcrumbHome,
  breadcrumbParent,
  breadcrumbLine,
};
