import { formatNumber } from "@yuntera/core";
import { cx, FOCUS_RING_INSET, Icon, KEEP, stepWithWeight, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { keepUnitsTogether } from "@/components/catalog-listing";
import { ProductGrid } from "@/components/shared/product-card";
import { EmptyState } from "@/components/shared/states";
import Link from "@/components/shell/link";
import { ShopStrip } from "@/components/shell/strip";
import { getMenuCategories, searchCatalog } from "@/lib/data";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

/** The home page's canonical and language versions (D8). */
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: languageAlternates(await getLocale(), "/") };
}

/** How many departments the phone shows before «Todas las categorías (14)» (T1). */
const PHONE_DEPARTMENTS = 6;

/** A department row of `.depts` (§2.3 inset ring: the rows are a list). */
const DEPT_ROW = cx(
  "flex min-h-(--yt-target) items-center justify-between gap-2 border-b border-(--yt-rule) px-1 text-(--yt-ink) no-underline hover:underline",
  FOCUS_RING_INSET,
);

/**
 * Home (T1, SISTEMA.md §8, `home.html`). Everything here is the same for
 * every visitor, so it is read through the cached catalogue functions and
 * prerendered: the page arrives complete. The words and the department
 * names follow the page's language; the catalogue reads are shared.
 *
 * At 390 px: the strip, «Departamentos» with six departments in two columns
 * (one under 360 px) and «Todas las categorías (14)», then «Hecho en Costa
 * Rica» two across. From 900 px: the department list as a 240 px column
 * beside the sections. The header's «Todas las categorías» leads to
 * `/#departamentos`, which shows every department on a phone too (the list
 * is the page's target then).
 */
export default async function HomePage() {
  const [categories, popular, madeHere, words, locale] = await Promise.all([
    getMenuCategories(),
    searchCatalog({ inStockOnly: true, limit: 8 }),
    searchCatalog({ madeInCr: true, inStockOnly: true, limit: 4 }),
    getWords(),
    getLocale(),
  ]);
  const home = words.catalogue.home;
  const departments = categories.filter((c) => !c.parent_slug && c.product_count > 0);

  return (
    <>
      <ShopStrip />
      <div className="shell py-6 desk:py-8">
        <h1 className="sr-only">{home.heading}</h1>
        <div className="flex flex-col gap-8 desk:grid desk:grid-cols-5 desk:items-start desk:gap-8">
          <nav
            id="departamentos"
            aria-labelledby="departamentos-titulo"
            className="group min-w-0 scroll-mt-(--yt-header-h) desk:col-span-1"
          >
            <h2 id="departamentos-titulo" className={cx(TYPE.section, "mb-2", KEEP.breakWord)}>
              {home.departments}
            </h2>
            <ul className="m-0 list-none p-0">
              <li>
                <Link
                  href="/#departamentos"
                  className={cx(
                    DEPT_ROW,
                    stepWithWeight("label", "font-bold"),
                    "border-b-2 border-(--yt-ink)",
                  )}
                >
                  <span className={KEEP.breakWord}>
                    {home.allDepartments(formatNumber(departments.length, { locale }))}
                  </span>
                  <Icon name="derecha" />
                </Link>
              </li>
            </ul>
            <ul className="m-0 grid list-none grid-cols-2 gap-x-4 p-0 max-narrow:grid-cols-1 desk:grid-cols-1">
              {departments.map((category, index) => (
                <li
                  key={category.slug}
                  className={
                    index >= PHONE_DEPARTMENTS ? "hidden group-target:block desk:block" : undefined
                  }
                >
                  <Link
                    href={`/c/${category.slug}` as Route}
                    className={cx(DEPT_ROW, stepWithWeight("label", "font-normal"))}
                  >
                    <span className={cx("min-w-0", KEEP.breakWord)}>
                      {locale === "en" ? category.name_en : category.name_es}
                    </span>
                    <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
                      {formatNumber(category.product_count, { locale })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-col desk:col-span-4">
            {madeHere.length === 0 && popular.length === 0 ? (
              <EmptyState title={home.emptyTitle}>{home.emptyBody}</EmptyState>
            ) : null}
            {madeHere.length > 0 ? (
              <section aria-labelledby="hecho-aqui" className="pb-8">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
                  <h2 id="hecho-aqui" className={cx(TYPE.section, KEEP.breakWord)}>
                    {home.madeHere}
                  </h2>
                  <Link
                    href="/c/hecho-en-cr"
                    className={cx(
                      "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3",
                      TYPE.body,
                    )}
                  >
                    {home.seeAll}
                  </Link>
                </div>
                <ProductGrid
                  products={madeHere.map(keepUnitsTogether)}
                  words={words.shell.card}
                  locale={locale}
                />
              </section>
            ) : null}

            {popular.length > 0 ? (
              <section
                aria-labelledby="populares"
                className="border-t border-(--yt-rule) pt-6 pb-8"
              >
                <h2 id="populares" className={cx(TYPE.section, "mb-3", KEEP.breakWord)}>
                  {home.popular}
                </h2>
                <ProductGrid
                  products={popular.map(keepUnitsTogether)}
                  words={words.shell.card}
                  locale={locale}
                />
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
