"use client";

import { useEffect } from "react";

/** Above this share of the screen the header scrolls with the page (large text, a short screen). */
const MAX_SHARE = 0.25;
/** Scrolled less than this from the top, the header never hides. */
const KEEP_NEAR_TOP = 160;

/**
 * What the shop's header does in the browser (SISTEMA.md §2.1, §2.3, §7).
 * Renders nothing.
 *
 * - Measures the header into `--yt-header-h` and marks the root
 *   `data-header-measured`, so `scroll-padding-top` keeps a focused control
 *   and its ring clear of it (WCAG 2.4.11). A header that does not stick
 *   writes 0.
 * - When the header is taller than a quarter of the screen (200 % text, a
 *   phone held sideways) it stops sticking (`data-unstuck`) and scrolls away
 *   with the page, so it can never sit over the control that has focus.
 * - It hides while the page scrolls down and comes back on the way up (§7);
 *   under reduced motion it moves without animation (the transition is off
 *   in its classes). When focus lands inside it, above it (the skip link,
 *   the language offer) or anywhere near the top of the page, it comes back
 *   at once, without the slide: a hidden header still sits over the rows
 *   above it while it slides back, and the control that has focus must
 *   never be under it (WCAG 2.4.11).
 * - Marks the root `data-shell-ready` once the script runs (globals.css then
 *   reads the closed header from the root, see closed-header.tsx).
 */
export function HeaderBehavior({ headerId }: { headerId: string }) {
  useEffect(() => {
    const header = document.getElementById(headerId);
    if (!header) return;
    const root = document.documentElement;
    root.dataset.shellReady = "";

    const measure = () => {
      header.removeAttribute("data-unstuck");
      const height = Math.ceil(header.getBoundingClientRect().height);
      const tooTall = height > window.innerHeight * MAX_SHARE;
      if (tooTall) {
        header.setAttribute("data-unstuck", "");
        header.removeAttribute("data-hidden");
      }
      root.style.setProperty("--yt-header-h", `${tooTall ? 0 : height}px`);
      root.setAttribute("data-header-measured", "");
    };

    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      const stuck = !header.hasAttribute("data-unstuck");
      const down = now > last + 4 && now > KEEP_NEAR_TOP;
      const focusInside = header.contains(document.activeElement);
      if (stuck && down && !focusInside) header.setAttribute("data-hidden", "");
      else if (now < last - 4 || now <= KEEP_NEAR_TOP) header.removeAttribute("data-hidden");
      last = now;
    };
    // Shows the header where it belongs now, skipping the slide.
    const showAtOnce = () => {
      if (!header.hasAttribute("data-hidden")) return;
      header.style.transition = "none";
      header.removeAttribute("data-hidden");
      header.getBoundingClientRect();
      header.style.removeProperty("transition");
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      const aboveHeader = Boolean(
        target.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      if (header.contains(target) || aboveHeader || window.scrollY <= KEEP_NEAR_TOP) showAtOnce();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocusIn);
      root.style.removeProperty("--yt-header-h");
      root.removeAttribute("data-header-measured");
    };
  }, [headerId]);
  return null;
}
