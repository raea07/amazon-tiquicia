"use client";

/**
 * The account group's forms (SISTEMA.md T11, T13, §5.26, §5.27, §5.34):
 * sign-in, sign-up, the shopper's details and the notification settings. Each
 * takes its words from its server parent (packages/i18n web/account), never
 * a default. The e-mail confirmation step after a sign-up is next-kit's
 * ConfirmEmailPanel (its actions are next-kit's own, still Spanish only): on
 * an English page the shop's own answer is said first, in English, and the
 * panel follows marked as Spanish (ConfirmEmailStep).
 *
 * The field names are the Server Actions' contract and the journeys find the
 * fields by them: email, password, siguiente, fullName, acepta, phone, and
 * the channels email, whatsapp, sms, push, commercial with `version`. The
 * channel boxes keep the ids `aviso-<channel>`.
 */

import { formatDay } from "@yuntera/core";
import type { WebMessages } from "@yuntera/i18n";
import {
  type ActionState,
  ConfirmEmailPanel,
  FormResult,
  HumanCheck,
  PasswordField,
} from "@yuntera/next-kit/client";
import { Check, cx, FieldInput, Fieldset, Notice, TYPE } from "@yuntera/ui";
import { useActionState, useId, useState } from "react";
import { signIn, signUp, updateProfile } from "@/app/account-actions";
import { saveNotificationSettings } from "@/app/notification-actions";
import { ShopSubmit } from "@/components/shared/forms";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import Link from "@/components/shell/link";
import { useLocale } from "@/components/shell/locale";

type Words = WebMessages["account"];

// Client components get plain words only (a function cannot cross from the
// server): a sentence with a value in it comes as a template with a
// «{name}» slot, filled here.
const fill = (template: string, slot: string, value: string) =>
  template.replace(`{${slot}}`, value);

/** The sign-up words with the length rule already written. */
export type SignUpWords = Omit<Words["signUp"], "ruleLength"> & { ruleLength: string };

/** The notices words with the consent date as a «{day}» slot. */
export type NotificationWords = Omit<Words["notifications"], "commercialGranted"> & {
  commercialGranted: string;
};

/** The deletion terms' words. */
export type DeletionTermsWords = Pick<
  Words["deletion"],
  "erasedTitle" | "erased" | "keptTitle" | "kept" | "afterTitle" | "after"
>;

const initial: ActionState = {};

/**
 * «Revise su correo» after a sign-up, or a sign-in before the address is
 * confirmed. In Spanish, next-kit's panel with the answer inside it, as it
 * was. In English, the answer (already English: account-actions `inLocale`)
 * stands alone, and the Spanish-only panel follows inside KeptSpanish, so no
 * block mixes the two languages.
 */
function ConfirmEmailStep({
  email,
  message,
  tone,
  keptSpanish,
}: {
  email: string;
  message?: string;
  tone: "success" | "danger";
  keptSpanish: string;
}) {
  const locale = useLocale();
  if (locale !== "en") return <ConfirmEmailPanel email={email} tone={tone} message={message} />;
  return (
    <div className="flex flex-col gap-4">
      {message ? <Notice kind={tone === "danger" ? "err" : "ok"}>{message}</Notice> : null}
      <KeptSpanish locale={locale} note={keptSpanish}>
        <ConfirmEmailPanel email={email} tone={tone} />
      </KeptSpanish>
    </div>
  );
}

/** The minimum the sign-up rules show (next-kit auth-rules PASSWORD_MIN_LENGTH). */
const PASSWORD_MIN = 8;

const LINK = "text-(--yt-link) underline underline-offset-3";

/** T13: e-mail, password with «Mostrar», «Ingresar», then «¿Olvidó su contraseña?». */
export function SignInForm({
  returnTo,
  notice,
  words,
  sentTo,
  humanCheck,
  keptSpanish,
}: {
  returnTo: string;
  /** Why the person is here again (their session ended), already in words. */
  notice?: string | null;
  words: Words["signIn"];
  /** «Lo enviamos a {email}.» */
  sentTo: string;
  humanCheck: string;
  /** shell.language.keptSpanish (said above the Spanish-only confirmation step on an English page). */
  keptSpanish: string;
}) {
  const [state, formAction] = useActionState(signIn, initial);
  const id = useId();
  const t = words;
  if (state.step === "confirm-email" && state.values?.email) {
    return (
      <ConfirmEmailStep
        email={state.values.email}
        tone="danger"
        message={`${state.error ?? ""} ${fill(sentTo, "email", state.values.email)}`}
        keptSpanish={keptSpanish}
      />
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-4" data-testid="sign-in-form">
      {notice && !state.error ? (
        <Notice kind="info" title={t.endedTitle}>
          {notice}
        </Notice>
      ) : null}
      <FormResult state={state} />
      <input type="hidden" name="siguiente" value={returnTo} />
      <FieldInput
        id={`${id}-email`}
        label={t.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
      />
      <PasswordField
        id={`${id}-password`}
        label={t.password}
        showLabel={t.show}
        hideLabel={t.hide}
        name="password"
        autoComplete="current-password"
      />
      <HumanCheck resetKey={state} legend={humanCheck} />
      <ShopSubmit block pendingLabel={t.submitting}>
        {t.submit}
      </ShopSubmit>
      <Link
        href="/recuperar"
        className={cx("inline-flex min-h-(--yt-target) items-center self-start", TYPE.body, LINK)}
      >
        {t.forgot}
      </Link>
    </form>
  );
}

/** The password rules, ticked off as the person types; each line says in words whether it is met. */
function PasswordRules({ password, words }: { password: string; words: SignUpWords }) {
  const lengthOk = [...password].length >= PASSWORD_MIN;
  const rows = [
    { text: words.ruleLength, ok: lengthOk, checked: true },
    { text: words.ruleGuess, ok: true, checked: false },
  ];
  return (
    <ul className={cx("flex flex-col gap-1", TYPE.small)} aria-label={words.rulesLabel}>
      {rows.map((row) => {
        const done = row.checked && row.ok;
        return (
          <li key={row.text} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className={cx(
                "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-(--yt-radius-round) border-2",
                done
                  ? "border-(--yt-success) bg-(--yt-success) text-(--yt-on-success)"
                  : "border-(--yt-edge)",
              )}
            >
              {done ? "✓" : ""}
            </span>
            <span className={done ? "text-(--yt-ink)" : "text-(--yt-ink-muted)"}>
              {row.text}
              {row.checked ? (
                <span className="sr-only">{row.ok ? words.ruleMet : words.ruleNotMet}</span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** T13 «Crear su cuenta»: name, e-mail, password with its rules, the unticked consent box. */
export function SignUpForm({
  returnTo,
  words,
  humanCheck,
  keptSpanish,
}: {
  returnTo: string;
  words: SignUpWords;
  humanCheck: string;
  /** shell.language.keptSpanish (see SignInForm). */
  keptSpanish: string;
}) {
  const [state, formAction] = useActionState(signUp, initial);
  const [password, setPassword] = useState("");
  const id = useId();
  const t = words;
  if (state.step === "confirm-email" && state.values?.email) {
    return (
      <ConfirmEmailStep
        email={state.values.email}
        tone="success"
        message={state.ok}
        keptSpanish={keptSpanish}
      />
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-4" data-testid="sign-up-form">
      <FormResult state={state} />
      <input type="hidden" name="siguiente" value={returnTo} />
      <FieldInput
        id={`${id}-name`}
        label={t.fullName}
        name="fullName"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName}
      />
      <FieldInput
        id={`${id}-email`}
        label={t.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.values?.email}
      />
      <FieldInput
        id={`${id}-password`}
        label={t.password}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <PasswordRules password={password} words={t} />
      {/* Unticked by default: consent has to be something the person does. */}
      <Check
        id={`${id}-acepta`}
        name="acepta"
        required
        label={
          <span>
            {t.acceptBefore}
            <Link href="/ayuda#terminos" className={LINK}>
              {t.terms}
            </Link>
            {t.acceptMiddle}
            <Link href="/ayuda#privacidad" className={LINK}>
              {t.privacy}
            </Link>
            {t.acceptAfter}
          </span>
        }
      />
      <HumanCheck resetKey={state} legend={humanCheck} />
      <ShopSubmit block pendingLabel={t.submitting}>
        {t.submit}
      </ShopSubmit>
    </form>
  );
}

/** «Sus datos»: name and phone. */
export function ProfileForm({
  fullName,
  phone,
  words,
}: {
  fullName: string;
  phone: string;
  words: Words["account"]["profile"];
}) {
  const [state, action] = useActionState(updateProfile, initial);
  const id = useId();
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormResult state={state} />
      <FieldInput
        id={`${id}-name`}
        label={words.fullName}
        name="fullName"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName ?? fullName}
      />
      <FieldInput
        id={`${id}-phone`}
        label={words.phone}
        optionalMark={words.optional}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={words.phonePlaceholder}
        defaultValue={state.values?.phone ?? phone}
      />
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
        {words.noticesBefore}
        <Link href="/cuenta/notificaciones" className={LINK}>
          {words.noticesLink}
        </Link>
        {words.noticesAfter}
      </p>
      <div>
        <ShopSubmit kind="outline" pendingLabel={words.saving}>
          {words.save}
        </ShopSubmit>
      </div>
    </form>
  );
}

export interface NotificationValues {
  /** Sent back on save, so a save from an out-of-date tab is refused. */
  version: number;
  email_enabled: boolean;
  email_locked: boolean;
  whatsapp_enabled: boolean;
  sms_enabled: boolean;
  push_enabled: boolean;
  phone: string | null;
  commercial: { opt_in: boolean; granted_at: string | null };
}

/**
 * §8.1 web cuenta/notificaciones: `.check` rows, no switch (§5.27); the
 * result at the top; the legal sentence under the boxes; one «Guardar avisos».
 */
export function NotificationForm({
  settings,
  words,
}: {
  settings: NotificationValues;
  words: NotificationWords;
}) {
  const [state, formAction] = useActionState(saveNotificationSettings, initial);
  const locale = useLocale();
  const v = state.values;
  const on = (name: string, fallback: boolean) => (v ? v[name] === "on" : fallback);
  const granted = settings.commercial.opt_in && settings.commercial.granted_at;
  return (
    <form action={formAction} className="flex flex-col gap-6" data-testid="notification-settings">
      <FormResult state={state} />
      <input type="hidden" name="version" value={settings.version} />
      <Fieldset legend={words.channelsLegend}>
        <Check
          id="aviso-email"
          name="email"
          label={words.email}
          description={settings.email_locked ? words.emailLocked : words.emailHint}
          defaultChecked={settings.email_locked ? true : on("email", settings.email_enabled)}
          disabled={settings.email_locked}
        />
        {settings.email_locked ? <input type="hidden" name="emailLocked" value="1" /> : null}
        <Check
          id="aviso-whatsapp"
          name="whatsapp"
          label={words.whatsapp}
          description={words.whatsappHint}
          defaultChecked={on("whatsapp", settings.whatsapp_enabled)}
        />
        <Check
          id="aviso-sms"
          name="sms"
          label={words.sms}
          description={words.smsHint}
          defaultChecked={on("sms", settings.sms_enabled)}
        />
        <Check
          id="aviso-push"
          name="push"
          label={words.push}
          description={words.pushHint}
          defaultChecked={on("push", settings.push_enabled)}
        />
        <FieldInput
          id="aviso-phone"
          className="mt-3 max-w-sm"
          label={words.phone}
          hint={words.phoneHint}
          optionalMark={words.optional}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={words.phonePlaceholder}
          defaultValue={v?.phone ?? settings.phone?.replace("+506", "") ?? ""}
        />
      </Fieldset>
      <Fieldset legend={words.commercialLegend}>
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.commercialIntro}</p>
        <Check
          id="aviso-commercial"
          name="commercial"
          label={words.commercial}
          description={
            granted
              ? fill(
                  words.commercialGranted,
                  "day",
                  formatDay(granted, { form: "long", year: true, locale }),
                )
              : words.commercialNone
          }
          defaultChecked={on("commercial", settings.commercial.opt_in)}
        />
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.legal}</p>
      </Fieldset>
      <div>
        <ShopSubmit pendingLabel={words.saving}>{words.save}</ShopSubmit>
      </div>
    </form>
  );
}

/**
 * What deleting an account erases and what the law makes Yuntera keep (the
 * same words as next-kit's DeletionTerms, which the other websites show).
 * On /cuenta/eliminar and on the public /ayuda/eliminar-cuenta.
 */
export function DeletionTerms({ words }: { words: DeletionTermsWords }) {
  return (
    <div className="flex flex-col gap-6" data-testid="deletion-terms">
      <div className="flex flex-col gap-2">
        <h2 className={cx(TYPE.h3, "text-(--yt-ink)")}>{words.erasedTitle}</h2>
        <ul className={cx(TYPE.body, "flex list-disc flex-col gap-1 pl-5 text-(--yt-ink)")}>
          {words.erased.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className={cx(TYPE.h3, "text-(--yt-ink)")}>{words.keptTitle}</h2>
        <p className={cx(TYPE.body, "max-w-prose text-(--yt-ink)")}>{words.kept}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h2 className={cx(TYPE.h3, "text-(--yt-ink)")}>{words.afterTitle}</h2>
        <p className={cx(TYPE.body, "max-w-prose text-(--yt-ink)")}>{words.after}</p>
      </div>
    </div>
  );
}
