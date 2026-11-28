"use client";

import { cx, stepWithWeight } from "@yuntera/ui";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface SideNavItem {
  href: string;
  label: string;
  /** A count of things to act on («Pedidos 3»). Not drawn when zero. */
  count?: number;
  /** What the count counts, read after it («3 por empacar»): the count is never a bare number. */
  countLabel?: string;
  /** Sub-sections, drawn indented under their section while it is current (§7 ops). */
  children?: readonly SideNavItem[];
}

export interface SideNavGroup {
  key: string;
  /** The group's title («Hoy», «Entrega»); null for an app with one plain list (seller). */
  title: string | null;
  items: readonly SideNavItem[];
}

const isCurrent = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

const ROW = cx(
  "flex min-h-11 items-center gap-2 border-l-4 border-transparent pr-4 text-current no-underline hover:underline",
  // §2.3: the side bar's rows draw their ring just inside the 4 px bar.
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-(--yt-ring)",
);
const ROW_CURRENT = "border-(--yt-on-app) bg-(--yt-on-app)/12";
/** §7 (`central-resumen.html`): rows 15/20 at 400, sub-rows 14/20; the current one bold. */
const ROW_TYPE = {
  row: stepWithWeight("label", "font-normal"),
  rowCurrent: stepWithWeight("label", "font-bold"),
  sub: stepWithWeight("small", "font-normal"),
  subCurrent: stepWithWeight("small", "font-bold"),
};

function Row({ item, pathname, sub }: { item: SideNavItem; pathname: string; sub?: boolean }) {
  const current = isCurrent(item.href, pathname);
  const exact = item.href === pathname;
  return (
    <li>
      <Link
        href={item.href as Route}
        aria-current={current && (exact || !item.children?.length) ? "page" : undefined}
        className={cx(
          ROW,
          sub ? "pl-8" : "pl-6",
          sub
            ? current
              ? ROW_TYPE.subCurrent
              : ROW_TYPE.sub
            : current
              ? ROW_TYPE.rowCurrent
              : ROW_TYPE.row,
          current && ROW_CURRENT,
        )}
      >
        {item.label}
        {item.count ? (
          <span
            className={cx(
              "ml-auto rounded-(--yt-radius-tag) bg-(--yt-on-app) px-1.5 text-(--yt-ink-fixed)",
              stepWithWeight("fine", "font-bold"),
            )}
          >
            {item.count}
            {item.countLabel ? <span className="sr-only"> {item.countLabel}</span> : null}
          </span>
        ) : null}
      </Link>
      {current && item.children?.length ? (
        <ul>
          {item.children.map((child) => (
            <Row key={child.href} item={child} pathname={pathname} sub />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * The sections of a work tool (§7): grouped, filtered by role before they
 * get here (a group with no section is not drawn), the current one with a
 * 4 px on-app bar, a lighter row and bold, and `aria-current`. Lives inside
 * `ToolShell`'s side bar, on the app's colour.
 */
export function SideNav({ label, groups }: { label: string; groups: readonly SideNavGroup[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label={label} className="flex flex-col">
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div key={group.key} className="flex flex-col">
            {group.title ? (
              <h2 className={cx(stepWithWeight("fine", "font-semibold"), "px-6 pt-4 pb-1")}>
                {group.title}
              </h2>
            ) : null}
            <ul>
              {group.items.map((item) => (
                <Row key={item.href} item={item} pathname={pathname} />
              ))}
            </ul>
          </div>
        ))}
    </nav>
  );
}
