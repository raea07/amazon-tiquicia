import type { Locale } from "@yuntera/i18n";
import { Notice } from "@yuntera/ui";
import type { ReactNode } from "react";

/**
 * A part of an English page that is still Spanish only: next-kit's account
 * forms (recovery, new password, e-mail links and codes, password change,
 * deletion, the second step), whose words and actions live in that package.
 * On an English page it says so in English first, and marks the Spanish
 * part `lang="es-CR"` so a screen reader reads it with Spanish sounds
 * (WCAG 3.1.2). On a Spanish page it draws the part as it is.
 *
 * In both languages the part sits in `.kit-account`, whose rule in
 * globals.css lets next-kit's titles break a word longer than the line
 * (§3 rule 6), so «Restablecer su contraseña» at 200 % text on a 320 px
 * screen wraps instead of pushing the page sideways.
 *
 * No hooks: server and client components both use it.
 */
export function KeptSpanish({
  locale,
  note,
  children,
}: {
  locale: Locale;
  /** shell.language.keptSpanish, in the page's language. */
  note: string;
  children: ReactNode;
}) {
  if (locale !== "en") return <div className="kit-account">{children}</div>;
  return (
    <div className="kit-account flex flex-col gap-4" data-testid="kept-spanish">
      <Notice kind="info">{note}</Notice>
      <div lang="es-CR">{children}</div>
    </div>
  );
}
