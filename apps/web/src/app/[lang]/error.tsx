"use client";

import { ErrorScreen, useReportError } from "@yuntera/next-kit/error-reports/pages";
import { clientWords } from "@/components/shell/client-words";

/**
 * Shown when a page fails to render (SISTEMA.md §11, T14): the `!` disc,
 * what happened, whose fault it is not and what to do, with «Intentar de
 * nuevo» and a way back. It sits inside the shop's frame (header and footer
 * stay). The technical detail goes to the logs, never to the shopper.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const told = useReportError(error);
  return (
    <ErrorScreen onRetry={retry} told={told} advice={clientWords().shell.states.errorPaying} />
  );
}
