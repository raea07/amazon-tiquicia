import { brand } from "@yuntera/brand";
import { complaintCategories } from "@yuntera/core";
import { cx, PageHead, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ComplaintForm } from "@/components/complaint-form";
import { complaintPromise } from "@/components/orders/core-words";
import { ShopBreadcrumb } from "@/components/shared/navigation";
import { LoadingBlocks } from "@/components/shared/states";
import { requireViewer } from "@/lib/session";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.orders.meta.complaint, robots: { index: false } };
}

const ORDER_NUMBER = /^YT-\d{4,12}$/;

/**
 * The free complaint form the help page and customer-service.md promise,
 * linked from the footer of every page and from each order's page
 * (?pedido=YT-…). Filing needs an account; a visitor is sent to sign in and
 * brought back here. A short form (T10, 720 wide): the promise, the form,
 * then where else to turn.
 */
export default async function ComplaintPage({ searchParams }: PageProps<"/[lang]/reclamo">) {
  const words = await getWords();
  const w = words.orders;
  return (
    <div className="shell flex max-w-3xl flex-col gap-6 py-8">
      <ShopBreadcrumb
        words={words.shell}
        trail={[
          { key: "cuenta", label: w.crumbs.account, href: "/cuenta" },
          { key: "reclamo", label: w.crumbs.complaint },
        ]}
      />
      <PageHead level="shop" title={w.complaint.title}>
        <span data-testid="complaint-promise">{complaintPromise(w)}</span>
      </PageHead>
      <div className="border-t-2 border-(--yt-ink) pt-6">
        <Suspense fallback={<LoadingBlocks lines={6} />}>
          <Complaint searchParams={searchParams} />
        </Suspense>
      </div>
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
        {w.complaint.elsewhere(brand.support.email)}
      </p>
    </div>
  );
}

async function Complaint({ searchParams }: Pick<PageProps<"/[lang]/reclamo">, "searchParams">) {
  const query = await searchParams;
  const raw = Array.isArray(query.pedido) ? query.pedido[0] : query.pedido;
  const orderNumber = raw && ORDER_NUMBER.test(raw) ? raw : null;
  await requireViewer(orderNumber ? `/reclamo?pedido=${orderNumber}` : "/reclamo");
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const w = words.orders.complaint;
  return (
    <ComplaintForm
      orderNumber={orderNumber}
      words={{
        category: w.category,
        chooseCategory: w.chooseCategory,
        categories: complaintCategories(locale),
        orderNumber: w.orderNumber,
        orderNumberHint: w.orderNumberHint,
        description: w.description,
        descriptionHint: w.descriptionHint,
        optional: words.shared.form.optional,
        submit: w.submit,
        pending: w.sending,
        myCases: w.myCases,
      }}
    />
  );
}
