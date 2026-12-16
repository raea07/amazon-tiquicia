import { localePath } from "@yuntera/i18n";
import { ConfirmLinkPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.confirmMetaTitle, robots: { index: false } };
}

// Where the links in Yuntera's e-mails land; see ConfirmLinkPage (next-kit,
// drawn in the page's language).
export default async function Page({ searchParams }: PageProps<"/[lang]/auth/confirm">) {
  const locale = await getLocale();
  return (
    <>
      <ClosedHeader back="shop" />
      <ConfirmLinkPage
        searchParams={searchParams}
        locale={locale}
        path={(to) => localePath(locale, to)}
      />
    </>
  );
}
