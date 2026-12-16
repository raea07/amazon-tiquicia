// The shop's account flows on its English pages (/en), whatever language the
// run reads the other journeys in: a new shopper signs up with e-mail
// confirmation on and confirms with the code; a wrong password is refused in
// English; after a right one the shop remembers the account's language in
// its HttpOnly cookie; a reset by e-mail link ends on /en/recuperar/nueva with
// a new password; the password is changed on the account page; and deleting
// the account lands on /en/cuenta-eliminada. At every step the page is marked
// English (`<html lang="en">`), its address keeps /en, and the form shows no
// Spanish interface word of the shared account pieces (packages/next-kit,
// words in packages/i18n/src/shared/kit).
//
// A journey drives the real app in a real browser against a freshly seeded
// database. It fails when a step does not arrive where it should, when the
// browser logs an error, or when any response is a 5xx.

// Every shop page of this journey is opened at its English address: the
// helpers read the run's language when they load, so it is set first.
process.env.E2E_LOCALE = "en";

const { chromium, request } = require("playwright");
const web = require("../lib/web.cjs");
const kit = require("../lib/kit.cjs");
const frame = require("../lib/web/frame.cjs");
const SHOTS = process.env.E2E_SHOTS || require("node:os").tmpdir();
const API = process.env.API_URL || "http://127.0.0.1:54321";
const KEY = process.env.API_KEY || "sb_publishable_local_development_only";
const log = (...a) => console.log(...a);
const check = (ok, what) => {
  if (!ok) throw new Error(`check failed: ${what}`);
};

async function api(method, path, data, token) {
  const ctx = await request.newContext();
  const r = await ctx.fetch(`${API}${path}`, {
    method,
    headers: {
      apikey: KEY,
      "x-supabase-api-version": "2024-01-01",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    data,
  });
  const body = r.status() === 204 ? null : await r.json().catch(() => null);
  await ctx.dispose();
  return { status: r.status(), body };
}

/** The latest e-mail of a kind sent to an address, from the stand-in's local mailbox. */
async function mail(to, kind) {
  const { status, body } = await api("GET", `/dev/mail?to=${encodeURIComponent(to)}&kind=${kind}`);
  check(status === 200, `an e-mail (${kind}) reached ${to}`);
  return body;
}

/** The e-mail link, on the address this journey's browser uses for the shop. */
const onBase = (link) => {
  const url = new URL(link);
  return `${web.BASE}${url.pathname}${url.search}`;
};

/** The access token inside a browser context's session cookie. */
async function accessTokenOf(context) {
  const cookie = (await context.cookies()).find((c) => /^sb-.*-auth-token$/.test(c.name));
  check(cookie, "the session cookie exists");
  const json = Buffer.from(cookie.value.replace(/^base64-/, ""), "base64url").toString("utf8");
  return JSON.parse(json).access_token;
}

/** The shop's remembered-language cookie (yt_idioma), if the browser holds one. */
const languageCookie = async (context) =>
  (await context.cookies()).find((c) => c.name === "yt_idioma");

const pathOf = (page) => new URL(page.url()).pathname;

/**
 * The three checks of every step: the page says it is English, its address
 * keeps /en, and main (the form and what it answered) holds no Spanish
 * interface word of the shared account pieces.
 */
async function english(page, what) {
  const lang = await frame.pageLang(page);
  const path = pathOf(page);
  const spanish = await frame.kitSpanishWords(kit.main(page));
  log(`${what}: ${path} lang=${lang} spanish=[${spanish.join(", ")}]`);
  check(lang === "en", `${what}: the page is marked English (lang="${lang}")`);
  check(path === "/en" || path.startsWith("/en/"), `${what}: the address keeps /en (${path})`);
  check(spanish.length === 0, `${what}: no Spanish interface word (${spanish.join(" | ")})`);
}

(async () => {
  // Confirmation on, and another e-mail allowed at once (the limit is shown in account-deletion).
  await api("POST", "/dev/settings", { confirm_email: "on", email_max_frequency_seconds: "0" });

  const browser = await chromium.launch();
  const errors = [];
  const watch = (page) => {
    page.on("console", (m) => {
      if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 200)));
    page.on("response", (r) => {
      if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  const phone = {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "en-US",
  };
  const newPage = async (options = phone) => {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    watch(page);
    return { context, page };
  };
  const words = (page) => kit.wordsOn(page).kit;

  const stamp = Date.now().toString().slice(-7);
  const email = `grace${stamp}@yuntera.example`;
  const first = "first-password-2026";
  const second = "second-password-2026";
  const third = "third-password-2026";

  // 1. Sign-up on /en/ingresar, with confirmation on: "check your email".
  const { context, page } = await newPage();
  await web.signUp(page, { email, name: "Grace Hopper", password: first, next: "/cuenta" });
  check(pathOf(page) === "/en/ingresar", `sign-up stays on /en/ingresar (${pathOf(page)})`);
  check(
    (await web.statusText(page)).includes(words(page).confirmEmail.title),
    "the sign-up asks to check the email, in English",
  );
  await english(page, "sign-up");
  check((await kit.overflowPx(page)) === 0, "no sideways scroll at 390 px");
  await page.screenshot({ path: `${SHOTS}/ae1-check-email.png`, fullPage: true });

  // 2. Confirmation: the e-mail's link keeps /en; the code signs in, back to /en/cuenta.
  const confirmation = await mail(email, "confirmation");
  check(
    new URL(confirmation.link).pathname === "/en/auth/confirm",
    `the confirmation link keeps /en (${new URL(confirmation.link).pathname})`,
  );
  await web.confirmEmail(page, confirmation.token);
  await page.waitForURL((u) => web.plainPath(u) === "/cuenta");
  await english(page, "confirmed, on the account page");
  await page.screenshot({ path: `${SHOTS}/ae2-account.png`, fullPage: true });

  // 3. A wrong password, on another device: refused in English, on /en/ingresar.
  const device = await newPage();
  const refused = await web.tryPassword(device.page, email, "not-the-password");
  log("wrong password:", refused);
  check(Boolean(refused), "a wrong password is refused");
  check(pathOf(device.page) === "/en/ingresar", "and the page stays /en/ingresar");
  await english(device.page, "wrong password");
  await device.page.screenshot({ path: `${SHOTS}/ae3-wrong-password.png`, fullPage: true });

  // 4. The right password: the shop remembers the account's language
  //    (my_profile.locale, Spanish for a new account) in its HttpOnly cookie.
  check((await web.tryPassword(device.page, email, first)) === null, "the right password signs in");
  await device.page.waitForURL((u) => web.plainPath(u) !== "/ingresar");
  check(
    pathOf(device.page).startsWith("/en"),
    `signed in, still in English (${pathOf(device.page)})`,
  );
  const token = await accessTokenOf(device.context);
  const profile = await api("POST", "/rest/v1/rpc/my_profile", {}, token);
  const expected = profile.body?.locale === "en" ? "en" : "es";
  let cookie = await languageCookie(device.context);
  log("profile locale:", profile.body?.locale, "| cookie:", cookie?.value, cookie?.httpOnly);
  check(cookie?.value === expected, `the cookie holds the account's language (${expected})`);
  check(cookie.httpOnly, "the language cookie is HttpOnly");
  // The account's language set to English (as the account page's choice does);
  // a sign-in on a fresh browser then remembers English, and the plain home
  // page opens in English.
  const chosen = await api("POST", "/rest/v1/rpc/set_locale", { p_locale: "en" }, token);
  check(chosen.status === 200, "the account's language is set to English");
  await device.context.close();
  const again = await newPage({ ...phone, locale: "es-CR" });
  check((await web.tryPassword(again.page, email, first)) === null, "a sign-in on another browser");
  await again.page.waitForURL((u) => web.plainPath(u) !== "/ingresar");
  cookie = await languageCookie(again.context);
  check(cookie?.value === "en" && cookie.httpOnly, "remembers English, HttpOnly");
  await again.page.goto(`${web.BASE}/`, { waitUntil: "load" });
  check(
    pathOf(again.page) === "/en",
    `the plain home page opens in English (${pathOf(again.page)})`,
  );
  await again.context.close();

  // 5. Recovery by the e-mail's link: /en/recuperar, /en/auth/confirm, /en/recuperar/nueva.
  await context.clearCookies();
  const asked = await web.askReset(page, email);
  log("reset asked:", asked.slice(0, 120));
  await english(page, "reset asked");
  const reset = await mail(email, "recovery");
  check(
    new URL(reset.link).pathname === "/en/auth/confirm",
    `the reset link keeps /en (${new URL(reset.link).pathname})`,
  );
  await page.goto(onBase(reset.link), { waitUntil: "load" });
  await english(page, "reset link");
  await web.continueFromLink(page);
  await page.waitForURL((u) => web.plainPath(u) === "/recuperar/nueva");
  await english(page, "new password");
  await web.saveNewPassword(page, second);
  check(
    (await web.statusText(page)).includes(words(page).newPassword.done),
    "the new password is saved, in English",
  );
  await english(page, "new password saved");
  await page.screenshot({ path: `${SHOTS}/ae4-new-password.png`, fullPage: true });

  // 6. The password changed on the account page (signed in with the new one).
  await context.clearCookies();
  check((await web.tryPassword(page, email, second)) === null, "the new password signs in");
  await page.waitForURL((u) => web.plainPath(u) !== "/ingresar");
  await web.openReady(page, "/cuenta");
  await web.changePassword(page, "not-the-password", third);
  log("change with a wrong current password:", await web.alertText(page));
  await english(page, "change refused");
  await web.changePassword(page, second, third);
  check(
    (await web.statusText(page)).includes(words(page).change.done),
    "the password is changed, in English",
  );
  await english(page, "password changed");
  await page.screenshot({ path: `${SHOTS}/ae5-changed.png`, fullPage: true });

  // 7. Deletion: /en/cuenta/eliminar, wrong password first, then /en/cuenta-eliminada.
  await web.openDeletion(page);
  check(pathOf(page) === "/en/cuenta/eliminar", `the deletion page keeps /en (${pathOf(page)})`);
  await english(page, "deletion");
  await web.deleteAccount(page, "not-the-password");
  log("deletion, wrong password:", await web.alertText(page));
  await english(page, "deletion refused");
  await web.deleteAccount(page, third);
  await page.waitForURL((u) => u.pathname === "/en/cuenta-eliminada");
  await english(page, "deleted");
  await page.screenshot({ path: `${SHOTS}/ae6-deleted.png`, fullPage: true });
  await context.close();

  log("\nERRORS:", errors.length ? errors : "none");
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error("FAILED:", e.message.slice(0, 700));
  process.exit(1);
});
