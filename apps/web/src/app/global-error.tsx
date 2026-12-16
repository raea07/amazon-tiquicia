"use client";

import { appThemeColor, light } from "@yuntera/brand";
import { htmlLang, webWords } from "@yuntera/i18n";
import { useReportError } from "@yuntera/next-kit/error-reports/pages";
import { fontClassName } from "@yuntera/next-kit/fonts";
import { YunteraLogo } from "@yuntera/ui";
import { ShopErrorScreen, useAddressLocale } from "@/components/shell/error-screen";
import "./globals.css";

/**
 * Shown when the shop's frame itself fails: it replaces the root layout, so
 * it brings the document, the fonts, the lockup and the theme colour, in the
 * language of the address. Never a code or a stack.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const told = useReportError(error);
  const locale = useAddressLocale();
  return (
    <html lang={htmlLang(locale)} className={fontClassName}>
      <body className="flex min-h-dvh flex-col antialiased">
        <meta name="theme-color" content={light[appThemeColor.web]} />
        <title>{webWords(locale).shell.states.errorTitle}</title>
        <header className="border-b border-(--yt-rule)">
          <div className="shell py-3">
            <YunteraLogo app="shop" size={26} />
          </div>
        </header>
        <main id="contenido" className="flex-1">
          <ShopErrorScreen onRetry={retry} told={told} locale={locale} />
        </main>
      </body>
    </html>
  );
}
