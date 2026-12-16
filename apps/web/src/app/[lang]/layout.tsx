import { appThemeColor, brand, light } from "@yuntera/brand";
import { htmlLang, LOCALES } from "@yuntera/i18n";
import { fontClassName } from "@yuntera/next-kit/fonts";
import { SkipLink } from "@yuntera/ui";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { LanguageOffer } from "@/components/shell/language-offer";
import { LocaleProvider } from "@/components/shell/locale";
import { SITE_URL } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";
import "../globals.css";

/** The id of the page's main content: the skip link's target. */
const MAIN_ID = "contenido";

/**
 * The two languages of the root segment (D8): every page is prepared once in
 * Spanish (served at today's addresses) and once in English (at /en…).
 */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${brand.name} — ${brand.taglines[locale === "en" ? "en" : "es-CR"].primary}`,
      template: `%s · ${brand.name}`,
    },
    description: shell.meta.description,
    applicationName: brand.name,
    openGraph: {
      siteName: brand.name,
      locale: locale === "en" ? "en_US" : "es_CR",
      type: "website",
    },
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = {
  themeColor: light[appThemeColor.web],
  width: "device-width",
  initialScale: 1,
};

/**
 * The shop's frame (SISTEMA.md §7): the skip link, the header, the page in
 * `main`, the footer. The shop stays light (§2, §18: «The web stays light»):
 * no dark appearance is switched on. Every word comes from the messages
 * (lib/words.ts), in the language of the address: `[lang]` is the root
 * segment (the proxy serves today's addresses as `es` and `/en…` as `en`).
 * The one-line offer of the other language (D7 A) sits above the header for a
 * browser that puts the other language first, and in the footer for everyone.
 */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  return (
    <html lang={htmlLang(locale)} className={fontClassName}>
      <body className="flex min-h-dvh flex-col antialiased">
        <LocaleProvider locale={locale}>
          <SkipLink href={`#${MAIN_ID}`} label={words.shared.shell.skipToContent} />
          <Suspense fallback={null}>
            <LanguageOffer
              locale={locale}
              label={words.shell.language.offerOther}
              regionLabel={words.shell.language.offerRegion}
            />
          </Suspense>
          <Header />
          <main id={MAIN_ID} className="flex-1">
            {children}
          </main>
          <Footer />
        </LocaleProvider>
      </body>
    </html>
  );
}
