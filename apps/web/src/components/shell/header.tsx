import { localePath } from "@yuntera/i18n";
import { CountBadge, cx, FOCUS_RING_INSET, Icon, Lockup, Skeleton, TYPE } from "@yuntera/ui";
import type { Route } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "@/components/shell/link";
import { cartUnits, readCart } from "@/lib/cart";
import { getMenuCategories } from "@/lib/data";
import { getViewer } from "@/lib/session";
import { getLocale, getWords } from "@/lib/words";
import { HeaderBehavior } from "./header-behavior";

/** The header's id: the measuring island and the skip link's neighbours find it by it. */
export const HEADER_ID = "cabecera";

/** How many departments the bar shows before «Más (N)» (§7: 5 departments). */
const BAR_DEPARTMENTS = 5;

/**
 * A link of the header's rows (§7, `.hdr-link`): 44 px, Fira 500 15/20, inset
 * ring. 4 px side padding on a phone (the lockup, «Ayuda», «Ingresar» and
 * «Carrito N» share one 358 px row at 390), 8 px from 900 px.
 */
const headerLink = cx(
  "inline-flex min-h-(--yt-target) min-w-(--yt-target) items-center justify-center gap-1 px-1 text-(--yt-ink) no-underline hover:underline desk:gap-2 desk:px-2",
  TYPE.label,
  "font-medium",
  FOCUS_RING_INSET,
);

/**
 * The shop's header (SISTEMA.md §7, §5.22, `home.html`).
 *
 * Phone (under 900 px), two rows, 119 px measured in the reference: the
 * lockup, «Ayuda», «Ingresar» and «Carrito N»; then the search with its
 * visible label. Desktop: one row of the lockup, the search, the account and
 * the cart, then the department bar («Todas las categorías», 5 departments,
 * «Más (N)», «Ayuda»). Every row wraps, so at 200 % text the header grows in
 * height and never widens the page.
 *
 * It sticks to the top and hides while the page scrolls down (§7); the
 * island `HeaderBehavior` measures it into `--yt-header-h` (scroll padding,
 * §2.3) and lets it scroll with the page when it is taller than a quarter
 * of the screen (large text), so it never covers the control that has focus.
 *
 * Checkout and sign-in show the closed header (lockup, Ayuda, Volver): a page
 * asks for it with `ClosedHeader` (closed-header.tsx), and a style rule in
 * globals.css hides the parts marked `data-header-part="open"`.
 *
 * The parts that depend on who is looking (account, cart) and the
 * department menu (staff can change it) are small islands in <Suspense>; the
 * rest is part of every page's prepared shell.
 */
export async function Header() {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const { header } = words.shell;
  return (
    <header
      id={HEADER_ID}
      data-shop-header=""
      className="sticky top-0 z-30 border-b border-(--yt-rule) bg-(--yt-page) transition-transform duration-200 ease-out motion-reduce:transition-none data-[hidden]:-translate-y-full data-[unstuck]:static"
    >
      <HeaderBehavior headerId={HEADER_ID} />
      <div className="shell">
        <div className="flex min-h-(--yt-target-app) flex-wrap items-center gap-1 desk:min-h-18 desk:gap-6">
          <Lockup
            wordmark={words.shared.lockup.wordmark}
            descriptor={null}
            href={localePath(locale, "/")}
            label={header.home}
            className="shrink-0"
          />

          {/* biome-ignore lint/a11y/useSemanticElements: role="search" on a form is announced by older screen readers that do not know the <search> element */}
          <form
            action={localePath(locale, "/buscar")}
            role="search"
            data-header-part="open"
            className="order-last flex w-full min-w-0 flex-col gap-1 pb-1 desk:order-none desk:w-auto desk:max-w-155 desk:flex-1 desk:pb-0"
          >
            <label htmlFor="q" className={cx(TYPE.fine, "font-semibold text-(--yt-ink)")}>
              {header.searchLabel}
            </label>
            <div className="flex min-w-0">
              <input
                id="q"
                name="q"
                type="search"
                placeholder={header.searchPlaceholder}
                autoComplete="off"
                enterKeyHint="search"
                className={cx(
                  "relative min-h-(--yt-target) w-full min-w-0 rounded-l-(--yt-radius-control) border-2 border-r-0 border-(--yt-ink) bg-(--yt-page) px-3 text-(--yt-ink) placeholder:text-(--yt-ink-muted) focus-visible:z-10 desk:min-h-(--yt-target-app)",
                  TYPE.body,
                  FOCUS_RING_INSET,
                )}
              />
              <button
                type="submit"
                className={cx(
                  "min-h-(--yt-target) shrink-0 cursor-pointer rounded-r-(--yt-radius-control) border-2 border-(--yt-primary) bg-(--yt-primary) px-4 text-(--yt-on-primary) hover:underline desk:min-h-(--yt-target-app)",
                  TYPE.button,
                  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-(--yt-ring)",
                )}
              >
                {header.searchButton}
              </button>
            </div>
          </form>

          <nav
            aria-label={header.accountNav}
            className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1"
          >
            {/* §6: «Ayuda» leaves row 1 under 360 px; on desktop it sits in the department bar. */}
            <Link
              href="/ayuda"
              className={cx(headerLink, "max-narrow:hidden desk:hidden")}
              data-header-part="open"
            >
              {header.help}
            </Link>
            <span data-header-part="open" className="contents">
              <Suspense fallback={<Skeleton className="h-11 w-24" />}>
                <AccountLink />
              </Suspense>
              <Suspense fallback={<Skeleton className="h-11 w-28" />}>
                <CartLink />
              </Suspense>
            </span>
            {/* The closed header of checkout and sign-in (§7): shown by a style rule only. */}
            <Link href="/ayuda" className={headerLink} data-header-part="closed">
              <Icon name="ayuda" className="hidden desk:block" />
              {header.help}
            </Link>
            <Link href="/carrito" className={headerLink} data-header-part="closed-cart">
              {header.backToCart}
            </Link>
            <Link href="/" className={headerLink} data-header-part="closed-shop">
              {header.backToShop}
            </Link>
          </nav>
        </div>

        <Suspense
          fallback={
            <div className="hidden min-h-(--yt-target-app) desk:block" aria-hidden="true" />
          }
        >
          <DepartmentBar />
        </Suspense>
      </div>
    </header>
  );
}

async function AccountLink() {
  const [viewer, words] = await Promise.all([getViewer(), getWords()]);
  const { header } = words.shell;
  return viewer ? (
    <Link href="/cuenta" className={headerLink}>
      <Icon name="persona" className="hidden desk:block" />
      {viewer.name?.split(" ")[0] ?? header.myAccount}
    </Link>
  ) : (
    <Link href="/ingresar" className={headerLink}>
      <Icon name="persona" className="hidden desk:block" />
      {header.signIn}
    </Link>
  );
}

async function CartLink() {
  const [items, words] = await Promise.all([readCart(), getWords()]);
  const units = cartUnits(items);
  const { header } = words.shell;
  return (
    <Link href="/carrito" className={headerLink}>
      {/* Under 360 px the word gives way to the cart's icon, so row 1 holds
          the lockup, «Ingresar» and the cart in both languages (§6: the
          header stays 2 rows). The word stays in the link's name. */}
      <Icon name="carrito" className="hidden max-narrow:block desk:block" />
      <span className="max-narrow:sr-only">{header.cart}</span>
      <CountBadge count={units} label={header.cartCount(units)} />
    </Link>
  );
}

/** A link of the department bar (§7, `.dept-bar a`): 48 px, Fira 500 15/20. */
const barLink = cx(
  "inline-flex min-h-(--yt-target-app) items-center gap-2 px-3 text-(--yt-ink) no-underline hover:underline",
  TYPE.label,
  "font-medium",
  FOCUS_RING_INSET,
);

/**
 * The department bar of the desktop header (§7): «Todas las categorías»,
 * the first five departments, «Más (N)» with the rest, and «Ayuda». Hidden
 * under 900 px (the departments live on the home page there). Its links stay
 * in the document at every width, under the navigation «Categorías».
 */
async function DepartmentBar() {
  // A hole in the shell, not part of it: staff can change the menu at any time.
  await connection();
  const [all, words, locale] = await Promise.all([getMenuCategories(), getWords(), getLocale()]);
  const { header } = words.shell;
  const departments = all.filter((c) => !c.parent_slug && c.product_count > 0);
  const shown = departments.slice(0, BAR_DEPARTMENTS);
  const rest = departments.slice(BAR_DEPARTMENTS);
  return (
    <nav
      aria-label={header.departments}
      data-header-part="open"
      className="hidden border-t border-(--yt-rule) desk:block"
    >
      <ul className="flex min-h-(--yt-target-app) flex-wrap items-stretch">
        <li>
          <Link href="/#departamentos" className={cx(barLink, "pl-0 font-bold")}>
            {header.allDepartments}
          </Link>
        </li>
        {shown.map((category) => (
          <li key={category.slug}>
            <Link href={`/c/${category.slug}` as Route} className={barLink}>
              {locale === "en" ? category.name_en : category.name_es}
            </Link>
          </li>
        ))}
        {rest.length > 0 ? (
          <li className="relative">
            <details className="group">
              <summary
                className={cx(
                  barLink,
                  "cursor-pointer list-none [&::-webkit-details-marker]:hidden",
                )}
              >
                {header.more(rest.length)}
                <Icon name="abajo" className="transition-transform group-open:rotate-180" />
              </summary>
              <ul className="absolute top-full left-0 z-40 min-w-64 rounded-(--yt-radius-overlay) border border-(--yt-rule) bg-(--yt-page) py-2 shadow-(--yt-elevation-overlay)">
                {rest.map((category) => (
                  <li key={category.slug}>
                    <Link href={`/c/${category.slug}` as Route} className={cx(barLink, "w-full")}>
                      {locale === "en" ? category.name_en : category.name_es}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ) : null}
        <li className="ml-auto">
          <Link href="/ayuda" className={barLink}>
            <Icon name="ayuda" />
            {header.help}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
