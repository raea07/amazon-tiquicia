"use client";

import { cx, Icon, TYPE } from "@yuntera/ui";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { type KitLocale, kitLocale, kitWords } from "../language";

/**
 * The optional human check on the forms that send a password or an e-mail to
 * Auth: Cloudflare Turnstile, which Supabase Auth verifies once its CAPTCHA
 * protection is switched on. It stays off (renders nothing) until the public
 * site key NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY is set when the app is built; the
 * runbook says how to turn both on together. Turnstile writes its token into a
 * hidden `cf-turnstile-response` field of the form, which the Server Action
 * passes to Auth as `captchaToken`.
 *
 * A token works once, so the check is reset whenever `resetKey` changes (pass
 * the form's last answer).
 */

interface Turnstile {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  reset(widget: string): void;
  remove(widget: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("The human check could not load."));
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * §5.32: the human check's own labelled block, directly above the form's
 * final button: its legend, the error (above, as every field's), then the
 * check itself. `id` is what the error summary's link moves to.
 */
export function HumanCheckFrame({
  id,
  legend,
  error,
  children,
}: {
  id: string;
  /** «Confirme que es una persona». */
  legend: string;
  /** The same words as the error summary's line, when the check failed. */
  error?: string | null;
  /** The check (the provider's widget), or a stand-in on the story page. */
  children: ReactNode;
}) {
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      className="flex min-w-0 flex-col gap-2 rounded-(--yt-radius-control) border-2 border-(--yt-edge) p-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-(--yt-ring)"
      data-human-check=""
    >
      <legend className={cx(TYPE.label, "float-left w-full text-(--yt-ink)")}>{legend}</legend>
      {error ? (
        <p className={cx(TYPE.label, "flex items-start gap-2 text-(--yt-danger)")}>
          <Icon name="alerta" size={20} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </p>
      ) : null}
      {children}
    </fieldset>
  );
}

export function HumanCheck({
  resetKey,
  legend,
  error,
  locale,
}: {
  resetKey?: unknown;
  /** §5.32: the block's legend (by default «Confirme que es una persona», in `locale`). */
  legend?: string;
  error?: string | null;
  /** The page's language, Spanish unless "en": the legend and the check's own words. */
  locale?: KitLocale;
}) {
  const language = kitLocale(locale);
  const id = useId();
  const siteKey = process.env.NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY;
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widget.current = window.turnstile.render(box.current, {
          sitekey: siteKey,
          language,
          "response-field-name": "cf-turnstile-response",
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey, language]);

  useEffect(() => {
    if (resetKey !== undefined && widget.current) window.turnstile?.reset(widget.current);
  }, [resetKey]);

  if (!siteKey) return null;
  return (
    <HumanCheckFrame
      id={`human-check-${id.replace(/:/g, "")}`}
      legend={legend ?? kitWords(language).humanCheck.legend}
      error={error}
    >
      <div ref={box} className="min-h-16" />
    </HumanCheckFrame>
  );
}
