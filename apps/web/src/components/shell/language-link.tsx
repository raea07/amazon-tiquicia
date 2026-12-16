"use client";

import { htmlLang, otherLocale, type ShopLocale, SWITCH_PATH, switchHref } from "@yuntera/i18n";
import { type SyntheticEvent, useEffect, useRef } from "react";

/** Points the link at the page the shopper is on now, in the other language. */
function aimAt(link: HTMLAnchorElement, to: ShopLocale) {
  link.href = switchHref(to, `${location.pathname}${location.search}${location.hash}`);
}

/**
 * A plain link to the language switch (app/idioma/route.ts) that opens the
 * page the shopper is on in the other language and remembers the choice
 * (owner decision D7 A). Its words are written in the language it offers.
 *
 * It is drawn in the prepared shell, which cannot know the page's address, so
 * the link starts without a return address (the switch then returns to the
 * page the browser says it came from, its `Referer`, or else to the other
 * language's home page) and takes the address of the page the shopper is on
 * once the page has loaded, and again whenever it is pointed at, focused or
 * followed (the shell stays while a shopper moves between pages). A plain
 * <a>: never prefetched, so showing a page never switches the language.
 */
export function LanguageSwitchLink({
  locale,
  label,
  className,
  testId,
}: {
  locale: ShopLocale;
  label: string;
  className: string;
  testId?: string;
}) {
  const to = otherLocale(locale);
  const ref = useRef<HTMLAnchorElement>(null);
  const aim = (event: SyntheticEvent<HTMLAnchorElement>) => aimAt(event.currentTarget, to);
  useEffect(() => {
    if (ref.current) aimAt(ref.current, to);
  }, [to]);
  return (
    <a
      ref={ref}
      href={`${SWITCH_PATH}?a=${to}`}
      lang={htmlLang(to)}
      hrefLang={htmlLang(to)}
      onPointerDown={aim}
      onMouseEnter={aim}
      onFocus={aim}
      onClick={aim}
      className={className}
      data-testid={testId}
    >
      {label}
    </a>
  );
}
