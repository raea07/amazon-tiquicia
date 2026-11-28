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
const {
  text,
  main,
  field,
  button,
  link,
  testid,
  fillSignIn,
  formError,
  hydrated,
} = require("../kit.cjs");
const { PASSWORD, open, openReady } = require("./shell.cjs");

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
  await page.waitForURL((u) => new URL(u).pathname !== "/ingresar");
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
  await button(scope, "Crear cuenta").click();
  await waitForCodeField(page);
}

/** Waits for the 6-digit code field of the e-mail confirmation. */
const waitForCodeField = (page) => field(main(page), "code").waitFor();

/** «Enviarme otro correo» on the confirmation step. */
const resendConfirmation = (page) => button(main(page), "Enviarme otro correo").click();

/** Types the code from the e-mail and confirms the address. */
async function confirmEmail(page, code) {
  await field(main(page), "code").fill(code);
  await button(main(page), "Confirmar mi correo").click();
}

/** From the account page, opens «Eliminar mi cuenta» and waits for what it explains. */
async function openDeletion(page) {
  await link(main(page), "Eliminar mi cuenta").click();
  await page.waitForURL((u) => new URL(u).pathname === "/cuenta/eliminar");
  await hydrated(page);
  await main(page).getByRole("heading", { name: "Qué borramos" }).first().waitFor();
}

/** Deletes the account with this password (ticks «entiendo» first). */
async function deleteAccount(page, password) {
  await field(main(page), "password").fill(password);
  await field(main(page), "entiendo").check();
  await button(main(page), "Eliminar mi cuenta para siempre").click();
}

/** Whether the deletion form's «entiendo» box is ticked. */
const deletionTicked = (page) => field(main(page), "entiendo").isChecked();

/** How many password fields main holds (0 when a form is not offered). */
const passwordFields = (page) => field(main(page), "password").count();

/** Signs in from the shop's sign-in page and waits to land on `landsOn`. */
async function signInLandingOn(page, email, landsOn, password = PASSWORD) {
  await open(page, "/ingresar");
  await fillSignIn(page, email, password);
  await page.waitForURL((u) => new URL(u).pathname === landsOn);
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
  await settledText(main(page), /Revise su correo/, { what: "the sign-up page" });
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
  deletionTicked,
  passwordFields,
  signInLandingOn,
  tryPassword,
  askReset,
  signUpAnswer,
  helpServiceHours,
};

// Notification settings and password recovery: next-kit draws them the same
// way in every web app, so their steps live in kit.cjs.
Object.assign(module.exports, kit.notificationSettings);
Object.assign(module.exports, kit.passwordRecovery);
Object.assign(module.exports, {
  tryResetCode: kit.tryResetCode,
  signInEmailTyped: kit.signInEmailTyped,
});
