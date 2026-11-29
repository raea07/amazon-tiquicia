import { RecoveryPage } from "@yuntera/next-kit/account";
import type { Metadata } from "next";
import { ClosedHeader } from "@/components/shell/closed-header";
import { getWords } from "@/lib/words";

/**
 * «Restablecer su contraseña» (T13 recovery). The page, its form and its
 * actions are next-kit's, shared by the four websites and still Spanish only
 * (see needsFromOthers of the account rebuild): the shop gives it the closed
 * header and its title here.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.recovery.metaTitle, robots: { index: false } };
}

export default function Page() {
  return (
    <>
      <ClosedHeader back="shop" />
      <RecoveryPage />
    </>
  );
}
