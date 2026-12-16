import { formatDay, formatQuantity } from "@yuntera/core";
import type { PublicShop } from "@yuntera/db";
import { ShopLogo } from "@yuntera/next-kit/shop-logo";
import { cx, KEEP, ShopFace, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BREADCRUMB_LINE, keepUnitsTogether } from "@/components/catalog-listing";
import { ShopBreadcrumb, ShopPager } from "@/components/shared/navigation";
import { type CardProduct, ProductGrid } from "@/components/shared/product-card";
import { EmptyState, LoadingBlocks } from "@/components/shared/states";
import { ShopStrip } from "@/components/shell/strip";
import { getShopPage } from "@/lib/data";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

/**
 * A shop's public page (T2 storefront, SISTEMA.md §4.4, `tienda.html`): the
 * shop face (logo or monogram, name, its own line, the facts row), then what
 * it sells now at its own price, 4 across from 900 px with no filters column.
 * The description is the seller's text as staff approved it, shown as text:
 * markup in it is never rendered. Only an active shop has a page; the proxy
 * answers 404 for any other (lib/shop-paths.ts).
 */

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/tienda/[slug]">): Promise<Metadata> {
  const [{ slug }, words, locale] = await Promise.all([params, getWords(), getLocale()]);
  const shop = await getShopPage(slug);
  if (!shop) return { title: words.catalogue.shop.notFound };
  return {
    title: shop.trade_name,
    description: (shop.description ?? words.catalogue.shop.metaDescription(shop.trade_name)).slice(
      0,
      160,
    ),
    alternates: languageAlternates(locale, `/tienda/${slug}`),
  };
}

export default async function ShopRoute(props: PageProps<"/[lang]/tienda/[slug]">) {
  const words = (await getWords()).catalogue.shop;
  return (
    <>
      <ShopStrip />
      <div className="shell py-6">
        <Suspense
          fallback={
            <div aria-busy="true">
              <span className="sr-only">{words.loading}</span>
              <LoadingBlocks lines={3} grid={4} />
            </div>
          }
        >
          <Shop {...props} />
        </Suspense>
      </div>
    </>
  );
}

/** The shop's own price for a card: what it sells with stock, else its lowest. */
function toCard(product: PublicShop["products"][number]): CardProduct {
  return {
    slug: product.slug,
    title: product.title,
    image_path: product.image_path,
    min_price_minor: product.in_stock_price_minor ?? product.price_minor,
    list_price_minor: null,
    in_stock: product.in_stock,
    rating_sum: product.rating_sum,
    rating_count: product.rating_count,
    fulfilled_by_platform: product.fulfilled_by_platform,
    brand_name: product.brand_name,
  };
}

async function Shop({ params }: Pick<PageProps<"/[lang]/tienda/[slug]">, "params">) {
  const { slug } = await params;
  const [shop, allWords, locale] = await Promise.all([getShopPage(slug), getWords(), getLocale()]);
  if (!shop) notFound();
  const words = allWords.catalogue.shop;
  const count = shop.products.length;
  const facts = [
    formatQuantity(count, "product", { locale }),
    shop.products.some((p) => p.fulfilled_by_platform) ? words.deliveredByUs : null,
    shop.selling_since
      ? words.since(formatDay(shop.selling_since, { form: "long", year: true, locale }))
      : null,
  ].filter((fact): fact is string => fact !== null);

  return (
    <div className="flex flex-col gap-4">
      <ShopBreadcrumb
        words={allWords.shell}
        trail={[
          { key: "tiendas", label: words.trail },
          { key: shop.slug, label: shop.trade_name },
        ]}
        className={BREADCRUMB_LINE}
      />
      <ShopFace
        name={shop.trade_name}
        // The shop's own line is its approved description; the facts row follows.
        trade=""
        logo={
          shop.logo ? <ShopLogo logo={shop.logo} name={shop.trade_name} size={96} /> : undefined
        }
        className="border-b border-(--yt-rule) pb-6"
        facts={
          <>
            {shop.description ? (
              <section aria-label={words.about} className="max-w-3xl">
                {/* Plain text with its line breaks; React escapes it, so nothing in it is markup. */}
                <p className={cx(TYPE.body, "whitespace-pre-line", KEEP.breakWord)}>
                  {shop.description}
                </p>
              </section>
            ) : null}
            <ul
              className={cx(
                "m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-(--yt-ink-muted)",
                TYPE.small,
              )}
            >
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </>
        }
      />

      <section aria-labelledby="productos-tienda" className="flex flex-col gap-4 pt-2">
        <div className="flex flex-col gap-1">
          <h2 id="productos-tienda" className={TYPE.section}>
            {words.products}
          </h2>
          <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.productsNote}</p>
        </div>
        {count === 0 ? (
          <EmptyState
            title={words.emptyTitle}
            action={{ href: "/buscar", label: words.emptyAction }}
          >
            {words.emptyBody}
          </EmptyState>
        ) : (
          <>
            <ProductGrid
              products={shop.products.map((p) => keepUnitsTogether(toCard(p)))}
              words={allWords.shell.card}
              locale={locale}
            />
            <ShopPager
              shared={allWords.shared}
              label={words.pagerLabel}
              page={1}
              pageSize={Math.max(count, 1)}
              total={count}
              noun={allWords.catalogue.list.pagerNoun}
              href={() => `/tienda/${shop.slug}`}
            />
          </>
        )}
      </section>
    </div>
  );
}
