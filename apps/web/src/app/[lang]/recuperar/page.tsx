import { localePath } from "@yuntera/i18n";
import { RecoveryPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { getLocale, getWords } from "@/lib/words";

/**
 * «Restablecer su contraseña» (T13 recovery). The page, its form and its
 * actions are next-kit's, shared by the four websites; the shop gives it the
 * closed header, its title, and the page's language, so on /en the form,
 * its answers and its links are English (decision 86).
 */
export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.metaTitle, robots: { index: false } };
}

export default async function Page() {
  const locale = await getLocale();
  return (
    <>
      <ClosedHeader back="shop" />
      <RecoveryPage locale={locale} path={(to) => localePath(locale, to)} />
    </>
  );
}
