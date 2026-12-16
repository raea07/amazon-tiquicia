import { isLocale, storyWords, t } from "@yuntera/i18n";
import { SystemStories } from "@yuntera/next-kit/shell";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { refuseStory } from "./actions";

/**
 * The story page of the shared components (SISTEMA.md §20.3), with invented
 * data. It answers 404 unless the server variable YUNTERA_STORIES is 1 when
 * the app is built and started; nothing links to it and search engines are
 * told to stay out. `?idioma=en` shows it in English.
 */
export const metadata: Metadata = {
  title: "Sistema interno",
  robots: { index: false, follow: false, nocache: true },
};

export default function StoriesPage({ searchParams }: PageProps<"/[lang]/sistema-interno">) {
  if (process.env.YUNTERA_STORIES !== "1") notFound();
  return (
    <Suspense fallback={null}>
      <Stories searchParams={searchParams} />
    </Suspense>
  );
}

async function Stories({
  searchParams,
}: Pick<PageProps<"/[lang]/sistema-interno">, "searchParams">) {
  const { idioma } = await searchParams;
  const locale = isLocale(idioma) ? idioma : "es";
  return (
    <SystemStories
      app="web"
      locale={locale}
      shared={t(locale)}
      words={storyWords(locale)}
      languageHref={{ es: "/sistema-interno", en: "/sistema-interno?idioma=en" }}
      actions={{ refuse: refuseStory }}
    />
  );
}
