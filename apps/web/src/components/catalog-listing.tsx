import { formatQuantity } from "@yuntera/core";
import type { CatalogSearchInput, ShopBrand } from "@yuntera/db";
import type { WebMessages } from "@yuntera/i18n";
import {
  Check,
  carretaButtonClass,
  cx,
  FieldSelect,
  Fieldset,
  FOCUS_RING,
  Icon,
  KEEP,
  stepWithWeight,
  TYPE,
} from "@yuntera/ui";
import type { Route } from "next";
import { ShopBreadcrumb, ShopPager } from "@/components/shared/navigation";
import { ProductGrid } from "@/components/shared/product-card";
import { EmptyState, LoadingBlocks } from "@/components/shared/states";
import Link from "@/components/shell/link";
import { getBrands, searchCatalog } from "@/lib/data";
import { getLocale, getWords, pagePath } from "@/lib/words";

export const PAGE_SIZE = 24;

/**
 * The breadcrumb as one line of text: its 44 px links give back 10 px above
 * and below, so the line stays 24 px tall while each link keeps its target
 * (§5.21; the journeys measure both). Until packages/ui's Breadcrumbs does
 * it itself (needsFromOthers), the catalogue pages pass it.
 */
export const BREADCRUMB_LINE = "[&_a]:-my-2.5";

/** A number and the unit or counted word right after it, in a seller's product name. */
const NUMBER_AND_UNIT =
  /(\d(?:[.,]\d+)?)[ \t]+(?=(?:g|kg|mg|ml|L|cm|mm|m|km|W|V|%|GB|TB|MB|mAh|unidades|unidad|units?|tazas|piezas|velocidades|speeds|cups|pieces)(?![\p{L}\d]))/gu;

/**
 * A product name as the shop draws it: a number keeps the unit or counted
 * word after it on the same line («340 g», «3 unidades», «600 W»), as core's
 * formats do for the figures the shop writes (§3 rule 8). Names are the
 * sellers' text, so the no-break space is put in here, never stored.
 */
export function keepUnitsTogether<T extends { title: string }>(product: T): T {
  return { ...product, title: product.title.replace(NUMBER_AND_UNIT, "$1 ") };
}

/** The orders a list can take, as their addresses write them (`?orden=`). */
const SORTS = ["relevance", "price_asc", "price_desc", "rating", "newest"] as const;

export type SortKey = (typeof SORTS)[number];

/** The shape of a brand's address; anything else in `?marca=` is ignored. */
const BRAND_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ListingQuery {
  q?: string;
  categorySlug?: string;
  /** A brand's address (`?marca=`). */
  brand?: string;
  sort: SortKey;
  inStock: boolean;
  page: number;
}

/** Reads listing options from the URL, ignoring anything it does not recognise. */
export function parseListingParams(
  params: Record<string, string | string[] | undefined>,
  categorySlug?: string,
): ListingQuery {
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const sort = SORTS.find((key) => key === one(params.orden)) ?? "relevance";
  const page = Number.parseInt(one(params.pagina) ?? "1", 10);
  const brand = one(params.marca)?.trim().toLowerCase();
  return {
    q: one(params.q)?.trim().slice(0, 120) || undefined,
    categorySlug,
    brand: brand && BRAND_SLUG.test(brand) ? brand : undefined,
    sort,
    inStock: one(params.disponibles) === "1",
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 500) : 1,
  };
}

/** A list's address in its Spanish form (the shop's Link and pager add the language). */
function hrefFor(basePath: string, query: ListingQuery, overrides: Partial<ListingQuery>): string {
  const next = { ...query, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.brand) params.set("marca", next.brand);
  if (next.sort !== "relevance") params.set("orden", next.sort);
  if (next.inStock) params.set("disponibles", "1");
  if (next.page > 1) params.set("pagina", String(next.page));
  const text = params.toString();
  return text ? `${basePath}?${text}` : basePath;
}

/** A sub-category of the list (a category page's children). */
export interface ListingSubcategory {
  slug: string;
  name: string;
  count: number;
}

/**
 * The product list with filters (T2, SISTEMA.md §8, `lista.html`,
 * `lista-filtros.html`) for the search and category pages: the breadcrumb,
 * the title with what is shown, the filters column on band (sort first,
 * sub-categories, brand, availability), the applied filters as chips with
 * «Quitar todos», the grid (3 across beside the filters from 900 px, 2 under
 * it) and the pager sentence.
 *
 * Under 900 px the filters wait behind «Filtrar y ordenar (N)», a link to the
 * column (`#filtros`) that the style sheet shows when it is the page's target:
 * no script is needed, and every filter and order is a plain address
 * (`?marca=`, `?orden=`, `?disponibles=1`, `?pagina=`), so it can be shared,
 * kept and reached with the back button.
 */
export async function CatalogListing({
  basePath,
  query,
  title,
  trail,
  subcategories = [],
}: {
  basePath: string;
  query: ListingQuery;
  /** The page's h1. */
  title: string;
  /** The breadcrumb after «Inicio» (the last level is this page). */
  trail: readonly { key: string; label: string; href?: string }[];
  subcategories?: readonly ListingSubcategory[];
}) {
  const input: CatalogSearchInput = {
    query: query.q ?? null,
    categorySlug: query.categorySlug ?? null,
    brandSlug: query.brand ?? null,
    sort: query.sort,
    inStockOnly: query.inStock,
    limit: PAGE_SIZE,
    offset: (query.page - 1) * PAGE_SIZE,
  };
  const [results, brands, allWords, locale, formAction] = await Promise.all([
    searchCatalog(input),
    getBrands(query.categorySlug ?? null),
    getWords(),
    getLocale(),
    pagePath(basePath),
  ]);
  const words = allWords.catalogue.list;
  const total = results[0]?.total_count ?? 0;
  const products = formatQuantity(total, "product", { locale });
  // An old address (a brand renamed, or merged into another) means the brand
  // that has it now: select that one and name it.
  const currentBrand = query.brand
    ? (brands.find((brand) => brand.slug === query.brand) ??
      brands.find((brand) => brand.former_slugs.includes(query.brand ?? "")))
    : undefined;
  const applied = (query.brand ? 1 : 0) + (query.inStock ? 1 : 0);
  const showBrands = brands.length >= 2 || Boolean(query.brand);

  const chips: { key: string; label: string; href: string }[] = [];
  if (query.brand) {
    chips.push({
      key: "marca",
      label: currentBrand?.name ?? words.brand,
      href: hrefFor(basePath, query, { brand: undefined, page: 1 }),
    });
  }
  if (query.inStock) {
    chips.push({
      key: "disponibles",
      label: words.inStockOnly,
      href: hrefFor(basePath, query, { inStock: false, page: 1 }),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ShopBreadcrumb words={allWords.shell} trail={trail} className={BREADCRUMB_LINE} />
      <div className="flex flex-col gap-4 desk:grid desk:grid-cols-4 desk:items-start desk:gap-x-8">
        <div className="flex min-w-0 flex-col gap-1 desk:col-span-3 desk:col-start-2">
          <h1 className={cx(TYPE.title, KEEP.anywhere)}>{title}</h1>
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)")} aria-live="polite">
            {applied > 0 ? words.countFiltered(products) : words.count(products)}
          </p>
        </div>

        <a
          href="#filtros"
          className={cx(carretaButtonClass({ kind: "outline", block: true }), "desk:hidden")}
        >
          <Icon name="filtro" />
          {words.openFilters(applied)}
        </a>

        <aside
          id="filtros"
          aria-label={words.filtersLabel}
          className="hidden scroll-mt-(--yt-header-h) flex-col gap-2 bg-(--yt-band) p-4 target:flex desk:col-start-1 desk:row-span-4 desk:row-start-1 desk:flex"
        >
          <h2 className={TYPE.section}>{words.filtersTitle}</h2>
          {subcategories.length > 0 ? (
            <nav
              aria-label={words.subcategories}
              className="border-b border-(--yt-rule) pb-3"
              data-testid="listing-subcategories"
            >
              <p className={cx(TYPE.label, "py-2")}>{words.subcategories}</p>
              <ul className="m-0 list-none p-0">
                {subcategories.map((child) => (
                  <li key={child.slug} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/c/${child.slug}` as Route}
                      className={cx(
                        "inline-flex min-h-(--yt-target) items-center text-(--yt-ink) underline underline-offset-3",
                        TYPE.body,
                        KEEP.breakWord,
                        FOCUS_RING,
                      )}
                    >
                      {child.name}
                    </Link>
                    <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{child.count}</span>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <form action={formAction} method="get" className="flex flex-col gap-4 pt-2">
            {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
            <FieldSelect id="orden" name="orden" label={words.sortBy} defaultValue={query.sort}>
              {SORTS.map((key) => (
                <option key={key} value={key}>
                  {words.sorts[key]}
                </option>
              ))}
            </FieldSelect>
            {showBrands ? (
              <FieldSelect
                id="marca"
                name="marca"
                label={words.brand}
                required={false}
                defaultValue={currentBrand?.slug ?? query.brand ?? ""}
              >
                <option value="">{words.allBrands}</option>
                {brands.map((brand: ShopBrand) => (
                  <option key={brand.slug} value={brand.slug}>
                    {words.brandOption(brand.name, brand.product_count)}
                  </option>
                ))}
              </FieldSelect>
            ) : null}
            <Fieldset legend={words.availability}>
              <Check
                id="disponibles"
                name="disponibles"
                value="1"
                label={words.inStockOnly}
                defaultChecked={query.inStock}
              />
            </Fieldset>
            <button type="submit" className={carretaButtonClass({ kind: "primary", block: true })}>
              {words.apply}
            </button>
            <a
              href="#resultados"
              className={cx(carretaButtonClass({ kind: "linkButton" }), "desk:hidden")}
            >
              {words.closeFilters}
            </a>
          </form>
        </aside>

        {chips.length > 0 ? (
          <div className="flex min-w-0 flex-col gap-2 desk:col-span-3 desk:col-start-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={TYPE.label}>{words.applied}</span>
              {chips.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.href as Route}
                  aria-label={words.removeFilter(chip.label)}
                  className={cx(
                    "inline-flex min-h-(--yt-target) max-w-full items-center gap-2 rounded-(--yt-radius-control) border-2 border-(--yt-ink) bg-(--yt-page) px-3 text-(--yt-ink) no-underline hover:underline",
                    stepWithWeight("label", "font-medium"),
                    FOCUS_RING,
                    KEEP.breakWord,
                  )}
                >
                  {chip.label}
                  <Icon name="cerrar" />
                </Link>
              ))}
              <Link
                href={
                  hrefFor(basePath, query, { brand: undefined, inStock: false, page: 1 }) as Route
                }
                className={carretaButtonClass({ kind: "linkButton" })}
              >
                {words.removeAll}
              </Link>
            </div>
            {query.brand ? (
              <p
                className={cx(TYPE.small, "text-(--yt-ink-muted)")}
                aria-live="polite"
                data-testid="brand-filter-summary"
              >
                {words.brandSummary(products, currentBrand?.name ?? null)}
              </p>
            ) : null}
          </div>
        ) : null}

        <div
          id="resultados"
          className="flex min-w-0 flex-col gap-6 desk:col-span-3 desk:col-start-2"
        >
          {results.length === 0 ? (
            <ListingEmpty
              words={words}
              query={query}
              clearHref={hrefFor(basePath, query, { brand: undefined, page: 1 })}
              inStockHref={hrefFor(basePath, query, { inStock: false, page: 1 })}
            />
          ) : (
            <>
              {/* The cards' names are level-3 headings: this keeps the outline in order. */}
              <h2 className="sr-only">{words.resultsHeading}</h2>
              <ProductGrid
                products={results.map(keepUnitsTogether)}
                columns={3}
                words={allWords.shell.card}
                locale={locale}
              />
              <ShopPager
                shared={allWords.shared}
                label={words.pagerLabel}
                page={query.page}
                pageSize={PAGE_SIZE}
                total={total}
                noun={words.pagerNoun}
                href={(page) => hrefFor(basePath, query, { page })}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** §11: what is true and the next step, for each way a list can come back empty. */
function ListingEmpty({
  words,
  query,
  clearHref,
  inStockHref,
}: {
  words: WebMessages["catalogue"]["list"];
  query: ListingQuery;
  clearHref: string;
  inStockHref: string;
}) {
  if (query.brand) {
    return (
      <EmptyState
        title={words.brandEmptyTitle}
        action={{ href: clearHref, label: words.brandEmptyClear }}
      >
        {words.brandEmptyBody}
      </EmptyState>
    );
  }
  if (query.inStock) {
    return (
      <EmptyState
        title={words.inStockEmptyTitle}
        action={{ href: inStockHref, label: words.removeAll }}
      >
        {words.inStockEmptyBody}
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title={query.q ? words.noResultsTitle(query.q) : words.emptyTitle}
      action={{ href: "/buscar", label: words.seeAllProducts }}
    >
      {query.q ? words.noResultsBody : words.emptyBody}
    </EmptyState>
  );
}

/** The list while it is read (§11): its title line, then the grid's squares. */
export function ListingLoading({ label }: { label: string }) {
  return (
    <div aria-busy="true">
      <span className="sr-only">{label}</span>
      <LoadingBlocks lines={2} grid={4} />
    </div>
  );
}
