"use client";

import { useReportError } from "@yuntera/next-kit/error-reports/pages";
import { ShopErrorScreen } from "@/components/shell/error-screen";
import { useLocale } from "@/components/shell/locale";

/**
 * Shown when a page fails to render (SISTEMA.md §11, T14): the `!` disc, what
 * happened as the page's h1, whose fault it is not and what to do, with
 * «Intentar de nuevo» and a way back, in the page's language. It sits inside
 * the shop's frame (header and footer stay). The technical detail goes to the
 * logs, never to the shopper.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const told = useReportError(error);
  return <ShopErrorScreen onRetry={retry} told={told} locale={useLocale()} />;
}
