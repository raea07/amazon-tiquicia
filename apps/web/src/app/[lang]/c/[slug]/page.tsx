import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogListing, ListingLoading, parseListingParams } from "@/components/catalog-listing";
import { ShopStrip } from "@/components/shell/strip";
import { getCategories } from "@/lib/data";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/c/[slug]">): Promise<Metadata> {
  const [{ slug }, locale, words] = await Promise.all([params, getLocale(), getWords()]);
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) return { title: words.catalogue.list.categoryNotFound };
  const name = locale === "en" ? category.name_en : category.name_es;
  return {
    title: name,
    description: words.catalogue.list.categoryDescription(name),
    alternates: languageAlternates(locale, `/c/${slug}`),
  };
}

/** A category (T2, `lista.html`): its products with the filters column and its sub-categories. */
export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/[lang]/c/[slug]">) {
  const words = (await getWords()).catalogue.list;
  return (
    <>
      <ShopStrip />
      <div className="shell py-6">
        <Suspense fallback={<ListingLoading label={words.loading} />}>
          <Category params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Category({ params, searchParams }: PageProps<"/[lang]/c/[slug]">) {
  const [{ slug }, categories, locale] = await Promise.all([params, getCategories(), getLocale()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const nameOf = (c: { name_es: string; name_en: string }) =>
    locale === "en" ? c.name_en : c.name_es;

  const parent = categories.find((c) => c.slug === category.parent_slug);
  const children = categories.filter((c) => c.parent_slug === slug && c.product_count > 0);
  const query = parseListingParams(await searchParams, slug);

  return (
    <CatalogListing
      basePath={`/c/${slug}`}
      query={query}
      title={nameOf(category)}
      trail={[
        ...(parent ? [{ key: parent.slug, label: nameOf(parent), href: `/c/${parent.slug}` }] : []),
        { key: category.slug, label: nameOf(category) },
      ]}
      subcategories={children.map((child) => ({
        slug: child.slug,
        name: nameOf(child),
        count: child.product_count,
      }))}
    />
  );
}
