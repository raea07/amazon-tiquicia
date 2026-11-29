import { localePath, type WebMessages } from "@yuntera/i18n";
import { Breadcrumbs, Pager } from "@yuntera/ui";
import { getLocale } from "@/lib/words";

/**
 * The breadcrumb of a shop page (SISTEMA.md §5.21): «Inicio», then each
 * level as a 44 px link, the current page as text with `aria-current`.
 * Named by the shell's words («Ruta», the name the journeys find it by).
 * Write each level's `href` in its Spanish form: it gets the page's language here.
 */
export async function ShopBreadcrumb({
  words,
  trail,
  className,
}: {
  words: WebMessages["shell"];
  /** The levels after «Inicio», the last one the current page (its `href` is ignored). */
  trail: readonly { key: string; label: string; href?: string }[];
  className?: string;
}) {
  const locale = await getLocale();
  const items = [{ key: "inicio", label: words.breadcrumb.home, href: "/" }, ...trail].map(
    (item) => (item.href ? { ...item, href: localePath(locale, item.href) } : item),
  );
  return <Breadcrumbs label={words.breadcrumb.label} items={items} className={className} />;
}

/**
 * The pager of a shop list (§5.29): what is shown in words, «Anterior» and
 * «Siguiente» as 44 px outline buttons (Anterior disabled on page 1). When
 * everything fits on one page it says so in one sentence, without buttons.
 * `href(page)` writes the address of a page (the list's own search
 * parameters), in its Spanish form: it gets the page's language here;
 * `noun` is the plural of what is listed («productos»).
 */
export async function ShopPager({
  shared,
  label,
  page,
  pageSize,
  total,
  noun,
  href,
}: {
  shared: WebMessages["shared"];
  /** The pager's accessible name («Páginas de resultados»). */
  label: string;
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  href: (page: number) => string;
}) {
  const locale = await getLocale();
  const pageHref = (n: number) => localePath(locale, href(n));
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) {
    return <Pager label={label} summary={shared.pager.single(total, noun)} />;
  }
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <Pager
      label={label}
      summary={shared.pager.summary(from, to, total, noun, page, pages)}
      previous={{ href: page > 1 ? pageHref(page - 1) : null, label: shared.pager.previous }}
      next={{ href: page < pages ? pageHref(page + 1) : null, label: shared.pager.next }}
    />
  );
}
