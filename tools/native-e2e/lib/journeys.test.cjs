// Keeps rules 1 and 2 of tools/native-e2e/README.md (SISTEMA.md §20.5.4):
// a journey file holds the flow and the checks and finds no element itself
// (the helpers in lib/ do, by testID or by role), and nothing in the native
// journeys finds an element by a bare text match.
//
//   node --test tools/native-e2e/lib/journeys.test.cjs

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..");
const read = (dir) =>
  readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith(".cjs") && !f.endsWith(".test.cjs"))
    .map((f) => ({ file: `${dir}/${f}`, text: readFileSync(join(ROOT, dir, f), "utf8") }));

/** Playwright's own ways to find an element. */
const LOOKUP =
  /\.(?:getByRole|getByTestId|getByLabel|getByText|getByPlaceholder|getByAltText|getByTitle|locator|waitForSelector|\$\$?|\$\$?eval)\(/;
/** Finding by words: never in a journey, and in a helper only on an element already found. */
const TEXT_LOOKUP = /\bgetByText\(|text=|:has-text\(|:text\(|:text-is\(|:text-matches\(|xpath=/;
/**
 * Picking elements by their words with Playwright's filter, counted the way
 * tools/e2e/selectors.mjs counts it (`hasText` / `hasNotText`). The one
 * sanctioned use is the definition of screen.cjs `rowWith` (a row of a list,
 * told apart by a data value such as an e-mail or a code); `shows` and every
 * helper that reads a row go through it.
 */
const HAS_TEXT = /\bhasText\b|\bhasNotText\b/;
const SANCTIONED = /^const rowWith = \(/;
/**
 * What is left outside the sanctioned helper, in files whose owners move
 * them: lib/screen.cjs `notice` (1) and lib/seller.cjs (5). The number may
 * only go down; at 0 this becomes the same rule as for every other text
 * selector.
 */
const HAS_TEXT_CEILING = 6;

/** Lines that are code, with their numbers (comments left out). */
function codeLines(text) {
  return text
    .split("\n")
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => !/^\s*(\/\/|\*|\/\*)/.test(line));
}

/** What a line of code breaks, if anything. */
function offences(file, text, pattern) {
  return codeLines(text)
    .filter(({ line }) => pattern.test(line))
    .map(({ line, n }) => `${file}:${n}: ${line.trim().slice(0, 100)}`);
}

/** The hasText lines of a file, the sanctioned definition left out. */
const hasTextOffences = (file, text) =>
  codeLines(text)
    .filter(({ line }) => HAS_TEXT.test(line) && !SANCTIONED.test(line.trim()))
    .map(({ line, n }) => `${file}:${n}: ${line.trim().slice(0, 100)}`);

test("the guard finds what it looks for", () => {
  assert.equal(offences("x", `  await page.getByTestId("a").click();`, LOOKUP).length, 1);
  assert.equal(offences("x", `  await page.locator('[data-testid^="a"]');`, LOOKUP).length, 1);
  assert.equal(offences("x", `  await testIds(page, "a").click();`, LOOKUP).length, 0);
  assert.equal(offences("x", `  // page.getByTestId("a") in a comment`, LOOKUP).length, 0);
  assert.equal(offences("x", `  await page.getByText("hola").waitFor();`, TEXT_LOOKUP).length, 1);
  assert.equal(hasTextOffences("x", `  .filter({ hasText: "hola" })`).length, 1);
  assert.equal(hasTextOffences("x", `  .filter({ hasNotText: "hola" })`).length, 1);
  assert.equal(
    hasTextOffences("x", `const rowWith = (page, id, words) => x.filter({ hasText: words });`)
      .length,
    0,
  );
  assert.equal(hasTextOffences("x", `  // .filter({ hasText: "hola" }) in a comment`).length, 0);
});

test("journey files find no element themselves", () => {
  const found = read("journeys").flatMap(({ file, text }) => offences(file, text, LOOKUP));
  assert.deepEqual(found, [], "move these lookups into lib/<app>.cjs or lib/screen.cjs");
});

test("nothing finds an element by a bare text match", () => {
  const found = [...read("journeys"), ...read("lib")].flatMap(({ file, text }) =>
    offences(file, text, TEXT_LOOKUP),
  );
  assert.deepEqual(found, [], "find the element by testID or role, then check its words");
});

test("no element is picked by its words with filter({ hasText }) beyond the ceiling", () => {
  const found = [...read("journeys"), ...read("lib")].flatMap(({ file, text }) =>
    hasTextOffences(file, text),
  );
  assert.equal(
    found.filter((line) => line.startsWith("journeys/")).length,
    0,
    `a journey file picks an element by its words:\n${found.join("\n")}`,
  );
  assert.ok(
    found.length <= HAS_TEXT_CEILING,
    `${found.length} uses of hasText outside screen.cjs rowWith, more than ${HAS_TEXT_CEILING}: read the element by its testID, or a row through rowWith with a data value\n${found.join("\n")}`,
  );
});
