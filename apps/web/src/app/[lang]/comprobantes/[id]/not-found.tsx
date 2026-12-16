import { OrderNotFoundView } from "@/components/orders/not-found-view";
import { getWords } from "@/lib/words";

/**
 * A document the signed-in shopper cannot see: one that does not exist and
 * someone else's look the same (the database answers «not found» for both).
 */
export default async function DocumentNotFound() {
  const { orders } = await getWords();
  return (
    <OrderNotFoundView
      title={orders.notFound.documentTitle}
      body={orders.notFound.documentBody}
      action={orders.notFound.toOrders}
    />
  );
}
