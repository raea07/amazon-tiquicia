"use client";

import { Alert, Badge, buttonClass, FieldInput, TextField } from "@yuntera/ui";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { PASSWORD_MIN_LENGTH, passwordRules } from "../auth-rules";
import { type KitLocale, kitWords, languagePath } from "../language";
import {
  changePassword,
  confirmEmailCode,
  confirmEmailLink,
  confirmEnrolment,
  deleteAccount,
  removeSecondFactor,
  requestPasswordReset,
  resendConfirmation,
  setNewPassword,
  startEnrolment,
  verifyRecoveryCode,
  verifySecondFactor,
} from "../server/account-actions";
import type { ActionState } from "../types";
import { FormMessage, SubmitButton } from "./forms";
import { HumanCheck } from "./human-check";

const initial: ActionState = {};

/*
 * Every form takes the page's language (`locale`, Spanish unless "en") for
 * its words and its links; its action answers in the request's language
 * (server/language.ts). Without `locale` a form reads exactly as before.
 */

/**
 * The 6-digit code field: digits keyboard on phones, the code from an SMS or
 * app offered, and the code-entry type step (§5.34: Fira 700 32/40, +0.3em),
 * so each digit reads apart.
 */
export function CodeField({
  label,
  hint,
  name = "code",
  locale,
}: {
  label?: string;
  hint?: string;
  name?: string;
  locale?: KitLocale;
}) {
  const id = useId();
  return (
    <FieldInput
      id={id}
      label={label ?? kitWords(locale).code.label}
      hint={hint}
      name={name}
      step="codeEntry"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9 \-]{6,7}"
      maxLength={7}
      className="max-w-64"
    />
  );
}

/**
 * The password rules, shown before anything is sent and ticked off as the
 * person types. Each line says in words whether it is met: colour is never the
 * only signal.
 */
export function PasswordRules({
  password,
  repeat,
  locale,
}: {
  password: string;
  repeat?: string;
  locale?: KitLocale;
}) {
  const words = kitWords(locale).password;
  const rules = passwordRules(locale);
  const lengthOk = [...password].length >= PASSWORD_MIN_LENGTH;
  const rows = [
    { text: rules[0], ok: lengthOk, checked: true },
    { text: rules[1], ok: true, checked: false },
    ...(repeat === undefined
      ? []
      : [{ text: words.ruleSame, ok: repeat !== "" && repeat === password, checked: true }]),
  ];
  return (
    <ul className="flex flex-col gap-1 text-sm" aria-label={words.rulesLabel}>
      {rows.map((row) => (
        <li key={row.text} className="flex items-start gap-2">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
              row.checked && row.ok ? "bg-success text-on-brand" : "border border-border-strong"
            }`}
          >
            {row.checked && row.ok ? "✓" : ""}
          </span>
          <span className={row.checked && row.ok ? "text-ink" : "text-ink-muted"}>
            {row.text}
            {row.checked ? (
              <span className="sr-only">{row.ok ? words.met : words.notMet}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** New password twice, with the rules underneath. */
function NewPasswordFields({ locale }: { locale?: KitLocale }) {
  const words = kitWords(locale).password;
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  return (
    <>
      <TextField
        label={words.newLabel}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <TextField
        label={words.repeatLabel}
        name="repeat"
        type="password"
        autoComplete="new-password"
        value={repeat}
        onChange={(event) => setRepeat(event.target.value)}
      />
      <PasswordRules password={password} repeat={repeat} locale={locale} />
    </>
  );
}

// ── Password reset ──────────────────────────────────────────────────────────

/**
 * "Olvidé mi contraseña": the address first; then, on the same screen, the
 * code from the e-mail for anyone who would rather type it than follow the
 * link (the native apps always do).
 */
export function RecoveryForm({ locale }: { locale?: KitLocale }) {
  const words = kitWords(locale);
  const [sent, send] = useActionState(requestPasswordReset, initial);
  const [checked, check] = useActionState(verifyRecoveryCode, initial);
  const email = sent.values?.email ?? "";

  if (sent.step !== "code") {
    return (
      <form action={send} className="flex flex-col gap-4">
        <TextField
          label={words.recovery.email}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={sent.values?.email}
        />
        <HumanCheck resetKey={sent} locale={locale} />
        <FormMessage state={sent} />
        <SubmitButton block size="lg" pendingLabel={words.common.sending}>
          {words.recovery.send}
        </SubmitButton>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Alert tone="success" title={words.recovery.checkTitle}>
        {sent.ok}
      </Alert>
      <form action={check} className="flex flex-col gap-4 border-t border-border pt-5">
        <p className="text-sm">{words.recovery.codeIntro}</p>
        <input type="hidden" name="email" value={email} />
        <CodeField locale={locale} />
        <FormMessage state={checked} />
        <SubmitButton block pendingLabel={words.common.checking}>
          {words.recovery.continueWithCode}
        </SubmitButton>
      </form>
      <form action={send} className="flex flex-col gap-2">
        <input type="hidden" name="email" value={email} />
        <HumanCheck resetKey={sent} locale={locale} />
        <SubmitButton variant="ghost" size="sm" pendingLabel={words.common.sending}>
          {words.recovery.sendAgain}
        </SubmitButton>
      </form>
    </div>
  );
}

/** The page an e-mail link opens: one button, so a mail scanner opening the link changes nothing. */
export function ConfirmLinkForm({
  tokenHash,
  type,
  button,
  locale,
}: {
  tokenHash: string;
  type: string;
  button: string;
  locale?: KitLocale;
}) {
  const words = kitWords(locale);
  const path = languagePath(locale);
  const [state, action] = useActionState(confirmEmailLink, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      {state.error ? (
        <Alert tone="danger" title={words.links.deadTitle}>
          <p>{state.error}</p>
          <p className="mt-2">
            <Link
              href={path(type === "recovery" ? "/recuperar" : "/ingresar") as never}
              className="font-semibold underline"
            >
              {type === "recovery" ? words.links.askResetAgain : words.links.signInAndAsk}
            </Link>
          </p>
        </Alert>
      ) : (
        <SubmitButton block size="lg" pendingLabel={words.common.checking}>
          {button}
        </SubmitButton>
      )}
    </form>
  );
}

/** The last step of a reset. `needsCode`: the account has an authenticator, asked here too. */
export function NewPasswordForm({
  needsCode,
  home,
  locale,
}: {
  needsCode: boolean;
  home: string;
  locale?: KitLocale;
}) {
  const words = kitWords(locale);
  const [state, action] = useActionState(setNewPassword, initial);
  if (state.step === "done") {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success" title={words.newPassword.doneTitle}>
          {state.ok}
        </Alert>
        <Link href={home as never} className={buttonClass({ block: true })}>
          {words.common.continue}
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <NewPasswordFields locale={locale} />
      {needsCode ? (
        <CodeField label={words.code.appLabel} hint={words.newPassword.codeHint} locale={locale} />
      ) : null}
      <FormMessage state={state} />
      <SubmitButton block size="lg" pendingLabel={words.common.saving}>
        {words.newPassword.save}
      </SubmitButton>
    </form>
  );
}

// ── E-mail confirmation ─────────────────────────────────────────────────────

/**
 * "Revise su correo": the address it went to, the code from the e-mail, and a
 * way to ask for another within Auth's limit.
 */
export function ConfirmEmailPanel({
  email,
  message,
  tone = "info",
  locale,
}: {
  email: string;
  message?: string;
  tone?: "info" | "success" | "danger";
  locale?: KitLocale;
}) {
  const words = kitWords(locale);
  const path = languagePath(locale);
  const [resent, resend] = useActionState(resendConfirmation, initial);
  const [checked, check] = useActionState(confirmEmailCode, initial);
  return (
    <div className="flex flex-col gap-5">
      <Alert tone={tone} title={words.confirmEmail.title}>
        <p>{message ?? words.confirmEmail.sentTo(email)}</p>
        <p className="mt-1">{words.confirmEmail.howTo}</p>
      </Alert>
      <form action={check} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={email} />
        <CodeField locale={locale} />
        <FormMessage state={checked} />
        <SubmitButton block size="lg" pendingLabel={words.common.checking}>
          {words.confirmEmail.confirm}
        </SubmitButton>
      </form>
      <form action={resend} className="flex flex-col gap-2 border-t border-border pt-4">
        <input type="hidden" name="email" value={email} />
        <p className="text-sm text-ink-muted">{words.confirmEmail.notArrived}</p>
        <HumanCheck resetKey={resent} locale={locale} />
        <FormMessage state={resent} />
        <div>
          <SubmitButton variant="secondary" size="sm" pendingLabel={words.common.sending}>
            {words.confirmEmail.sendAgain}
          </SubmitButton>
        </div>
      </form>
      <p className="border-t border-border pt-4 text-sm">
        {words.confirmEmail.elsewhere}{" "}
        <Link href={path("/ingresar") as never} className="font-semibold text-link underline">
          {words.common.signIn}
        </Link>
      </p>
    </div>
  );
}

// ── Signed in: password and second factor ───────────────────────────────────

export function ChangePasswordForm({ locale }: { locale?: KitLocale }) {
  const words = kitWords(locale);
  const [state, action] = useActionState(changePassword, initial);
  return (
    <form action={action} className="flex flex-col gap-4" key={state.ok ?? "form"}>
      <TextField
        label={words.change.current}
        name="current"
        type="password"
        autoComplete="current-password"
      />
      <NewPasswordFields locale={locale} />
      <HumanCheck resetKey={state} locale={locale} />
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={words.common.saving}>{words.change.submit}</SubmitButton>
      </div>
    </form>
  );
}

/** The second step at sign-in. */
export function SecondFactorForm({ returnTo, locale }: { returnTo: string; locale?: KitLocale }) {
  const words = kitWords(locale);
  const [state, action] = useActionState(verifySecondFactor, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="siguiente" value={returnTo} />
      <CodeField label={words.code.appLabel} hint={words.secondFactor.hint} locale={locale} />
      <FormMessage state={state} />
      <SubmitButton block size="lg" pendingLabel={words.common.checking}>
        {words.secondFactor.verify}
      </SubmitButton>
    </form>
  );
}

/**
 * Enrolling an authenticator: start, scan the QR code (drawn on our server) or
 * type the key, then confirm with the first code.
 */
export function EnrolFactor({ returnTo, locale }: { returnTo?: string; locale?: KitLocale }) {
  const words = kitWords(locale);
  const [started, start] = useActionState(startEnrolment, initial);
  const [confirmed, confirm] = useActionState(confirmEnrolment, started);
  const scan = confirmed.data ?? started.data;

  if (!scan?.factorId) {
    return (
      <form action={start} className="flex flex-col gap-4">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {words.secondFactor.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <FormMessage state={started} />
        <div>
          <SubmitButton pendingLabel={words.common.preparing}>
            {words.secondFactor.start}
          </SubmitButton>
        </div>
      </form>
    );
  }
  return (
    <form action={confirm} className="flex flex-col gap-4">
      <input type="hidden" name="factorId" value={scan.factorId} />
      {returnTo ? <input type="hidden" name="siguiente" value={returnTo} /> : null}
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        {/* biome-ignore lint/performance/noImgElement: an inline SVG data address, not an asset to optimise */}
        <img
          src={scan.qr}
          alt={words.secondFactor.qrAlt}
          width={200}
          height={200}
          className="rounded-md border border-border bg-white"
        />
        <div className="min-w-0 text-sm">
          <p>{words.secondFactor.scan}</p>
          <p className="mt-2">{words.secondFactor.typeKey}</p>
          <p
            className="mt-1 break-all rounded-md bg-surface-muted px-3 py-2 font-mono text-base tracking-wider"
            data-secret={scan.secret}
          >
            {scan.secret?.replace(/(.{4})/g, "$1 ").trim()}
          </p>
          <p className="mt-2 text-ink-muted">{words.secondFactor.keepKey}</p>
        </div>
      </div>
      <CodeField label={words.secondFactor.shownCode} locale={locale} />
      <FormMessage state={confirmed} />
      <div>
        <SubmitButton pendingLabel={words.common.checking}>
          {words.secondFactor.activate}
        </SubmitButton>
      </div>
    </form>
  );
}

/** Removing or replacing the authenticator, each only with a fresh code from it. */
export function RemoveFactorForm({ locale }: { locale?: KitLocale }) {
  const words = kitWords(locale);
  const [state, action] = useActionState(removeSecondFactor, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <CodeField
        label={words.secondFactor.currentCode}
        hint={words.secondFactor.currentCodeHint}
        locale={locale}
      />
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton
          size="sm"
          variant="secondary"
          name="intent"
          value="replace"
          pendingLabel={words.common.oneMoment}
        >
          {words.secondFactor.change}
        </SubmitButton>
        <SubmitButton
          size="sm"
          variant="ghost"
          name="intent"
          value="remove"
          pendingLabel={words.common.oneMoment}
        >
          {words.secondFactor.remove}
        </SubmitButton>
      </div>
    </form>
  );
}

/** Whether the account has a second factor, as a badge with words. */
export function SecondFactorBadge({ active, locale }: { active: boolean; locale?: KitLocale }) {
  const words = kitWords(locale).secondFactor;
  return <Badge tone={active ? "success" : "neutral"}>{active ? words.on : words.off}</Badge>;
}

// ── Account deletion ────────────────────────────────────────────────────────

export function DeleteAccountForm({ locale }: { locale?: KitLocale }) {
  const words = kitWords(locale);
  const [state, action] = useActionState(deleteAccount, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <TextField
        label={words.deletion.password}
        name="password"
        type="password"
        autoComplete="current-password"
        hint={words.deletion.passwordHint}
      />
      {/* Unticked by default: deleting has to be something the person does. */}
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="entiendo"
          required
          className="mt-0.5 size-5 accent-(--color-danger)"
        />
        <span>{words.deletion.understand}</span>
      </label>
      <HumanCheck resetKey={state} locale={locale} />
      <FormMessage state={state} />
      <div>
        <SubmitButton variant="danger" pendingLabel={words.common.deleting}>
          {words.deletion.submit}
        </SubmitButton>
      </div>
    </form>
  );
}
