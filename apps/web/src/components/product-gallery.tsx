"use client";

import { ProductImage } from "@yuntera/next-kit/product-image";
import { cx, FOCUS_RING, FOCUS_RING_INSET, Icon, TYPE } from "@yuntera/ui";
import { useCallback, useEffect, useRef, useState } from "react";

export interface GalleryImage {
  path: string;
  alt: string;
}

/**
 * The gallery's words, written on the server (a client component receives
 * text, never the message functions): one entry per picture for the
 * position, the counter and each thumbnail's name.
 */
export interface GalleryWords {
  label: string;
  roleCarousel: string;
  rolePhoto: string;
  keys: string;
  previous: string;
  next: string;
  thumbnails: string;
  none: string;
  positions: string[];
  counters: string[];
  shows: string[];
}

/**
 * The product page's pictures (T3, SISTEMA.md §13): square, on the photo
 * ground, no radius. Swipe on a phone (the strip snaps to each picture),
 * arrow keys once it has focus, the buttons (from 900 px), or a thumbnail.
 * Every picture sits in the same square frame, so nothing on the page moves
 * while they load; the first is fetched first and the rest only when needed.
 * A product without a picture shows the neutral ground and says so. `words`
 * come from the server page.
 */
export function ProductGallery({
  images,
  title,
  words,
}: {
  images: GalleryImage[];
  title: string;
  words: GalleryWords;
}) {
  const strip = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const count = images.length;

  const show = useCallback(
    (index: number) => {
      const element = strip.current;
      if (!element || count === 0) return;
      const next = (index + count) % count;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      element.scrollTo({ left: next * element.clientWidth, behavior: reduce ? "auto" : "smooth" });
      setCurrent(next);
    },
    [count],
  );

  // Swiping moves the strip without our buttons: follow it.
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (element.clientWidth > 0) {
          setCurrent(Math.round(element.scrollLeft / element.clientWidth));
        }
      });
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (count === 0) {
    return (
      <div className="flex aspect-square items-end bg-(--yt-photo) p-2">
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.none}</p>
      </div>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: count - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    show(target);
  };

  const arrow = cx(
    "absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center border-2 border-(--yt-edge) bg-(--yt-page) text-(--yt-ink) desk:grid",
    "rounded-(--yt-radius-control) hover:border-(--yt-ink)",
    FOCUS_RING,
  );

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <section
        aria-roledescription={words.roleCarousel}
        aria-label={words.label}
        className="relative flex flex-col gap-1"
      >
        <ul
          ref={strip}
          // Focusable so the arrow keys work; the inset ring shows where focus is (§2.3).
          tabIndex={count > 1 ? 0 : undefined}
          onKeyDown={count > 1 ? onKeyDown : undefined}
          aria-label={count > 1 ? words.keys : undefined}
          className={cx(
            "m-0 flex aspect-square list-none snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-(--yt-photo) p-0 [scrollbar-width:none]",
            FOCUS_RING_INSET,
          )}
        >
          {images.map((image, index) => (
            <li
              key={image.path}
              aria-roledescription={words.rolePhoto}
              aria-label={words.positions[index]}
              className="flex aspect-square w-full shrink-0 snap-center items-center justify-center"
            >
              <ProductImage
                path={image.path}
                alt={image.alt || title}
                sizes="(min-width: 900px) 34vw, (max-width: 359px) 100vw, 128px"
                priority={index === 0}
                className="size-full object-contain"
              />
            </li>
          ))}
        </ul>
        {count > 1 ? (
          <>
            <button type="button" onClick={() => show(current - 1)} className={cx(arrow, "left-2")}>
              <Icon name="izquierda" />
              <span className="sr-only">{words.previous}</span>
            </button>
            <button
              type="button"
              onClick={() => show(current + 1)}
              className={cx(arrow, "right-2")}
            >
              <Icon name="derecha" />
              <span className="sr-only">{words.next}</span>
            </button>
            <p aria-live="polite" className={cx(TYPE.small, "text-(--yt-ink-muted) tabular-nums")}>
              {words.counters[current]}
            </p>
          </>
        ) : null}
      </section>

      {count > 1 ? (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={words.thumbnails}>
          {images.map((image, index) => (
            <li key={image.path}>
              <button
                type="button"
                onClick={() => show(index)}
                aria-current={index === current ? "true" : undefined}
                aria-label={words.shows[index]}
                className={cx(
                  "block size-11 overflow-hidden border-2 bg-(--yt-photo) desk:size-16",
                  index === current
                    ? "border-(--yt-ink)"
                    : "border-(--yt-rule) hover:border-(--yt-edge)",
                  FOCUS_RING,
                )}
              >
                <ProductImage
                  path={image.path}
                  alt=""
                  sizes="64px"
                  className="size-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
