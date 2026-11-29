import { cx, FOCUS_RING, Icon, stepWithWeight } from "@yuntera/ui";
import type { ReactNode } from "react";

/**
 * `details.more` (SISTEMA.md §5.20) as the order page needs it: the same
 * 44 px summary, underlined like a link, with a chevron, as ui `Disclosure`,
 * and a test id on the summary itself (the journeys open it and measure it,
 * rule 20.5.2). Asked of packages/ui as a `summaryTestId` prop; until then
 * the order page draws it here.
 */
export function OrderDisclosure({
  summary,
  summaryTestId,
  children,
}: {
  summary: ReactNode;
  summaryTestId?: string;
  children: ReactNode;
}) {
  return (
    <details className="group">
      <summary
        data-testid={summaryTestId}
        className={cx(
          "flex min-h-(--yt-target) w-fit cursor-pointer list-none items-center gap-2 text-(--yt-link) underline underline-offset-3 [&::-webkit-details-marker]:hidden",
          stepWithWeight("body", "font-semibold"),
          FOCUS_RING,
        )}
      >
        {summary}
        <Icon
          name="abajo"
          className="shrink-0 transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}
