"use client";

import { cx, type RootProps, rootAttrs } from "@yuntera/ui";
import { type ReactNode, useEffect, useRef } from "react";

/**
 * Writes an element's measured height into a custom property on the root
 * element and keeps it current (ResizeObserver), so `scroll-padding` keeps a
 * focused control clear of a sticky bar (SISTEMA.md §2.1, §2.3, WCAG 2.4.11).
 * `data-<flag>` on the root says the value is measured (base.css reads it).
 */
function useMeasured(
  element: () => Element | null,
  variable: "--yt-header-h" | "--bar-h",
  flag: string,
) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured once per mount; the observer follows changes.
  useEffect(() => {
    const target = element();
    if (!target) return;
    const root = document.documentElement;
    const write = () => {
      const height = Math.ceil(target.getBoundingClientRect().height);
      // A bar that stopped being sticky (static at large text) takes no room.
      const position = getComputedStyle(target).position;
      const counts = position === "sticky" || position === "fixed";
      // A bar taller than half the screen holds an open menu: scrolling by
      // that much would push its own links out of reach, so the measured
      // value steps aside (the page's own default applies) until it closes.
      if (counts && height > window.innerHeight / 2) {
        root.style.removeProperty(variable);
        root.removeAttribute(`data-${flag}`);
        return;
      }
      root.style.setProperty(variable, `${counts ? height : 0}px`);
      root.setAttribute(`data-${flag}`, "");
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(target);
    window.addEventListener("resize", write);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", write);
      root.style.removeProperty(variable);
      root.removeAttribute(`data-${flag}`);
    };
  }, []);
}

/** Measures the sticky header with this `id` into `--yt-header-h`. Renders nothing. */
export function HeaderHeight({ id }: { id: string }) {
  useMeasured(() => document.getElementById(id), "--yt-header-h", "header-measured");
  return null;
}

export type StickyBarProps = RootProps & { children: ReactNode };

/**
 * A bar that sticks to the bottom of the screen (submit bar, buy bar, the
 * driver's action): a 1 px rule on top, never a shadow (§2 elevation). Its
 * height goes into `--bar-h` on the root element, which `scroll-padding-bottom`
 * reads, so the browser scrolls a focused control clear of it (§2.3).
 */
export function StickyBar({ children, className, ...root }: StickyBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  useMeasured(() => bar.current, "--bar-h", "bar-measured");
  return (
    <div
      ref={bar}
      className={cx(
        "sticky bottom-0 z-[5] flex flex-wrap items-center gap-3 border-t border-(--yt-rule) bg-(--yt-page) py-3",
        className,
      )}
      {...rootAttrs(root)}
    >
      {children}
    </div>
  );
}
