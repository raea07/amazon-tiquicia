import { KEEP, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportForm } from "@/components/report-form";
import { EmptyState, LoadingBlocks } from "@/components/shared/states";
import { getViewer, safeReturnPath } from "@/lib/session";
import { getWords } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getWords()).catalogue.report.metaTitle, robots: { index: false } };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What is being reported, from the link that brought the person here (the addresses stay Spanish, D8). */
const KINDS = {
  producto: "product",
  resena: "review",
  tienda: "seller",
} as const;

/**
 * Reporting a listing, a review or a shop (T12, SISTEMA.md §8.1 «web
 * reportar»): the title as the question, one sentence, the form at most
 * 560 px wide. The link that brought the person here names what is reported.
 */
export default async function ReportPage({ searchParams }: PageProps<"/[lang]/reportar">) {
  const words = (await getWords()).catalogue.report;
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
                <LoadingBlocks lines={4} />
              </div>
            }
          >
            <Report searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/[lang]/reportar">, "searchParams">) {
  const [query, allWords] = await Promise.all([searchParams, getWords()]);
  const words = allWords.catalogue.report;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const entry = (Object.keys(KINDS) as Array<keyof typeof KINDS>).find(
    (key) => first(query[key]) !== undefined,
  );
  const id = entry ? first(query[entry]) : undefined;
  if (!entry || !id || !UUID.test(id)) {
    return (
      <EmptyState
        picture="none"
        title={words.unknownTitle}
        action={{ href: "/ayuda", label: words.unknownAction }}
      >
        {words.unknownBody}
      </EmptyState>
    );
  }
  const viewer = await getViewer();
  const type = KINDS[entry];
  // The product page's link names itself in `volver`; only a product page is
  // taken (through safeReturnPath), otherwise the way back is the shop.
  const volver = safeReturnPath(first(query.volver));
  const back =
    type === "product" && volver.startsWith("/p/")
      ? { href: volver, label: words.backToProduct }
      : { href: "/", label: words.back };
  return (
    <section aria-labelledby="reporte-que" className="flex flex-col gap-4">
      <h2 id="reporte-que" className={TYPE.section}>
        {words.what[type]}
      </h2>
      <ReportForm
        targetType={type}
        targetId={id}
        signedIn={viewer !== null}
        words={words}
        optional={allWords.shared.form.optional}
        back={back}
      />
    </section>
  );
}
