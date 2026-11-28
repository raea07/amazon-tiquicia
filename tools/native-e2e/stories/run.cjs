// The measurements of SISTEMA.md §17 and §20.3 on the story screens of the
// four phone apps (src/app/sistema-interno.tsx), through their web exports
// made with the story switch on:
//
//   EXPO_PUBLIC_YUNTERA_STORIES=1 tools/dev/stack.sh native <lane>
//   eval "$(tools/dev/stack.sh env <lane>)"
//   node tools/native-e2e/stories/run.cjs [shop|seller|driver|warehouse …]
//
// For each app, at 390 and 320 px, light and dark, normal and 200 % text,
// in Spanish and in English (`?idioma=en`):
// - axe-core finds 0 violations;
// - the page does not scroll sideways;
// - no control is under 48 px high or wide (the driver's 56 and 64 px
//   actions at least 56 and 64 high);
// - no word is broken inside the word, unless it is longer than its whole line;
// - no time, amount or quantity (text joined by U+00A0 or U+202F, as the
//   core helpers write it) is split over two lines;
// - the loading button is as wide as the same button at rest (§5.1, «width
//   unchanged»; testIDs story-save and story-save-loading).
// At 390 px and normal text, in both schemes and both languages, the Tab key
// also walks every control of the page: each one that takes focus must draw
// the 3 px solid focus ring of §2.3.
//
// 200 % text: the phone's text size cannot be set in a browser, and the web
// export writes every size in px, so each element's font size and line
// height are doubled in place (the emulation of the reference pages, §17).
//
// It writes one JSON file (NATIVE_SHOTS/stories/result.json, or the path in
// STORIES_RESULT), a screenshot of every story screen at 390 px in light and
// dark at normal text, and exits 1 on any failure. Kept out of journeys/ so
// the journey runner does not take it for a journey.

const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");
const { chromium } = require("playwright");

const APPS = ["shop", "seller", "driver", "warehouse"];
const PORT_OFFSET = { shop: 10, seller: 11, driver: 12, warehouse: 13 };
const urlOf = (app) =>
  process.env[`NATIVE_${app.toUpperCase()}_URL`] || `http://127.0.0.1:${3000 + PORT_OFFSET[app]}`;

const SHOTS = process.env.NATIVE_SHOTS || join(__dirname, "..", "screenshots");
const RESULT = process.env.STORIES_RESULT || join(SHOTS, "stories", "result.json");
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const WIDTHS = [390, 320];
const SCHEMES = ["light", "dark"];
const TEXT = [1, 2];
const LOCALES = ["es", "en"];
/** Tab presses at most, to walk the page once (the shop story has about 90 controls). */
const MAX_TABS = 400;

/**
 * Presses Tab through the page and reads the outline of every element that
 * takes focus. Stops when focus comes back to an element already seen.
 */
async function walkFocus(page) {
  const seen = new Set();
  const missing = [];
  let reached = 0;
  for (let i = 0; i < MAX_TABS; i += 1) {
    await page.keyboard.press("Tab");
    const now = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (!el.dataset.focusWalk) el.dataset.focusWalk = String(Math.random()).slice(2);
      const style = getComputedStyle(el);
      return {
        key: el.dataset.focusWalk,
        what: `${el.getAttribute("role") || el.tagName.toLowerCase()} «${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 50)}»`,
        width: Number.parseFloat(style.outlineWidth),
        style: style.outlineStyle,
      };
    });
    if (!now) continue;
    if (seen.has(now.key)) break;
    seen.add(now.key);
    reached += 1;
    if (!(now.style === "solid" && now.width >= 3)) {
      missing.push(`${now.what} has outline ${now.style} ${now.width}px`);
    }
  }
  return { reached, missing };
}

/** Doubles every element's font size and line height (200 % text), once. */
function doubleText() {
  const all = [...document.querySelectorAll("body *")];
  const sizes = all.map((el) => {
    const style = getComputedStyle(el);
    return [el, Number.parseFloat(style.fontSize), Number.parseFloat(style.lineHeight)];
  });
  for (const [el, size, line] of sizes) {
    if (Number.isFinite(size)) el.style.setProperty("font-size", `${size * 2}px`);
    if (Number.isFinite(line)) el.style.setProperty("line-height", `${line * 2}px`);
  }
}

/** Everything measured inside the page (runs in the browser). */
function measure({ app, width }) {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  };
  const describe = (el) =>
    `${el.getAttribute("role") || el.tagName.toLowerCase()} «${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 50)}»`;

  // Sideways scroll: the document, and the story's own scrolling view.
  const story = document.querySelector('[data-testid="story-screen"]');
  const sideways = [];
  // Against the context's width: on a mobile context innerWidth grows with a wide page.
  const docOver = document.documentElement.scrollWidth - width;
  if (docOver > 0) sideways.push(`document scrolls ${docOver} px sideways`);
  if (story && story.scrollWidth - story.clientWidth > 1) {
    sideways.push(`story screen scrolls ${story.scrollWidth - story.clientWidth} px sideways`);
  }

  // Targets.
  const small = [];
  let checked = 0;
  const controls = document.querySelectorAll(
    'button, a[href], input, textarea, select, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="radio"]',
  );
  for (const el of controls) {
    if (!visible(el)) continue;
    checked += 1;
    const r = el.getBoundingClientRect();
    const size = el.getAttribute("data-size");
    const high = size === "driverFixed" ? 64 : size === "driver" || size === "lg" ? 56 : 48;
    if (r.height + 0.5 < high || r.width + 0.5 < 48) {
      small.push(
        `${describe(el)} is ${Math.round(r.width)}×${Math.round(r.height)}, needs ${high} high and 48 wide`,
      );
    }
  }

  // Words broken inside the word, and times, amounts and quantities split.
  const lineCount = (rects) => {
    const tops = [];
    for (const rect of rects) {
      if (rect.width < 1 || rect.height < 1) continue;
      if (!tops.some((top) => Math.abs(top - rect.top) < rect.height / 2)) tops.push(rect.top);
    }
    return tops.length;
  };
  // The width of some words on one line, in the font of `el`.
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0";
  document.body.appendChild(probe);
  const naturalWidth = (el, words) => {
    const style = getComputedStyle(el);
    for (const prop of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing"]) {
      probe.style[prop] = style[prop];
    }
    probe.style.fontVariantNumeric = style.fontVariantNumeric;
    probe.textContent = words;
    return probe.getBoundingClientRect().width;
  };
  const broken = [];
  const split = [];
  const longer = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !visible(parent)) continue;
    // The 1 px words a screen reader hears before a station (`.sr`).
    if (parent.getBoundingClientRect().width < 4) continue;
    const text = node.textContent;
    const box = parent.getBoundingClientRect().width;
    // A word: letters between spaces and written hyphens (a line may end after
    // a hyphen that is written, as in «YT-000000»; no hyphen is ever added).
    for (const match of text.matchAll(/[^\s\-\u2010]+/g)) {
      const word = match[0];
      // A run joined by U+00A0 or U+202F is checked below as a value.
      if (/[\u00a0\u202f]/.test(word)) continue;
      range.setStart(node, match.index);
      range.setEnd(node, match.index + word.length);
      // Allowed only when the word is longer than its whole line (§3 rules 6 and 7).
      if (lineCount(range.getClientRects()) > 1 && naturalWidth(parent, word) <= box) {
        broken.push(`«${word}» in ${describe(parent)}`);
      }
    }
    // A run joined by U+00A0 or U+202F that the regular-space split above may have cut.
    for (const match of text.matchAll(/\S*[  ]\S*/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      if (lineCount(range.getClientRects()) > 1) {
        const item = `«${match[0]}» in ${describe(parent)}`;
        // A value longer than its whole line cannot stay on one: reported apart.
        if (naturalWidth(parent, match[0]) > box) longer.push(item);
        else if (!split.includes(item)) split.push(item);
      }
    }
  }
  probe.remove();
  return { app, sideways, small, checked, broken, split, longer };
}

async function runOne(browser, app, width, scheme, text, locale) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    deviceScaleFactor: 1,
    colorScheme: scheme,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  const where = `${urlOf(app)}/sistema-interno?apariencia=${scheme === "dark" ? "oscuro" : "claro"}&idioma=${locale}`;
  await page.goto(where, { waitUntil: "networkidle" });
  const found = await page
    .getByTestId("story-screen")
    .first()
    .waitFor({ timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  const row = { app, width, scheme, text: `${text * 100}%`, locale, url: where };
  if (!found) {
    await context.close();
    return {
      ...row,
      failures: [
        `the story screen did not draw (switch off, or the export is old) ${errors.join(" ")}`,
      ],
    };
  }
  await page.evaluate(() => document.fonts.ready);
  if (text === 2) {
    await page.evaluate(doubleText);
    await page.waitForTimeout(150);
  }
  if (width === 390 && text === 1) {
    mkdirSync(join(SHOTS, "stories"), { recursive: true });
    // The story scrolls inside its own view: the window is made as tall as
    // the story for the picture, then put back.
    const tall = await page.evaluate(
      () => document.querySelector('[data-testid="story-screen"]').scrollHeight,
    );
    await page.setViewportSize({ width, height: tall });
    await page.waitForTimeout(300);
    await page.screenshot({
      path: join(SHOTS, "stories", `story-${app}-${scheme}-${locale}-390.png`),
    });
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(300);
  }
  const measured = await page.evaluate(measure, { app, width: page.viewportSize().width });
  // §5.1: loading keeps the width of the button at rest.
  const widths = await page.evaluate(() =>
    ["story-save", "story-save-loading"].map(
      (id) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().width ?? 0,
    ),
  );
  const loadingWidth =
    widths[0] > 0 && Math.abs(widths[0] - widths[1]) <= 0.5
      ? []
      : [`loading button is ${widths[1]} px wide, the same button at rest ${widths[0]} px`];
  const focus =
    width === 390 && text === 1 ? await walkFocus(page) : { reached: null, missing: [] };
  await page.addScriptTag({ content: AXE });
  const axe = await page.evaluate(async () => {
    // axe is the global the script tag above set.
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      first: v.nodes[0]?.target?.join(" "),
      help: v.help,
    }));
  });
  await context.close();
  const failures = [
    ...errors.map((e) => `page error: ${e}`),
    ...axe.map((v) => `axe ${v.id} (${v.impact}, ${v.nodes} nodes, first ${v.first}): ${v.help}`),
    ...measured.sideways,
    ...measured.small.map((s) => `target: ${s}`),
    ...measured.broken.map((s) => `word broken: ${s}`),
    ...measured.split.map((s) => `time, amount or quantity split: ${s}`),
    ...loadingWidth,
    ...focus.missing.map((s) => `no focus ring: ${s}`),
  ];
  return {
    ...row,
    axeViolations: axe.length,
    sideways: measured.sideways.length,
    controlsChecked: measured.checked,
    smallTargets: measured.small.length,
    brokenWords: measured.broken.length,
    splitValues: measured.split.length,
    valuesLongerThanTheirLine: measured.longer,
    buttonWidthAtRestAndLoading: widths,
    focusReached: focus.reached,
    focusWithoutRing: focus.missing.length,
    failures,
  };
}

async function main() {
  const wanted = process.argv.slice(2).filter((a) => APPS.includes(a));
  const apps = wanted.length > 0 ? wanted : APPS;
  const browser = await chromium.launch();
  const rows = [];
  try {
    for (const app of apps) {
      for (const width of WIDTHS) {
        for (const scheme of SCHEMES) {
          for (const text of TEXT) {
            for (const locale of LOCALES) {
              const row = await runOne(browser, app, width, scheme, text, locale);
              rows.push(row);
              const mark = row.failures.length === 0 ? "ok  " : "FAIL";
              const tabs = row.focusReached === null ? "" : ` (Tab reached ${row.focusReached})`;
              console.log(`${mark} ${app} ${width}px ${scheme} ${row.text} ${locale}${tabs}`);
              for (const failure of row.failures) console.log(`       ${failure}`);
            }
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
  const failed = rows.filter((r) => r.failures.length > 0).length;
  const result = { ranAt: new Date().toISOString(), runs: rows.length, failed, rows };
  mkdirSync(dirname(RESULT), { recursive: true });
  writeFileSync(RESULT, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`\n${rows.length} runs, ${failed} failed. Result: ${RESULT}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
