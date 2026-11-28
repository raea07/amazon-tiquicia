"use client";

import { useEffect } from "react";

/**
 * Asks for the closed header (SISTEMA.md §7): lockup, «Ayuda» and one
 * «Volver» link, without the search, the account, the cart or the
 * departments. Checkout draws `<ClosedHeader back="cart" />` (back to the
 * cart) and the sign-in and recovery pages `<ClosedHeader back="shop" />`.
 *
 * It renders a hidden marker that the style rules of globals.css read before
 * the script runs, and while it is on screen it writes the same choice on
 * the root element, which those rules read afterwards (a page the framework
 * keeps hidden after a navigation cleans its choice up).
 */
export function ClosedHeader({ back }: { back: "cart" | "shop" }) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.shopClosed = back;
    return () => {
      if (root.dataset.shopClosed === back) delete root.dataset.shopClosed;
    };
  }, [back]);
  return <span data-shop-closed={back} hidden />;
}
