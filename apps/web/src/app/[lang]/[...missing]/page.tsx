import type { Metadata } from "next";
import { getWords } from "@/lib/words";
import NotFound from "../not-found";

/**
 * The shop's not-found page for every address no page answers, in the
 * shop's frame and in the address's language: the proxy reads it at
 * `/<language>/_no-existe` (proxy.ts NOT_FOUND_PATH) and answers the address
 * that was asked for with it and the status 404.
 *
 * Why the proxy does that rather than `notFound()` here: with the root layout
 * under `[lang]` there is no layout above the language, so the framework's
 * own answer to an address it cannot match, or to `notFound()` before a page
 * has started, is its plain built-in page outside any layout and language.
 * `notFound()` inside a page's <Suspense> still shows [lang]/not-found.tsx.
 * Prepared once per language when the site is built.
 */
export function generateStaticParams() {
  return [{ missing: ["_no-existe"] }];
}

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getWords();
  return { title: shell.states.notFoundTitle, robots: { index: false } };
}

export default NotFound;
