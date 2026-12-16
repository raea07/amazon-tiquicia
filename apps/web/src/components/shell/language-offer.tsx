import { otherLocale, preferredShopLocale, type ShopLocale } from "@yuntera/i18n";
import { cx, FOCUS_RING_INSET, TYPE } from "@yuntera/ui";
import { headers } from "next/headers";
import { LanguageSwitchLink } from "./language-link";

/**
 * The one-line offer of the other language above the header (owner decision
 * D7 A, docs/research/english-translation-plan.md item 4): on a Spanish page
 * «Read this page in English», on an English page «Ver esta página en
 * español». It is shown only to a visitor whose browser puts the other
 * language first (its Accept-Language header), so most shoppers see the
 * header as the first thing on the page, as SISTEMA.md §7 draws it. Every
 * visitor also finds the same link in the footer (footer.tsx), and a
 * signed-in shopper on the account page.
 *
 * The browser's language never chooses the language of a page and never
 * redirects: it only decides whether this line is drawn. The line is not
 * drawn on the pages with the closed header (checkout, sign-in): it is marked
 * as one of the open header's parts, which the style rules of globals.css
 * hide there.
 *
 * The row is a region named in the page's language («Idioma de la página»),
 * so it sits in a landmark like the rest of the page. It stays out of the
 * sticky header, so it scrolls away and never takes screen height; when focus
 * comes back to it, the header shows at once in its place below the row
 * (header-behavior.tsx), so the row is never covered.
 *
 * It reads a request header, so the layout draws it inside <Suspense>.
 */
export async function LanguageOffer({
  locale,
  label,
  regionLabel,
}: {
  locale: ShopLocale;
  label: string;
  regionLabel: string;
}) {
  const preferred = preferredShopLocale((await headers()).get("accept-language"));
  if (preferred !== otherLocale(locale)) return null;
  return (
    <section
      aria-label={regionLabel}
      className="border-b border-(--yt-rule) bg-(--yt-page)"
      data-testid="language-offer"
      data-header-part="open"
    >
      <div className="shell flex justify-end">
        <LanguageSwitchLink
          locale={locale}
          label={label}
          className={cx(
            "inline-flex min-h-(--yt-target) items-center px-1 text-(--yt-link) underline",
            TYPE.label,
            FOCUS_RING_INSET,
          )}
        />
      </div>
    </section>
  );
}
