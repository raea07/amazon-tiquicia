import { brand } from "@yuntera/brand";
import { cx, FOCUS_RING, TYPE } from "@yuntera/ui";
import type { Route } from "next";
import Link from "@/components/shell/link";
import { getLocale, getWords } from "@/lib/words";
import { LanguageSwitchLink } from "./language-link";

/** A footer link (§7): 44 px tall, ink, underlined on hover. */
const footerLink = cx(
  "inline-flex min-h-(--yt-target) items-center text-(--yt-ink) underline-offset-3 hover:underline",
  TYPE.small,
  FOCUS_RING,
);

/** A footer list's heading (`.footer h2`): Fira 700 15/20. */
const listHeading = cx(TYPE.label, "mb-1 font-bold text-(--yt-ink)");

/**
 * The shop's footer (SISTEMA.md §7, `home.html`): a band with the facts
 * strip, «Dónde entregamos» first (the areas as links to the zone check),
 * then the Ayuda and Yuntera lists, and the legal line. It carries what Costa
 * Rican consumer law asks an online shop to keep in plain sight: who runs
 * it, how to reach them and where to complain. The legal identity is a
 * placeholder until the company exists. No tagline. The last line offers the
 * page in the other language (D7 A), written in that language, for every
 * visitor (the line above the header is only for a browser that prefers it).
 */
export async function Footer() {
  const [{ shell }, locale] = await Promise.all([getWords(), getLocale()]);
  const { footer } = shell;
  const helpLinks: [string, string][] = [
    ["/ayuda#entregas", footer.help.delivery],
    ["/ayuda#devoluciones", footer.help.returns],
    ["/ayuda#pagos", footer.help.payments],
    ["/reclamo", footer.help.complaint],
  ];
  const aboutLinks: [string, string][] = [
    ["/ayuda#como-ordenamos", footer.about.ranking],
    ["/ayuda#terminos", footer.about.terms],
    ["/ayuda#privacidad", footer.about.privacy],
    ["/ayuda/eliminar-cuenta", footer.about.deleteAccount],
  ];
  return (
    <footer className="mt-12 bg-(--yt-band) pt-8 pb-6 text-(--yt-ink) [overflow-wrap:break-word]">
      <div className="shell">
        <div
          className={cx(
            TYPE.small,
            "grid gap-2 border-b border-(--yt-rule) pb-6 desk:grid-cols-3 desk:gap-6",
          )}
        >
          <p>
            <b>{footer.facts.payTitle}</b> {footer.facts.pay}
          </p>
          <p>
            <b>{footer.facts.returnsTitle}</b> {footer.facts.returns}
          </p>
          <p>
            <b>{footer.facts.deliveryTitle}</b> {footer.facts.delivery}
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 desk:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
          <nav aria-labelledby="pie-entregas" className="sm:col-span-2 desk:col-span-1">
            <h2 id="pie-entregas" className={listHeading}>
              {footer.whereTitle}
            </h2>
            <p className={cx(TYPE.small, "max-w-prose")}>{footer.where}</p>
            <ul className="mt-1 columns-2 gap-6 desk:columns-3">
              {footer.areas.map((area) => (
                <li key={area}>
                  <Link href="/zona" className={footerLink}>
                    {area}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/zona" className={footerLink}>
                  {footer.checkZone}
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-labelledby="pie-ayuda">
            <h2 id="pie-ayuda" className={listHeading}>
              {footer.helpTitle}
            </h2>
            <ul>
              {helpLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href as Route} className={footerLink}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="pie-yuntera">
            <h2 id="pie-yuntera" className={listHeading}>
              {footer.aboutTitle}
            </h2>
            <ul>
              {aboutLinks.map(([href, label]) => (
                <li key={href}>
                  <Link href={href as Route} className={footerLink}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className={cx(TYPE.fine, "mt-6 border-t border-(--yt-rule) pt-4 text-(--yt-ink-muted)")}>
          {footer.legal(brand.legalName, brand.name, brand.support.email)}
        </p>
        <p className="mt-2">
          <LanguageSwitchLink
            locale={locale}
            label={shell.language.offerOther}
            className={cx(footerLink, "underline")}
            testId="language-footer"
          />
        </p>
      </div>
    </footer>
  );
}
