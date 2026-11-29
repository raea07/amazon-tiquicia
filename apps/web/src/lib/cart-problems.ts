import "server-only";
import { formatQuantity } from "@yuntera/core";
import type { Locale } from "@yuntera/i18n";
import type { CartItem } from "@/lib/cart";
import { publicApi } from "@/lib/supabase";
import { wordsFor } from "@/lib/words";

/**
 * When the database refuses an order because a product ran out or is no
 * longer on sale, the shopper is owed which one and what to do next, not a
 * general "one of the products". Read the cart again and name each line that
 * cannot be bought as it is: gone (change it to another shop's offer or
 * remove it, on the cart page) or fewer units left than asked. Null when
 * every line looks fine again (the caller then shows the database's message).
 * The sentence is in the language of the page that placed the order.
 */
export async function describeCartProblem(
  cart: CartItem[],
  locale: Locale,
): Promise<string | null> {
  const words = wordsFor(locale).purchase.actions.problem;
  const lines = await publicApi().cartLines(cart.map((item) => item.offerId));
  const quantityOf = new Map(cart.map((item) => [item.offerId, item.quantity]));
  const problems: string[] = [];
  let gone = false;
  for (const line of lines) {
    const name = line.title ? words.quoted(line.title) : words.someProduct;
    const shop = line.seller_name ? words.ofShop(line.seller_name) : "";
    const quantity = quantityOf.get(line.offer_id) ?? 1;
    if (!line.buyable) {
      gone = true;
      problems.push(
        line.seller_name && line.available === 0
          ? words.noneLeft(name, shop)
          : words.offSale(name, shop),
      );
    } else if (quantity > line.available) {
      problems.push(words.fewLeft(name, shop, formatQuantity(line.available, "unit", { locale })));
    }
  }
  if (problems.length === 0) return null;
  const list = problems.join("; ");
  return gone ? words.gone(list) : words.quantity(list);
}
