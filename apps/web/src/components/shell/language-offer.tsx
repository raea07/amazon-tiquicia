"use client";

import { htmlLang, otherLocale, type ShopLocale, switchHref } from "@yuntera/i18n";
import { cx, FOCUS_RING_INSET, TYPE } from "@yuntera/ui";
import { type SyntheticEvent, useEffect, useRef } from "react";

/** Points the link at the page the shopper is on now, in the other language. */
function aimAt(link: HTMLAnchorElement, to: ShopLocale) {
  link.href = switchHref(to, `${location.pathname}${location.search}${location.hash}`);
}

/**
 * The one-line offer of the other language (owner decision D7 A): on a
 * Spanish page «Read this page in English», on an English page «Ver esta
 * página en español», each written in the language it offers. It is a plain
 * link to the language switch (app/idioma/route.ts), which remembers the
 * choice and opens the same page in that language. Nothing is ever switched
 * by the browser's language.
 *
 * The root layout draws it above the header, so it is part of the prepared
 * shell: the layout cannot know the page's address, so the link starts at
 * the other language's home page and takes the address of the page the
 * shopper is on once the page has loaded, and again whenever it is pointed
 * at, focused or followed (the shell stays while a shopper moves between
 * pages).
 */
export function LanguageOffer({ locale, label }: { locale: ShopLocale; label: string }) {
  const to = otherLocale(locale);
  const ref = useRef<HTMLAnchorElement>(null);
  const aim = (event: SyntheticEvent<HTMLAnchorElement>) => aimAt(event.currentTarget, to);
  useEffect(() => {
    if (ref.current) aimAt(ref.current, to);
  }, [to]);
  return (
    <div className="border-b border-(--yt-rule) bg-(--yt-page)" data-testid="language-offer">
      <div className="shell flex justify-end">
        <a
          ref={ref}
          href={switchHref(to, "/")}
          lang={htmlLang(to)}
          hrefLang={htmlLang(to)}
          onPointerDown={aim}
          onMouseEnter={aim}
          onFocus={aim}
          onClick={aim}
          className={cx(
            "inline-flex min-h-(--yt-target) items-center px-1 text-(--yt-link) underline",
            TYPE.label,
            FOCUS_RING_INSET,
          )}
        >
          {label}
        </a>
      </div>
    </div>
  );
}
