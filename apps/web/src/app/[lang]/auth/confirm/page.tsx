import { ConfirmLinkPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.confirmMetaTitle, robots: { index: false } };
}

// Where the links in Yuntera's e-mails land; see ConfirmLinkPage (next-kit,
// still Spanish only).
export default async function Page({ searchParams }: PageProps<"/[lang]/auth/confirm">) {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  return (
    <>
      <ClosedHeader back="shop" />
      <KeptSpanish locale={locale} note={shell.language.keptSpanish}>
        <ConfirmLinkPage searchParams={searchParams} />
      </KeptSpanish>
    </>
  );
}
