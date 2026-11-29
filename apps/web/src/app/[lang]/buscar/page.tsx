import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogListing, ListingLoading, parseListingParams } from "@/components/catalog-listing";
import { ShopStrip } from "@/components/shell/strip";
import { getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getWords()).catalogue.list.searchTitle,
    // Search result pages are endless variations of the same catalogue; keep them out of indexes.
    robots: { index: false, follow: true },
  };
}

/**
 * Search (T2, `lista.html`, «Cargando productos…» while it is read). The
 * query is only known at request time, so the results stream in.
 */
export default async function SearchPage({ searchParams }: PageProps<"/[lang]/buscar">) {
  const words = (await getWords()).catalogue.list;
  return (
    <>
      <ShopStrip />
      <div className="shell py-6">
        <Suspense fallback={<ListingLoading label={words.loading} />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/[lang]/buscar">, "searchParams">) {
  const [params, allWords] = await Promise.all([searchParams, getWords()]);
  const query = parseListingParams(params);
  const words = allWords.catalogue.list;
  const title = query.q ? words.resultsFor(query.q) : words.allProducts;
  return (
    <CatalogListing
      basePath="/buscar"
      query={query}
      title={title}
      trail={[{ key: "buscar", label: words.searchTitle }]}
    />
  );
}
