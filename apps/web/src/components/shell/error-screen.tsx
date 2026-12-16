"use client";

import { type Locale, localePath, webWords } from "@yuntera/i18n";
import { CarretaButton, carretaButtonClass, StateBlock } from "@yuntera/ui";
import { usePathname } from "next/navigation";

/**
 * The shop's error page body (SISTEMA.md §11, T14): the `!` disc, the title
 * as the page's h1, whose fault it is not, whether the team was told, what to
 * do if the shopper was paying, «Intentar de nuevo» and a way back to the
 * home page of the page's language. It never shows a code or a stack.
 *
 * The shop draws this itself instead of next-kit's ErrorScreen, which is
 * Spanish only and titles the page with an h2.
 */
export function ShopErrorScreen({
  onRetry,
  told,
  locale,
}: {
  onRetry?: () => void;
  /** Whether the report reached the error tracker (next-kit's useReportError). */
  told: boolean;
  locale: Locale;
}) {
  const t = webWords(locale).shell.states;
  return (
    <div className="shell max-w-160 py-12" data-testid="error-screen">
      <StateBlock
        picture="error"
        headingLevel={1}
        title={t.errorTitle}
        actions={
          <div className="flex flex-wrap gap-3">
            {onRetry ? (
              <CarretaButton kind="primary" onClick={onRetry}>
                {t.retry}
              </CarretaButton>
            ) : null}
            {/* A plain link on purpose: it reloads the shop from the start. */}
            <a href={localePath(locale, "/")} className={carretaButtonClass({ kind: "outline" })}>
              {t.backHome}
            </a>
          </div>
        }
      >
        {told ? `${t.errorNotYours} ${t.errorTeamTold} ` : `${t.errorNotYours} `}
        {t.errorPaying}
      </StateBlock>
    </div>
  );
}

/**
 * The language of the address in the browser: English under `/en`, Spanish
 * everywhere else (the proxy serves Spanish without a prefix). Used by the
 * error pages, which may have no layout around them to say it.
 */
export function useAddressLocale(): Locale {
  const path = usePathname() ?? "/";
  return path === "/en" || path.startsWith("/en/") ? "en" : "es";
}

