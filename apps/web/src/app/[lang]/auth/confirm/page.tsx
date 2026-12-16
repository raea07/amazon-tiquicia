import { ConfirmLinkPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.confirmMetaTitle, robots: { index: false } };
}

// Where the links in Yuntera's e-mails land; see ConfirmLinkPage (next-kit,
// still Spanish only).
export default function Page({ searchParams }: PageProps<"/[lang]/auth/confirm">) {
  return (
    <>
      <ClosedHeader back="shop" />
      <ConfirmLinkPage searchParams={searchParams} />
    </>
  );
}
