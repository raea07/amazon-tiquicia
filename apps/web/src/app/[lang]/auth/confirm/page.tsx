import { ConfirmLinkPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";

export const metadata: Metadata = { title: "Confirmar", robots: { index: false } };

// Where the links in Yuntera's e-mails land; see ConfirmLinkPage.
export default function Page({ searchParams }: PageProps<"/[lang]/auth/confirm">) {
  return (
    <>
      <ClosedHeader back="shop" />
      <ConfirmLinkPage searchParams={searchParams} />
    </>
  );
}
