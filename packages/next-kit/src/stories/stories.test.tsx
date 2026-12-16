/**
 * The four story routes (`apps/<app>/src/app/sistema-interno/page.tsx`):
 * 404 without YUNTERA_STORIES=1, read on the server only; and the story page
 * itself holds no delivery code and no personal data, in both languages.
 */

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { storyWords, t } from "../../../i18n/src/index";
import { SystemStories, type SystemStoriesProps } from "./book";

// The sign-in form on the page reaches the account Server Actions, which refuse to load outside the server.
vi.mock("server-only", () => ({}));

const APPS = ["web", "seller", "ops", "field"] as const;
// The shop's pages sit under its language segment (apps/web/src/app/[lang]).
const pagePath = (app: string) =>
  new URL(
    `../../../../apps/${app}/src/app/${app === "web" ? "[lang]/" : ""}sistema-interno/page.tsx`,
    import.meta.url,
  );

const render = (app: SystemStoriesProps["app"], locale: "es" | "en") =>
  renderToStaticMarkup(
    <SystemStories
      app={app}
      locale={locale}
      shared={t(locale)}
      words={storyWords(locale)}
      languageHref={{ es: "/sistema-interno", en: "/sistema-interno?idioma=en" }}
      actions={{ refuse: async () => ({}) }}
    />,
  );

/** The visible text of a page, tags removed. */
const textOf = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ");

const previous = process.env.YUNTERA_STORIES;
afterEach(() => {
  if (previous === undefined) delete process.env.YUNTERA_STORIES;
  else process.env.YUNTERA_STORIES = previous;
});

describe.each(APPS)("the %s story route", (app) => {
  it("answers 404 unless YUNTERA_STORIES is 1", async () => {
    const { default: Page } = await import(pagePath(app).pathname);
    const props = { params: Promise.resolve({}), searchParams: Promise.resolve({}) };
    for (const value of [undefined, "", "0", "true", "yes"]) {
      if (value === undefined) delete process.env.YUNTERA_STORIES;
      else process.env.YUNTERA_STORIES = value;
      let digest = "";
      try {
        Page(props);
      } catch (error) {
        digest = String((error as { digest?: string }).digest);
      }
      expect(digest, `YUNTERA_STORIES=${value}`).toMatch(/NEXT_HTTP_ERROR_FALLBACK;404/);
    }
    process.env.YUNTERA_STORIES = "1";
    expect(() => Page(props)).not.toThrow();
  });

  it("reads the variable on the server only, keeps out search engines, reads ?idioma in Suspense", () => {
    const source = readFileSync(pagePath(app), "utf8");
    expect(source).not.toMatch(/NEXT_PUBLIC_/);
    expect(source).not.toMatch(/^"use client"/m);
    expect(source).toContain('if (process.env.YUNTERA_STORIES !== "1") notFound();');
    expect(source).toMatch(/robots: \{ index: false, follow: false/);
    expect(source).toMatch(/<Suspense[\s\S]*<Stories searchParams/);
    expect(source).toContain(`app="${app}"`);
  });

  it.each(["es", "en"] as const)("holds no delivery code and no personal data (%s)", (locale) => {
    const html = render(app, locale);
    const text = textOf(html);
    // No code: a delivery code is digits; the only code block (shop page) shows dots.
    expect(html).not.toMatch(/data-code|codigo-entrega/);
    if (app !== "web") expect(text).not.toContain(storyWords(locale).shop.codeTitle);
    // No phone number, no e-mail other than the example domain, no ID number.
    expect(text).not.toMatch(/\b\d{4}[- ]?\d{4}\b/);
    expect(text).not.toMatch(/[\w.]+@(?!ejemplo\b|example\b)[\w-]+\.\w+/);
    expect(text).not.toMatch(/\b\d-\d{4}-\d{4}\b/);
    // Order numbers are the invented YT-00000N.
    for (const number of text.match(/YT-\d+/g) ?? []) expect(number).toMatch(/^YT-00000\d$/);
  });

  it.each(["es", "en"] as const)("is in the language asked for (%s)", (locale) => {
    const html = render(app, locale);
    expect(html).toContain(storyWords(locale).page.title);
    const other = locale === "es" ? "en" : "es";
    expect(html).not.toContain(storyWords(other).sections.buttons);
  });
});

it("the fiscal document keeps a rate with its % (U+00A0), and the sign-in link is a Carreta link", () => {
  const html = render("seller", "es");
  expect(html).toContain("general 13\u00a0%");
  expect(html).not.toMatch(/general 13 %/);
  // On a narrow frame (a phone at 200 %) each amount goes under its name.
  expect(html).toContain("@max-[16em]/fiscal:grid-cols-[minmax(0,1fr)]");
  expect(html).toMatch(
    /<a [^>]*class="[^"]*text-\(--yt-link\)[^"]*"[^>]*href="\/recuperar"|<a [^>]*href="\/recuperar"[^>]*class="[^"]*text-\(--yt-link\)/,
  );
});

it("the shop's code block shows dots, never digits", () => {
  const html = render("web", "es");
  const block = html.slice(html.indexOf(storyWords("es").shop.codeTitle) - 400);
  expect(block).toContain("· · · ·");
});
