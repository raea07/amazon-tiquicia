import { VerifyPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { signOut } from "@/app/account-actions";
import { ClosedHeader } from "@/components/shell/closed-header";

export const metadata: Metadata = { title: "Verificación en dos pasos", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/[lang]/verificar">) {
  return (
    <>
      <ClosedHeader back="shop" />
      <VerifyPage searchParams={searchParams} signOut={signOut} />
    </>
  );
}
