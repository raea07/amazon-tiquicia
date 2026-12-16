"use client";

import { localePath } from "@yuntera/i18n";
import type { Route } from "next";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "./locale";

type Props = ComponentProps<typeof NextLink>;

/**
 * The shop's link: `next/link` with the address in the page's language
 * (D8). On an English page `<Link href="/carrito">` leads to /en/carrito; on
 * a Spanish page to /carrito, as today. Write every internal address in its
 * Spanish form and let this add the prefix: never write "/en" by hand.
 * Addresses of other sites, fragments ("#…") and addresses that already name
 * a language are left as they are.
 *
 * Every file of apps/web imports this instead of `next/link`
 * (`import Link from "@/components/shell/link"`), server and client
 * components alike: the language comes from the LocaleProvider of the root
 * layout.
 */
export default function Link({ href, ...rest }: Props) {
  const locale = useLocale();
  const to =
    typeof href === "string"
      ? (localePath(locale, href) as Route)
      : typeof href.pathname === "string"
        ? { ...href, pathname: localePath(locale, href.pathname) }
        : href;
  return <NextLink href={to} {...rest} />;
}
