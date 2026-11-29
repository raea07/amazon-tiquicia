import type { Metadata } from "next";
import { Suspense } from "react";
import { loadOrder } from "@/components/orders/order-data";
import { OrderLoading, OrderTemplate } from "@/components/orders/order-template";
import { requireViewer } from "@/lib/session";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const words = await getWords();
  return { title: words.orders.meta.order, robots: { index: false } };
}

/**
 * The shopper's order page (T5): this file reads the request and the data;
 * components/orders/order-template.tsx draws it and its states.
 */
export default function OrderPage(props: PageProps<"/[lang]/pedidos/[numero]">) {
  return (
    <div className="shell py-8">
      <Suspense fallback={<OrderLoading />}>
        <Order {...props} />
      </Suspense>
    </div>
  );
}

async function Order({ params, searchParams }: PageProps<"/[lang]/pedidos/[numero]">) {
  const [{ numero }, query] = await Promise.all([params, searchParams]);
  await requireViewer(`/pedidos/${numero}`);
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const view = await loadOrder(numero, words.orders);
  const pago = Array.isArray(query.pago) ? query.pago[0] : query.pago;
  return (
    <OrderTemplate
      view={view}
      words={words}
      locale={locale}
      query={{ nuevo: query.nuevo === "1", pago: pago ?? null }}
    />
  );
}
