// Checks that an export made WITHOUT the story switch draws nothing at the
// story address of each phone app (SISTEMA.md §20.3): no story screen, no
// heading, no text. Run against the exports of `tools/dev/stack.sh native
// <lane>` made with EXPO_PUBLIC_YUNTERA_STORIES unset:
//
//   eval "$(tools/dev/stack.sh env <lane>)"
//   node tools/native-e2e/stories/off.cjs
//
// Exits 1 when any app draws something there.

const { chromium } = require("playwright");

const APPS = { shop: 10, seller: 11, driver: 12, warehouse: 13 };
const urlOf = (app) =>
  process.env[`NATIVE_${app.toUpperCase()}_URL`] || `http://127.0.0.1:${3000 + APPS[app]}`;

async function main() {
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const app of Object.keys(APPS)) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.goto(`${urlOf(app)}/sistema-interno`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const stories = await page.getByTestId("story-screen").count();
      const text = (await page.locator("body").innerText()).trim();
      const empty = stories === 0 && text === "";
      if (!empty) failed += 1;
      console.log(
        `${empty ? "ok  " : "FAIL"} ${app}: story screens ${stories}, words on the page ${JSON.stringify(text.slice(0, 80))}`,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
