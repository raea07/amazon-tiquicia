import "server-only";
import { formatQuantity } from "@yuntera/core";
import type { Locale } from "@yuntera/i18n";
import { cookies } from "next/headers";
import { z } from "zod";
import { type CartItem, MAX_LINES, MAX_UNITS_PER_LINE } from "@/lib/cart";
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
      problems.push(
        words.fewLeft(
          name,
          shop,
          formatQuantity(line.available, "unit", { locale }),
          line.available,
        ),
      );
    }
  }
  if (problems.length === 0) return null;
  const list = problems.join("; ");
  return gone ? words.gone(list) : words.quantity(list);
}

// ── The line just removed (§5.28) ───────────────────────────────────────────
//
// «Quitar» removes a line at once; the cart then shows «Quitó … del carrito.»
// with «Deshacer». What to put back is kept in a cookie of its own beside the
// cart's (an offer id, a quantity and the line's place, nothing else), so the
// cart cookie keeps its shape for every page that reads it. It lasts a few
// minutes: long enough for the page the shopper is looking at, not a promise
// for later. The next removal replaces it, undoing or placing an order clears it.

const REMOVED_COOKIE = "yt_cart_removed";
const REMOVED_MINUTES = 10;

const removedSchema = z.object({
  o: z.uuid(),
  q: z.number().int().min(1).max(MAX_UNITS_PER_LINE),
  i: z.number().int().min(0).max(MAX_LINES),
});

export interface RemovedLine {
  offerId: string;
  quantity: number;
  /** Where the line was in the cart, so «Deshacer» puts it back in its place. */
  index: number;
}

/** The line removed last, if it was removed in the last few minutes. */
export async function readRemovedLine(): Promise<RemovedLine | null> {
  const raw = (await cookies()).get(REMOVED_COOKIE)?.value;
  if (!raw) return null;
  try {
    // A cookie is user input: anything that does not parse is ignored.
    const value = removedSchema.parse(JSON.parse(raw));
    return { offerId: value.o, quantity: value.q, index: value.i };
  } catch {
    return null;
  }
}

/** Remembers the line «Quitar» just removed (call only from a Server Action). */
export async function writeRemovedLine(line: RemovedLine): Promise<void> {
  (await cookies()).set(
    REMOVED_COOKIE,
    JSON.stringify({ o: line.offerId, q: line.quantity, i: line.index }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: REMOVED_MINUTES * 60,
    },
  );
}

/** Forgets the removed line (call only from a Server Action). */
export async function clearRemovedLine(): Promise<void> {
  (await cookies()).delete(REMOVED_COOKIE);
}
