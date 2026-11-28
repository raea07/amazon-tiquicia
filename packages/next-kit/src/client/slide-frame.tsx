"use client";

import type { FocusEvent, ReactNode } from "react";

/** The least room the scroll padding leaves for a cell: one 44 px target (§2.3, WCAG 2.5.8). */
const CELL_ROOM = 44;

/**
 * A frame that slides sideways (a T7b table under 36em, §9.2). A browser
 * brings a focused control into view only when none of it shows, so a Tab
 * into a cell half under the frame's edge would leave its ring cut (§2.3).
 * This frame slides the control fully into view, within the frame's scroll
 * padding, whenever something inside it takes focus.
 *
 * The left padding is first the stylesheet's (the frozen columns' planned
 * width plus 8 px). On focus it is set from the frozen cells' real width
 * (cells marked `data-frozen` that are sticky now), because a long word or a
 * large text size can make them wider than planned, and it never exceeds the
 * frame's width less its right padding and one 44 px cell, so a focused cell
 * always has room beside them (a padding wider than the frame would leave it
 * hidden under them).
 */
export function SlideFrame({ className, children }: { className?: string; children: ReactNode }) {
  const bring = (event: FocusEvent<HTMLDivElement>) => {
    const frame = event.currentTarget;
    const target = event.target;
    if (!(target instanceof HTMLElement) || target === frame) return;
    if (target.closest("[data-frozen]") === null) fitPadding(frame);
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only moves focus into view; the controls inside are the interactive ones.
    <div className={className} onFocus={bring} data-slide-frame="">
      {children}
    </div>
  );
}

/** Sets the frame's left scroll padding from its sticky frozen cells, capped to leave a cell's room. */
export function fitPadding(frame: HTMLElement) {
  frame.style.removeProperty("scroll-padding-left");
  const left = frame.getBoundingClientRect().left;
  let edge = 0;
  for (const cell of frame.querySelectorAll<HTMLElement>("[data-frozen]")) {
    if (getComputedStyle(cell).position !== "sticky") continue;
    edge = Math.max(edge, cell.getBoundingClientRect().right - left);
  }
  if (edge === 0) return;
  const styles = getComputedStyle(frame);
  const right = Number.parseFloat(styles.scrollPaddingRight) || 0;
  const most = Math.max(0, frame.clientWidth - right - CELL_ROOM);
  frame.style.scrollPaddingLeft = `${Math.round(Math.min(edge + 8, most))}px`;
}
