import { appThemeColor, brand, light } from "@yuntera/brand";
import { fontClassName } from "@yuntera/next-kit/fonts";
import { SkipLink } from "@yuntera/ui";
import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { getLocale, getWords } from "@/lib/words";
import "../globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** The id of the page's main content: the skip link's target. */
const MAIN_ID = "contenido";

export async function generateMetadata(): Promise<Metadata> {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  return {
    metadataBase: new URL(siteUrl),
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
 * (lib/words.ts).
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  return (
    <html lang={locale === "en" ? "en" : "es-CR"} className={fontClassName}>
      <body className="flex min-h-dvh flex-col antialiased">
        <SkipLink href={`#${MAIN_ID}`} label={words.shared.shell.skipToContent} />
        <Header />
        <main id={MAIN_ID} className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
