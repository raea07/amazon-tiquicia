import { carretaButtonClass, StateBlock } from "@yuntera/ui";
import type { Route } from "next";
import type { ReactNode } from "react";
import Link from "@/components/shell/link";

/**
 * The shop's empty state (SISTEMA.md §11): what is true and the next step.
 * `delivery` draws the unpainted wheel (an empty list of orders, «Todavía no
 * tiene pedidos.»); `empty` the check icon (nothing left, no results);
 * `none` no picture. The action is one outline button to `action.href`.
 * Every word comes from the page's messages.
 */
export function EmptyState({
  picture = "empty",
  title,
  children,
  action,
  headingLevel = 2,
  "data-testid": testId,
}: {
  picture?: "delivery" | "empty" | "none";
  title: string;
  children?: ReactNode;
  action?: { href: string; label: string };
  headingLevel?: 1 | 2;
  "data-testid"?: string;
}) {
  return (
    <StateBlock
      picture={picture}
      title={title}
      headingLevel={headingLevel}
      data-testid={testId}
      actions={
        action ? (
          <Link href={action.href as Route} className={carretaButtonClass({ kind: "outline" })}>
            {action.label}
          </Link>
        ) : undefined
      }
    >
      {children}
    </StateBlock>
  );
}

/**
 * The shop's error state inside a page (§11): the `!` disc, what happened,
 * whose fault it is not and what to do, with the action to try again or go
 * on. For a whole page that failed, the root error page (app/error.tsx) is
 * shown instead.
 */
export function ErrorState({
  title,
  children,
  action,
  headingLevel = 2,
  "data-testid": testId,
}: {
  title: string;
  children?: ReactNode;
  action?: { href: string; label: string };
  headingLevel?: 1 | 2;
  "data-testid"?: string;
}) {
  return (
    <StateBlock
      picture="error"
      title={title}
      headingLevel={headingLevel}
      data-testid={testId}
      actions={
        action ? (
          <Link href={action.href as Route} className={carretaButtonClass({ kind: "primary" })}>
            {action.label}
          </Link>
        ) : undefined
      }
    >
      {children}
    </StateBlock>
  );
}

/**
 * A loading block in the shape of what is coming (§11): skeleton blocks on
 * band, no movement. `lines` text lines, then optionally a square photo grid.
 */
export function LoadingBlocks({ lines = 2, grid = 0 }: { lines?: number; grid?: 0 | 2 | 4 }) {
  return (
    <div aria-hidden="true" className="py-2">
      {Array.from({ length: lines }, (_, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder blocks, never reordered
          key={i}
          className={`mt-3 h-5 rounded-(--yt-radius-control) bg-(--yt-band) ${i === 0 ? "w-2/3" : "w-1/2"}`}
        />
      ))}
      {grid ? (
        <div className="mt-6 grid grid-cols-2 gap-6 desk:grid-cols-4 desk:gap-8">
          {Array.from({ length: grid }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder blocks, never reordered
            <div key={i} className="aspect-square bg-(--yt-band)" />
          ))}
        </div>
      ) : null}
    </div>
  );
}
