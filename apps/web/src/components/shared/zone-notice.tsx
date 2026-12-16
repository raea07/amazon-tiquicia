import type { WebMessages } from "@yuntera/i18n";
import { carretaButtonClass, Notice } from "@yuntera/ui";
import type { Route } from "next";
import Link from "@/components/shell/link";

/**
 * The zone notice (SISTEMA.md §5.4): a page that cannot deliver to the
 * shopper's district says so once, as a `warn` notice with what to do next
 * and a link to choose another district. Used by the product page, the cart
 * and checkout. `returnTo` is where /zona sends the shopper back (a path of
 * the shop; /zona checks it with safeReturnPath).
 */
export function ZoneNotice({
  words,
  returnTo,
  title,
  className,
}: {
  words: WebMessages["shell"];
  returnTo: string;
  /** A sentence of the page's own, when it says more than «Por ahora no entregamos en su zona». */
  title?: string;
  className?: string;
}) {
  return (
    <Notice
      kind="warn"
      title={title ?? words.zone.title}
      className={className}
      data-testid="zone-notice"
      action={
        <Link
          href={`/zona?siguiente=${encodeURIComponent(returnTo)}` as Route}
          className={carretaButtonClass({ kind: "linkButton" })}
        >
          {words.zone.action}
        </Link>
      }
    >
      {words.zone.body}
    </Notice>
  );
}
