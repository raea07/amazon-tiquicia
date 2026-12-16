"use server";

/**
 * What a shopper changes from the catalogue pages, as Server Actions: putting
 * a product in the cart (product page) and choosing the delivery zone (/zona).
 * Owned by the catalogue pages. Each action re-reads what it needs, validates
 * its input and answers with text safe to show.
 */

import { localePath } from "@yuntera/i18n";
import type { ActionState } from "@yuntera/next-kit/server";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  type CartItem,
  MAX_LINES,
  MAX_UNITS_PER_LINE,
  readCart,
  writeCart,
  writeLocation,
} from "@/lib/cart";
import { safeReturnPath } from "@/lib/session";
import { actionLocale } from "@/lib/words";

const addSchema = z.object({
  offerId: z.uuid(),
  quantity: z.coerce.number().int().min(1).max(MAX_UNITS_PER_LINE),
});

export async function addToCart(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = addSchema.safeParse({
    offerId: formData.get("offerId"),
    quantity: formData.get("quantity") ?? 1,
  });
  if (!parsed.success) return { error: "Elija una cantidad válida." };

  const cart = await readCart();
  const existing = cart.find((line) => line.offerId === parsed.data.offerId);
  if (!existing && cart.length >= MAX_LINES) {
    return { error: "Su carrito está lleno. Complete este pedido antes de agregar más productos." };
  }
  const quantity = Math.min((existing?.quantity ?? 0) + parsed.data.quantity, MAX_UNITS_PER_LINE);
  const next: CartItem[] = existing
    ? cart.map((line) => (line === existing ? { ...line, quantity } : line))
    : [...cart, { offerId: parsed.data.offerId, quantity }];
  await writeCart(next);

  if (formData.get("intent") === "buy")
    redirect(localePath(await actionLocale(), "/pagar") as Route);
  return { ok: "Agregado al carrito." };
}

export async function setLocation(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const postalCode = String(formData.get("postalCode") ?? "");
  if (!/^[1-7]\d{4}$/.test(postalCode))
    return { error: "Elija la provincia, el cantón y el distrito." };
  await writeLocation(postalCode);
  redirect(
    localePath(
      await actionLocale(),
      safeReturnPath(String(formData.get("siguiente") ?? "/")),
    ) as Route,
  );
}
