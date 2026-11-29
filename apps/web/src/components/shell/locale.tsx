"use client";

import type { ShopLocale } from "@yuntera/i18n";
import { createContext, type ReactNode, useContext } from "react";

const LocaleContext = createContext<ShopLocale>("es");

/**
 * Gives every client component below the page's language. The root layout
 * wraps the whole page in it, with the language of the address (the root
 * parameter), so it is part of the prepared shell and reads nothing of the
 * request.
 */
export function LocaleProvider({ locale, children }: { locale: ShopLocale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** The page's language, in a client component ("es" | "en"). */
export const useLocale = (): ShopLocale => useContext(LocaleContext);
