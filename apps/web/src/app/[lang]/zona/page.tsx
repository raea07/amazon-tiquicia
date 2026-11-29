import { KEEP, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlocks } from "@/components/shared/states";
import { ZoneForm } from "@/components/zone-form";
import { readLocation } from "@/lib/cart";
import { getDistricts } from "@/lib/data";
import { safeReturnPath } from "@/lib/session";
import { getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getWords()).catalogue.zone.metaTitle, robots: { index: false } };
}

/**
 * The delivery zone (T12, SISTEMA.md §8, `zona.html`): the title is the
 * question, one sentence says what the answer changes, then the district and
 * one primary button, 560 px wide at most. No delivery strip here: this page
 * is where the strip's link leads.
 */
export default async function ZonePage({ searchParams }: PageProps<"/[lang]/zona">) {
  const words = (await getWords()).catalogue.zone;
  return (
    <div className="shell py-8">
      <div className="max-w-xl">
        <h1 className={`${TYPE.title} ${KEEP.anywhere}`}>{words.title}</h1>
        <p className={`${TYPE.body} mt-3 text-(--yt-ink-muted)`}>{words.intro}</p>
        <div className="mt-6">
          <Suspense
            fallback={
              <div aria-busy="true">
                <span className="sr-only">{words.loading}</span>
                <LoadingBlocks lines={3} />
              </div>
            }
          >
            <Zone searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Zone({ searchParams }: Pick<PageProps<"/[lang]/zona">, "searchParams">) {
  const [query, location, districts, words] = await Promise.all([
    searchParams,
    readLocation(),
    getDistricts(),
    getWords(),
  ]);
  const next = Array.isArray(query.siguiente) ? query.siguiente[0] : query.siguiente;
  return (
    <ZoneForm
      districts={districts}
      current={location.chosen ? location.postalCode : undefined}
      returnTo={safeReturnPath(next)}
      words={words.catalogue.zone}
    />
  );
}
