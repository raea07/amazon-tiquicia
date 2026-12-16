import { RecoveryPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";

export const metadata: Metadata = { title: "Restablecer su contraseña", robots: { index: false } };

export default function Page() {
  return (
    <>
      <ClosedHeader back="shop" />
      <RecoveryPage />
    </>
  );
}
