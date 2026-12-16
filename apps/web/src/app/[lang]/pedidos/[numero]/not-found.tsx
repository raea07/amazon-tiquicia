import { OrderNotFoundView } from "@/components/orders/not-found-view";
import { getWords } from "@/lib/words";

/**
 * An order the signed-in shopper cannot see: one that does not exist and
 * someone else's look the same (the database answers «not found» for both).
 */
export default async function OrderNotFound() {
  const { orders } = await getWords();
  return (
    <OrderNotFoundView
      title={orders.notFound.orderTitle}
      body={orders.notFound.orderBody}
      action={orders.notFound.toOrders}
    />
  );
}
