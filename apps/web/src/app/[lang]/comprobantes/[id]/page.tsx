import { ApiError, type InvoiceDetail } from "@yuntera/db";
import { localePath } from "@yuntera/i18n";
import { FiscalDocumentView } from "@yuntera/next-kit/fiscal-document";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShopBreadcrumb } from "@/components/shared/navigation";
import { LoadingBlocks } from "@/components/shared/states";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.orders.meta.document, robots: { index: false } };
}

/**
 * One of the shopper's electronic documents (T9 fiscal sub-template,
 * comprobante.html): the printable sheet of next-kit's FiscalDocumentView,
 * in the order and words of the tax format. The document keeps its Spanish
 * words and its date in both languages (§19.3); only the trail above it is
 * the page's.
 */
export default function InvoicePage(props: PageProps<"/[lang]/comprobantes/[id]">) {
  return (
    <div className="shell py-8">
      <Suspense fallback={<LoadingBlocks lines={8} />}>
        <Invoice {...props} />
      </Suspense>
    </div>
  );
}

async function Invoice({ params }: PageProps<"/[lang]/comprobantes/[id]">) {
  const { id } = await params;
  await requireViewer(`/comprobantes/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  let doc: InvoiceDetail;
  try {
    doc = await (await sessionApi()).invoiceDetail(id);
  } catch (error) {
    // Someone else's document and one that does not exist look the same.
    if (error instanceof ApiError && error.code === "invoice_not_found") notFound();
    throw error;
  }
  const c = words.orders.crumbs;
  return (
    <div className="flex flex-col gap-4">
      <ShopBreadcrumb
        words={words.shell}
        className="print:hidden"
        trail={[
          { key: "cuenta", label: c.account, href: "/cuenta" },
          ...(doc.order_number
            ? [
                {
                  key: "pedido",
                  label: c.order(doc.order_number),
                  href: `/pedidos/${doc.order_number}`,
                },
              ]
            : [{ key: "pedidos", label: c.orders, href: "/pedidos" }]),
          { key: "comprobante", label: c.document },
        ]}
      />
      <div className="max-w-4xl">
        {/* The files are served in the page's language (the route reads its own `lang`). */}
        <FiscalDocumentView
          doc={doc}
          filesBase={localePath(locale, `/comprobantes/${doc.id}`)}
          locale={locale}
        />
      </div>
    </div>
  );
}
