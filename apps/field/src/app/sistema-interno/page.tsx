import { isLocale, storyWords, t } from "@yuntera/i18n";
import { SystemStories } from "@yuntera/next-kit/shell";
import { SkipLink } from "@yuntera/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { refuseStory } from "./actions";

/**
 * The story page of the shared components (SISTEMA.md §20.3), with invented
 * data. It answers 404 unless the server variable YUNTERA_STORIES is 1 when
 * the app is built and started; nothing links to it and search engines are
 * told to stay out. `?idioma=en` shows it in English. The field app's
 * layout draws no frame, so this page brings its own skip link and `main`.
 */
export const metadata: Metadata = {
  title: "Sistema interno",
  robots: { index: false, follow: false, nocache: true },
};

export default function StoriesPage({ searchParams }: PageProps<"/sistema-interno">) {
  if (process.env.YUNTERA_STORIES !== "1") notFound();
  return (
    <Suspense fallback={null}>
      <Stories searchParams={searchParams} />
    </Suspense>
  );
}

async function Stories({ searchParams }: Pick<PageProps<"/sistema-interno">, "searchParams">) {
  const { idioma } = await searchParams;
  const locale = isLocale(idioma) ? idioma : "es";
  const shared = t(locale);
  return (
    <>
      <SkipLink href="#contenido" label={shared.shell.skipToContent} />
      <main id="contenido" className="flex-1">
        <SystemStories
          app="field"
          locale={locale}
          shared={shared}
          words={storyWords(locale)}
          languageHref={{ es: "/sistema-interno", en: "/sistema-interno?idioma=en" }}
          actions={{ refuse: refuseStory }}
        />
      </main>
    </>
  );
}
