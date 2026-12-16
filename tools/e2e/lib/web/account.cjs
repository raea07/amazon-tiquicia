// Screen steps of the shop (apps/web) for sign-in, sign-up, e-mail confirmation, recovery, the account's
// deletion and settings, and help.
// Split out of tools/e2e/lib/web.cjs without a change of behaviour, so each
// page group of the rebuild edits only its own area's file; web.cjs
// re-exports every area (rule 20.5.4 of docs/brand/system/SISTEMA.md).
//
// How things are found (rule 20.5.1): by role and accessible name, by
// [name=…] for a form field, or by data-testid. Never by a CSS class, never
// by a text match on a container (kit.withValue matches a data value only).

const { settledText } = require("../settle.cjs");
const kit = require("../kit.cjs");
const { text, main, field, button, link, testid, formError, hydrated } = require("../kit.cjs");
const { PASSWORD, LOCALE, open, openReady, plainPath } = require("./shell.cjs");

// The account pages' words in the run's language, from the module the shop
// uses (packages/i18n/src/web/account; no run-time import, so plain Node
// loads it as it is). The forms next-kit draws (e-mail confirmation,
// recovery, the deletion form) take the words of the page they are on
// (kit.wordsOn: packages/i18n/src/shared/kit).
const ACCOUNT = `${__dirname}/../../../../packages/i18n/src/web/account`;
const words = LOCALE === "en" ? require(`${ACCOUNT}/en.ts`).en : require(`${ACCOUNT}/es.ts`).es;

/** The shop's sign-in form: e-mail, password, «Ingresar» (by its exact name). */
async function fillSignIn(page, email, password) {
  const scope = main(page);
  await field(scope, "email").fill(email);
  await field(scope, "password").fill(password);
  await button(scope, words.signIn.submit, true).click();
}

/** Signs in on the sign-in form the page shows now (the shop's own or after a redirect). */
const fillSignInForm = (page, email, password = PASSWORD) => fillSignIn(page, email, password);

/** The sign-in form's error, what is left in the e-mail field and whether the password was cleared. */
async function signInError(page) {
  const message = await formError(page);
  return {
    message,
    email: await field(main(page), "email").inputValue(),
    passwordCleared: (await field(main(page), "password").inputValue()) === "",
  };
}

/** Signs in from the shop's sign-in page (going to `next` afterwards, if given) and waits to leave it. */
async function signIn(page, email, { next, password = PASSWORD } = {}) {
  await open(page, `/ingresar${next ? `?siguiente=${encodeURIComponent(next)}` : ""}`);
  await fillSignIn(page, email, password);
  await page.waitForURL((u) => plainPath(u) !== "/ingresar");
  await page.waitForLoadState("networkidle");
}

/** Opens the sign-in page and sends e-mail and password (does not wait for the outcome). */
async function submitSignIn(page, email, password = PASSWORD) {
  await openReady(page, "/ingresar");
  await fillSignIn(page, email, password);
}

/** Creates an account from the sign-up form and waits for the confirmation code field. */
async function signUp(page, { email, name, password, next = "/cuenta" }) {
  await openReady(page, `/ingresar?modo=crear&siguiente=${encodeURIComponent(next)}`);
  const scope = main(page);
  await field(scope, "fullName").fill(name);
  await field(scope, "email").fill(email);
  await field(scope, "password").fill(password);
  await field(scope, "acepta").check();
  await button(scope, words.signUp.submit, true).click();
  await waitForCodeField(page);
}

/** Waits for the 6-digit code field of the e-mail confirmation. */
const waitForCodeField = (page) => field(main(page), "code").waitFor();

/** «Enviarme otro correo» on the confirmation step. */
const resendConfirmation = (page) =>
  button(main(page), kit.wordsOn(page).kit.confirmEmail.sendAgain).click();

/** Types the code from the e-mail and confirms the address. */
async function confirmEmail(page, code) {
  await field(main(page), "code").fill(code);
  await button(main(page), kit.wordsOn(page).kit.confirmEmail.confirm).click();
}

/** From the account page, opens «Eliminar mi cuenta» and waits for what it explains. */
async function openDeletion(page) {
  await link(main(page), words.account.deleteLink).click();
  await page.waitForURL((u) => plainPath(u) === "/cuenta/eliminar");
  await hydrated(page);
  await main(page).getByRole("heading", { name: words.deletion.erasedTitle }).first().waitFor();
}

/** Deletes the account with this password (ticks «entiendo» first). */
async function deleteAccount(page, password) {
  // The deletion form is the one with the «entiendo» box: the account page
  // the link came from (which also has a password field, to change it) can
  // stay in the document, hidden, after the move.
  const form = main(page).locator('form:has([name="entiendo"])').first();
  await field(form, "password").fill(password);
  await field(form, "entiendo").check();
  await button(form, kit.wordsOn(page).kit.deletion.submit).click();
}

/**
 * Changes the password on the account page: the current one, the new one
 * twice, «Cambiar la contraseña» (by its exact name, in the page's language).
 * The form is the one with the current-password field.
 */
async function changePassword(page, current, next) {
  const form = main(page).locator('form:has([name="current"])').first();
  await field(form, "current").fill(current);
  await field(form, "password").fill(next);
  await field(form, "repeat").fill(next);
  await button(form, kit.wordsOn(page).kit.change.submit, true).click();
}

/** Whether the deletion form's «entiendo» box is ticked. */
const deletionTicked = (page) => field(main(page), "entiendo").isChecked();

/** How many password fields main holds (0 when a form is not offered). */
const passwordFields = (page) => field(main(page), "password").count();

/** Signs in from the shop's sign-in page and waits to land on `landsOn`. */
async function signInLandingOn(page, email, landsOn, password = PASSWORD) {
  await open(page, "/ingresar");
  await fillSignIn(page, email, password);
  await page.waitForURL((u) => plainPath(u) === landsOn);
}

/** One sign-in attempt from the shop's sign-in page; the alert shown, or null when it signed in. */
async function tryPassword(page, email, password) {
  await openReady(page, "/ingresar");
  return kit.trySignIn(page, email, password);
}

/** Asks for a reset e-mail from /recuperar; returns the answer. */
async function askReset(page, email) {
  await openReady(page, "/recuperar");
  return kit.askResetAnswer(page, email);
}

/** Creates an account from the sign-up form and returns what the screen says once it asks to check the e-mail. */
async function signUpAnswer(page, { name, email, password }) {
  await openReady(page, "/ingresar?modo=crear");
  const form = main(page).locator("form").first();
  await field(form, "fullName").fill(name);
  await field(form, "email").fill(email);
  await field(form, "password").fill(password);
  await field(form, "acepta").check();
  await form.locator('button[type="submit"]').click();
  const title = kit.wordsOn(page).kit.confirmEmail.title;
  await settledText(main(page), (said) => said.includes(title), { what: "the sign-up page" });
  return text(main(page));
}

/** Opens Ayuda and gives the service hours it says, as one line (U+00A0 as a space). */
async function helpServiceHours(page) {
  await openReady(page, "/ayuda");
  return (await text(testid(main(page), "service-hours"))).replace(/\u00a0/g, " ");
}

module.exports = {
  fillSignInForm,
  signInError,
  signIn,
  submitSignIn,
  signUp,
  waitForCodeField,
  resendConfirmation,
  confirmEmail,
  openDeletion,
  deleteAccount,
  changePassword,
  deletionTicked,
  passwordFields,
  signInLandingOn,
  tryPassword,
  askReset,
  signUpAnswer,
  helpServiceHours,
};

// Notification settings: the shop draws its own form (components/auth-forms.tsx)
// with the boxes, ids and field names of next-kit's, so kit.cjs's readers
// serve; the button and the page's heading are the shop's words.
Object.assign(module.exports, kit.notificationSettings);

/** «Guardar avisos». */
const savePreferences = (page) => button(main(page), words.notifications.save).click();

/** «Guardar avisos», then the first error. */
async function savePreferencesRefused(page) {
  await savePreferences(page);
  await main(page).getByRole("alert").first().waitFor();
  return text(main(page).getByRole("alert").first());
}

/** «Guardar avisos», then waits until main says `said`. */
async function savePreferencesUntil(page, said) {
  await savePreferences(page);
  await settledText(main(page), said, { what: "the notification settings" });
}

/**
 * Waits for the notification settings page: its heading, its e-mail box and
 * the sign-in form that led here gone from view, so a count of a channel's
 * boxes is the page's own.
 */
async function waitForNotificationSettings(page) {
  await page.getByRole("heading", { level: 1, name: words.notifications.title }).first().waitFor();
  await main(page).locator('input[type="checkbox"][name="email"]').first().waitFor();
  await main(page).locator('input[name="password"]').first().waitFor({ state: "hidden" });
}

Object.assign(module.exports, {
  savePreferencesRefused,
  savePreferencesUntil,
  waitForNotificationSettings,
});

// Password recovery: next-kit draws its pages the same way in every web app,
// so their steps live in kit.cjs; the way in from the shop's sign-in page is
// the shop's.
Object.assign(module.exports, kit.passwordRecovery);

/** From the sign-in page, «Olvidé mi contraseña», and waits for /recuperar. */
async function openForgotPassword(page) {
  await link(main(page), words.signIn.forgot).click();
  await page.waitForURL((u) => plainPath(u) === "/recuperar");
}
Object.assign(module.exports, { openForgotPassword });
Object.assign(module.exports, {
  tryResetCode: kit.tryResetCode,
  signInEmailTyped: kit.signInEmailTyped,
});
