"use client";

import type { FocusEvent, ReactNode } from "react";

/**
 * A frame that slides sideways (a T7b table under 36em, §9.2). A browser
 * brings a focused control into view only when none of it shows, so a Tab
 * into a cell half under the frame's edge would leave its ring cut (§2.3).
 * This frame slides the control fully into view, within the frame's scroll
 * padding, whenever something inside it takes focus.
 */
export function SlideFrame({ className, children }: { className?: string; children: ReactNode }) {
  const bring = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof HTMLElement && target !== event.currentTarget) {
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only moves focus into view; the controls inside are the interactive ones.
    <div className={className} onFocus={bring} data-slide-frame="">
      {children}
    </div>
  );
}
