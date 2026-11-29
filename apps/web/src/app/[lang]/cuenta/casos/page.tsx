import { PageHead } from "@yuntera/ui";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CaseAnswers } from "@/components/case-answers";
import { ShopBreadcrumb } from "@/components/shared/navigation";
import { EmptyState, LoadingBlocks } from "@/components/shared/states";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.orders.meta.cases, robots: { index: false } };
}

/**
 * The shopper's reclamos, devoluciones and consultas, with what Yuntera
 * answered (T11 list, 720 wide). This is where an answer is read while no
 * message provider is connected; the messages only say there is one.
 */
export default async function CasesPage() {
  const words = await getWords();
  const w = words.orders;
  return (
    <div className="shell flex max-w-3xl flex-col gap-4 py-8">
      <ShopBreadcrumb
        words={words.shell}
        trail={[
          { key: "cuenta", label: w.crumbs.account, href: "/cuenta" },
          { key: "casos", label: w.crumbs.cases },
        ]}
      />
      <PageHead level="shop" title={w.cases.title}>
        {w.cases.intro}
      </PageHead>
      <Suspense fallback={<LoadingBlocks lines={6} />}>
        <Cases />
      </Suspense>
    </div>
  );
}

async function Cases() {
  await requireViewer("/cuenta/casos");
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const cases = await (await sessionApi()).myCases();
  await connection();
  if (cases.length === 0) {
    return (
      <EmptyState
        title={words.orders.cases.emptyTitle}
        action={{ href: "/reclamo", label: words.orders.cases.emptyAction }}
      >
        {words.orders.cases.emptyBody}
      </EmptyState>
    );
  }
  return (
    <CaseAnswers
      cases={cases}
      showOrder
      words={words.orders}
      locale={locale}
      now={new Date()}
      label={words.orders.cases.listLabel}
      heading="h2"
    />
  );
}
