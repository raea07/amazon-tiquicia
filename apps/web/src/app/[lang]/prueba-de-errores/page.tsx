import { DrillPage, drillMetadata } from "@yuntera/next-kit/error-reports/drill-page";
import type { Metadata } from "next";
import { getWords } from "@/lib/words";

// Fails on purpose for the error-reports journey; 404 on any deployment
// (next-kit's drillMetadata decides that before anything is sent). The tab
// title is said in the page's language.
export async function generateMetadata(): Promise<Metadata> {
  const [metadata, { shell }] = await Promise.all([drillMetadata(), getWords()]);
  return { ...metadata, title: shell.states.drillTitle };
}

export default DrillPage;
