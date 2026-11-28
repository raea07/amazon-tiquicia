import { getWords } from "@/lib/words";

/**
 * Loading (SISTEMA.md §11): shown inside the shop's frame while a page that
 * was not prepared ahead arrives. Skeleton blocks on band in the shape of a
 * page (a title, a line, a grid), with no movement at all (so nothing plays
 * under reduced motion either), and the words for assistive technology.
 */
export default async function Loading() {
  const { shell } = await getWords();
  return (
    <div className="shell py-8" aria-live="polite" data-testid="page-loading">
      <span className="sr-only">{shell.states.loading}</span>
      <div aria-hidden="true">
        <div className="h-8 w-2/3 max-w-120 rounded-(--yt-radius-control) bg-(--yt-band)" />
        <div className="mt-3 h-5 w-1/2 max-w-80 rounded-(--yt-radius-control) bg-(--yt-band)" />
        <div className="mt-8 grid grid-cols-2 gap-6 desk:grid-cols-4 desk:gap-8">
          {["a", "b", "c", "d"].map((key) => (
            <div key={key} className="aspect-square bg-(--yt-band)" />
          ))}
        </div>
      </div>
    </div>
  );
}
