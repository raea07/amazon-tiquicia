import { localePath } from "@yuntera/i18n";
import { NewPasswordPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import { getLocale, getWords } from "@/lib/words";

/** The last step of a reset (T13). The page and its form are next-kit's, still Spanish only. */
export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.newMetaTitle, robots: { index: false } };
}

export default async function Page() {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  return (
    <>
      <ClosedHeader back="shop" />
      <KeptSpanish locale={locale} note={shell.language.keptSpanish}>
        <NewPasswordPage home={localePath(locale, "/")} />
      </KeptSpanish>
    </>
  );
}
