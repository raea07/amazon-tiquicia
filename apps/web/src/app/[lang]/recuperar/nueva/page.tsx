import { localePath } from "@yuntera/i18n";
import { NewPasswordPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { getLocale, getWords } from "@/lib/words";

/** The last step of a reset (T13). The page and its form are next-kit's, in the page's language. */
export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.newMetaTitle, robots: { index: false } };
}

export default async function Page() {
  const locale = await getLocale();
  return (
    <>
      <ClosedHeader back="shop" />
      <NewPasswordPage
        home={localePath(locale, "/")}
        locale={locale}
        path={(to) => localePath(locale, to)}
      />
    </>
  );
}
