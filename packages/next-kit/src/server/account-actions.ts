"use server";

/**
 * Server Actions for the account-security screens, shared by every app:
 * password reset, e-mail confirmation, password change, the second factor and
 * account deletion. Each re-reads the session, validates its input, talks to
 * Auth or the database, and reports back as ActionState. Auth's own error
 * codes become messages through `authErrorMessage`; nothing Auth or the
 * database says is shown as is.
 *
 * Every call that changes the session (verifying a link or code, a second
 * factor, a new password) runs here, in an action, because only actions and
 * route handlers may write the session cookie.
 *
 * Each answer and redirect is in the request's language (requestLanguage):
 * Spanish and today's addresses everywhere, English and /en addresses on the
 * shop's English pages, whose proxy sets the language header (decision 86).
 */

import { ApiError, authErrorMessage, waitText } from "@yuntera/db";
import { isEmail, isLinkType, isTokenHash, normaliseCode, passwordProblem } from "../auth-rules";
import { dbLocale, type KitLocale, kitWords } from "../language";
import { safeReturnPath, signInPath } from "../paths";
import type { ActionState } from "../types";
import {
  clearRecoverySession,
  confirmUrl,
  getSecurity,
  isRecoverySession,
  markRecoverySession,
  passwordIsCorrect,
  qrDataUri,
} from "./account";
import { genericError, isRedirect, messageOf } from "./actions";
import { captchaToken, reserveAttempt } from "./auth-guard";
import { requestLanguage } from "./language";
import { getViewer, redirectTo } from "./session";
import { apiFor, sessionApi, sessionClient } from "./supabase";

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
/** The form's `siguiente`, made safe, in the request's language. */
const returnTo = (formData: FormData, path: (to: string) => string) =>
  safeReturnPath(path(safeReturnPath(field(formData, "siguiente") || "/")));

/**
 * After the first sign-in of a confirmed account: records the consent given on
 * the sign-up form (carried in the account's metadata, because with
 * confirmation on there was no session to record it with) and clears it.
 */
async function settleSignUp(metadata: Record<string, unknown> | undefined): Promise<string> {
  const version = typeof metadata?.consent_version === "string" ? metadata.consent_version : null;
  const next = safeReturnPath(typeof metadata?.return_to === "string" ? metadata.return_to : "/");
  if (version) {
    try {
      const api = await sessionApi();
      await api.recordConsent("terms", version);
      await api.recordConsent("privacy", version);
      const supabase = await sessionClient();
      await supabase.auth.updateUser({ data: { consent_version: null, return_to: null } });
    } catch (cause) {
      console.error(cause);
    }
  }
  return next;
}

// ── Password reset ──────────────────────────────────────────────────────────

/** Sends the reset e-mail. Answers the same whether or not the address has an account. */
export async function requestPasswordReset(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path, words } = await requestLanguage();
  const email = field(formData, "email").toLowerCase();
  if (!isEmail(email)) return { error: words.common.emailInvalid, values: { email } };
  // Counted per visitor and per address typed, whether or not it has an account.
  const attempt = await reserveAttempt("email", { email }, locale);
  if ("error" in attempt) return { error: attempt.error, values: { email } };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: confirmUrl(path),
    captchaToken: captchaToken(formData),
  });
  // A limit hit or an unknown address must look exactly like success: anything
  // else would tell a stranger whether the address has an account here.
  if (error && error.code !== "over_email_send_rate_limit") console.error(error.code);
  return {
    ok: words.recovery.sent,
    step: "code",
    values: { email },
  };
}

/** The 6-digit code from the reset e-mail, typed instead of following the link. */
export async function verifyRecoveryCode(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path, words } = await requestLanguage();
  const email = field(formData, "email").toLowerCase();
  const code = normaliseCode(formData.get("code"));
  const values = { email };
  if (!isEmail(email)) return { error: words.common.emailInvalid, values, step: "code" };
  if (!code) return { error: words.code.wrongLength, values, step: "code" };
  const attempt = await reserveAttempt("code", { email }, locale);
  if ("error" in attempt) return { error: attempt.error, values, step: "code" };
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
  if (error) return { error: authErrorMessage(error, dbLocale(locale)), values, step: "code" };
  await attempt.succeeded();
  await markRecoverySession(data.session?.access_token);
  redirectTo(path("/recuperar/nueva"));
}

/**
 * Sets the new password at the end of a reset. Ends every other session of
 * the account. Only for a session that came from the reset link or code (see
 * isRecoverySession): any other session must give the current password, on
 * the account page.
 */
export async function setNewPassword(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, words } = await requestLanguage();
  const viewer = await getViewer();
  if (!viewer || !(await isRecoverySession())) return { error: words.newPassword.notARecovery };
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, {
    repeat: String(formData.get("repeat") ?? ""),
    email: viewer.email,
    locale,
  });
  if (problem) return { error: problem };

  const supabase = await sessionClient();
  // A reset session has not passed the second step; an account with a factor
  // passes it here, or Auth refuses the change (insufficient_aal).
  const security = await getSecurity();
  if (security?.factorId && security.aal !== "aal2") {
    const failure = await passSecondStep(security.factorId, formData.get("code"), locale);
    if (failure) return failure;
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorMessage(error, dbLocale(locale)) };
  await clearRecoverySession();
  return { ok: words.newPassword.done, step: "done" };
}

// ── E-mail confirmation ─────────────────────────────────────────────────────

/**
 * Verifies an e-mail link (the token hash in /auth/confirm) when the person
 * presses the button on that page. Never on the page load itself: mail
 * scanners open links, and a one-time token must survive them.
 */
export async function confirmEmailLink(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path } = await requestLanguage();
  const db = dbLocale(locale);
  const tokenHash = formData.get("token_hash");
  const type = formData.get("type");
  if (!isTokenHash(tokenHash) || !isLinkType(type)) {
    return { error: authErrorMessage({ code: "otp_expired" }, db), data: { type: String(type) } };
  }
  // A link's token cannot be guessed; this counts the visitor's address only,
  // so one visitor cannot spend Auth's limit on verifications for everyone.
  const attempt = await reserveAttempt("code", {}, locale);
  if ("error" in attempt) return { error: attempt.error, data: { type } };
  const supabase = await sessionClient();
  // Exactly these two keys: anything else in the body makes Auth refuse it.
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) return { error: authErrorMessage(error, db), data: { type } };
  await attempt.succeeded();

  if (type === "recovery") {
    await markRecoverySession(data.session?.access_token);
    redirectTo(path("/recuperar/nueva"));
  }
  if (type === "email_change") redirectTo(path("/cuenta"));
  redirectTo(await settleSignUp(data.user?.user_metadata));
}

/** The 6-digit code from the confirmation e-mail. */
export async function confirmEmailCode(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, words } = await requestLanguage();
  const email = field(formData, "email").toLowerCase();
  const code = normaliseCode(formData.get("code"));
  const values = { email };
  if (!code) return { error: words.code.wrongLength, values, step: "confirm-email" };
  const attempt = await reserveAttempt("code", { email }, locale);
  if ("error" in attempt) return { error: attempt.error, values, step: "confirm-email" };
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error) {
    return { error: authErrorMessage(error, dbLocale(locale)), values, step: "confirm-email" };
  }
  await attempt.succeeded();
  redirectTo(await settleSignUp(data.user?.user_metadata));
}

/** Sends the confirmation e-mail again, within Auth's limit of one a minute. */
export async function resendConfirmation(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path, words } = await requestLanguage();
  const db = dbLocale(locale);
  const email = field(formData, "email").toLowerCase();
  const values = { email };
  if (!isEmail(email)) return { error: words.common.emailInvalid, values, step: "confirm-email" };
  const attempt = await reserveAttempt("email", { email }, locale);
  if ("error" in attempt) return { error: attempt.error, values, step: "confirm-email" };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: confirmUrl(path), captchaToken: captchaToken(formData) },
  });
  if (error) return { error: authErrorMessage(error, db), values, step: "confirm-email" };
  return {
    ok: words.confirmEmail.sentAgain(email, waitText(60, db)),
    values,
    step: "confirm-email",
  };
}

// ── Password change while signed in ─────────────────────────────────────────

export async function changePassword(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, words } = await requestLanguage();
  const viewer = await getViewer();
  if (!viewer?.email) return { error: words.common.signInToContinue };
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!current) return { error: words.change.currentMissing };
  const problem = passwordProblem(password, {
    repeat: String(formData.get("repeat") ?? ""),
    email: viewer.email,
    locale,
  });
  if (problem) return { error: problem };
  const attempt = await reserveAttempt("reauth", { userId: viewer.id }, locale);
  if ("error" in attempt) return { error: attempt.error };
  if (!(await passwordIsCorrect(viewer.email, current, captchaToken(formData)))) {
    return { error: words.change.currentWrong };
  }
  await attempt.succeeded();
  const supabase = await sessionClient();
  // `current_password` is ignored unless the project requires it; sent so the
  // form keeps working if that setting is switched on.
  const { error } = await supabase.auth.updateUser({ password, current_password: current });
  if (error) return { error: authErrorMessage(error, dbLocale(locale)) };
  return { ok: words.change.done };
}

// ── Second factor ───────────────────────────────────────────────────────────

/**
 * Challenges and verifies one code for `factorId`, inside the database's
 * limit on wrong codes. Returns the failure as form state, or null on success
 * (the session then carries aal2 and its cookie is rewritten).
 */
async function passSecondStep(
  factorId: string,
  raw: unknown,
  locale: KitLocale,
): Promise<ActionState | null> {
  const words = kitWords(locale);
  const db = dbLocale(locale);
  const code = normaliseCode(raw);
  if (!code) return { error: words.code.appMissing };
  const supabase = await sessionClient();
  const api = apiFor(supabase);
  // Counted before the code goes to Auth, so parallel requests cannot outrun
  // the limit; a right code gives its reservation back below.
  const attempt = await api.mfaReserveAttempt();
  if (attempt.attempt_id === null) {
    return {
      error: words.secondFactor.lockedRetry(
        authErrorMessage({ code: "mfa_locked" }, db),
        waitText(attempt.retry_after_seconds, db),
      ),
    };
  }
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (!error) {
    // The same client now holds the aal2 session, which the database requires here.
    try {
      await api.mfaAttemptSucceeded(attempt.attempt_id);
    } catch (cause) {
      console.error(cause instanceof ApiError ? cause.code : cause);
    }
    return null;
  }
  if (error.code === "mfa_verification_failed") {
    const tail = attempt.locked
      ? words.secondFactor.wrongLocked(waitText(attempt.retry_after_seconds, db))
      : words.secondFactor.wrongLeft(attempt.attempts_left);
    return { error: `${authErrorMessage(error, db)}${tail}` };
  }
  return { error: authErrorMessage(error, db) };
}

/** The second step at sign-in. */
export async function verifySecondFactor(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path } = await requestLanguage();
  const security = await getSecurity();
  if (!security) redirectTo(path("/ingresar"));
  const next = returnTo(formData, path);
  if (security.aal === "aal2") redirectTo(next);
  if (!security.factorId) redirectTo(next);
  const failure = await passSecondStep(security.factorId, formData.get("code"), locale);
  if (failure) return failure;
  redirectTo(next);
}

/** Starts enrolling an authenticator app: a new secret, shown as a QR code and as text. */
export async function startEnrolment(
  _previous: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const { locale, words } = await requestLanguage();
  const db = dbLocale(locale);
  const security = await getSecurity();
  if (!security) return { error: words.common.signInToContinue };
  if (security.factorId && security.aal !== "aal2") {
    return { error: authErrorMessage({ code: "insufficient_aal" }, db) };
  }
  const supabase = await sessionClient();
  try {
    // Half-finished attempts from an earlier visit go first, or Auth refuses a
    // second one with the same name.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const stale of factors?.all ?? []) {
      if (stale.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: stale.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Yuntera ${new Date().toISOString().slice(0, 16)}`,
      issuer: "Yuntera",
    });
    if (error || data.type !== "totp") return { error: authErrorMessage(error, db) };
    return {
      step: "scan",
      data: { factorId: data.id, qr: qrDataUri(data.totp.uri), secret: data.totp.secret },
    };
  } catch (error) {
    if (isRedirect(error)) throw error;
    console.error(error);
    return { error: genericError(locale) };
  }
}

/** Finishes enrolling with the first code from the app; the session becomes aal2. */
export async function confirmEnrolment(
  previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path } = await requestLanguage();
  const factorId = field(formData, "factorId");
  const keep = { step: "scan", data: previous.data };
  if (!(await getViewer())) redirectTo(path("/ingresar"));
  if (!/^[0-9a-f-]{36}$/i.test(factorId)) return { ...keep, error: genericError(locale) };
  const failure = await passSecondStep(factorId, formData.get("code"), locale);
  if (failure) return { ...keep, ...failure };
  const next = field(formData, "siguiente");
  // A redirect rather than a message: the new session cookie makes the page
  // behind render again anyway, and the "manage" view shows the outcome.
  redirectTo(next ? returnTo(formData, path) : path("/dos-pasos?estado=activada"));
}

/**
 * Removes the authenticator after a fresh code from it, so a session left open
 * on someone else's computer cannot switch the protection off. With
 * `intent=replace`, goes on to enrol a new one.
 */
export async function removeSecondFactor(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path, words } = await requestLanguage();
  const security = await getSecurity();
  if (!security?.factorId) return { error: words.secondFactor.notOn };
  const failure = await passSecondStep(security.factorId, formData.get("code"), locale);
  if (failure) return failure;
  const supabase = await sessionClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId: security.factorId });
  if (error) return { error: authErrorMessage(error, dbLocale(locale)) };
  // The token in the cookie still says aal2 until it is renewed.
  await supabase.auth.refreshSession();
  redirectTo(
    path(
      formData.get("intent") === "replace"
        ? "/dos-pasos?estado=cambiar"
        : "/dos-pasos?estado=quitada",
    ),
  );
}

// ── Account deletion ────────────────────────────────────────────────────────

export async function deleteAccount(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, path, words } = await requestLanguage();
  const viewer = await getViewer();
  if (!viewer?.email) redirectTo(signInPath("/cuenta/eliminar", path));
  if (formData.get("entiendo") !== "on") return { error: words.deletion.tickBox };
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: words.deletion.wrongPassword };
  const attempt = await reserveAttempt("reauth", { userId: viewer.id }, locale);
  if ("error" in attempt) return { error: attempt.error };
  if (!(await passwordIsCorrect(viewer.email, password, captchaToken(formData)))) {
    return { error: words.deletion.wrongPassword };
  }
  await attempt.succeeded();
  try {
    await (await sessionApi()).deleteMyAccount();
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: messageOf(error, locale) };
  }
  // The sessions are already gone on the server; this clears the cookie.
  const supabase = await sessionClient();
  await supabase.auth.signOut({ scope: "local" });
  redirectTo(path("/cuenta-eliminada"));
}
