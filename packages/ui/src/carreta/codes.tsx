/**
 * §3 rules 7 and 8: a button or a stamp wraps between words only, and an
 * order or parcel code is one word. Browsers may break after a hyphen, so
 * «YT-000008» would split into «YT-» and «000008» on a narrow line (§19.4
 * lists «Cancelar el pedido YT-100018»). Each code written in a string child
 * is put in a span that never wraps; the text itself (what a screen reader
 * or a journey reads) is unchanged.
 */

import { Children, Fragment, type ReactNode } from "react";

/** An order, parcel or box code: two or more capitals, a hyphen, then letters or digits. */
const CODE = /\b[A-Z]{2,}-[0-9A-Z][0-9A-Z-]*\b/g;

function keepInString(text: string, key: string): ReactNode {
  CODE.lastIndex = 0;
  if (!CODE.test(text)) return text;
  CODE.lastIndex = 0;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(CODE)) {
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <span key={`${key}-${at}`} className="whitespace-nowrap" data-whole="">
        {match[0]}
      </span>,
    );
    last = at + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <Fragment key={key}>{parts}</Fragment>;
}

/** The children with every code in a direct string child kept on one line. */
export function keepCodesWhole(children: ReactNode): ReactNode {
  if (typeof children === "string") return keepInString(children, "c");
  if (!Array.isArray(children)) return children;
  return Children.map(children, (child, index) =>
    typeof child === "string" ? keepInString(child, `c${index}`) : child,
  );
}
