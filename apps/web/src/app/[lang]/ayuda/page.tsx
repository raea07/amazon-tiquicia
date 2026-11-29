import { brand } from "@yuntera/brand";
import {
  complaintPromise,
  DEFAULT_RANKING,
  formatQuantity,
  refundTime,
  serviceDaysNote,
  serviceHoursText,
} from "@yuntera/core";
import { carretaButtonClass, cx, FOCUS_RING, KEEP, Notice, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "@/components/shell/link";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

/**
 * Help and the legal basics (SISTEMA.md T15, ayuda.html): from 900 px a
 * contents column (the title, the service hours, the contact, and links to
 * every section, 44 px each) beside the prose; on a phone the same in one
 * column. Prose lines stay under about 68 characters (`max-w-prose`).
 *
 * The anchors are kept for the pages that link them (C16): #entregas,
 * #devoluciones, #pagos, #horario, #reclamos, #como-ordenamos, #terminos and
 * #privacidad (the footer, the sign-up forms of the four websites and the
 * seller phone app, the product page).
 *
 * The texts under «Términos» and «Privacidad» are working drafts; they must
 * be reviewed by a Costa Rican lawyer before launch. The ranking explanation
 * reads its numbers from the constants the code uses, and the service hours
 * come from SERVICE_HOURS in packages/core/src/service-times.ts, the calendar
 * the support desk counts its targets on.
 */

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { account }] = await Promise.all([getLocale(), getWords()]);
  return {
    title: account.help.metaTitle,
    description: account.help.metaDescription,
    alternates: languageAlternates(locale, "/ayuda"),
  };
}

const LINK = "text-(--yt-link) underline underline-offset-3";

/** A link alone on its line is a 44 px target (§17); links inside a sentence stay inline. */
const BLOCK_LINK = "inline-flex min-h-(--yt-target) items-center";

export default async function HelpPage() {
  const [locale, { account }] = await Promise.all([getLocale(), getWords()]);
  const t = account.help;
  const ranking = DEFAULT_RANKING.weights;
  const percent = (value: number) => formatQuantity(Math.round(value * 100), "%", { locale });
  const email = brand.support.email;
  const sections = [
    { id: "entregas", title: t.deliveries.title },
    { id: "pagos", title: t.payments.title },
    { id: "devoluciones", title: t.returns.title },
    { id: "horario", title: t.hours.title },
    { id: "reclamos", title: t.complaints.title },
    { id: "como-ordenamos", title: t.ranking.title },
    { id: "terminos", title: t.terms.title },
    { id: "privacidad", title: t.privacy.title },
  ];

  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="grid gap-8 desk:grid-cols-4 desk:gap-12">
        <div className="flex flex-col gap-4 desk:col-span-1">
          <h1 className={cx(TYPE.title, "text-(--yt-ink)")}>{t.title}</h1>
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>
            {serviceHoursText(undefined, { locale })}
          </p>
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)", KEEP.anywhere)}>
            {t.supportEmail(email)}
          </p>
          <nav aria-label={t.contents} className="border-l-4 border-(--yt-ink) pl-4">
            <ul className="flex flex-col">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className={cx(
                      "flex min-h-(--yt-target) items-center",
                      TYPE.body,
                      LINK,
                      FOCUS_RING,
                    )}
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex max-w-prose flex-col gap-10 desk:col-span-3">
          <Section id="entregas" title={t.deliveries.title}>
            <p>{t.deliveries.body}</p>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>{t.deliveries.code}</li>
              <li>{t.deliveries.retry}</li>
              <li>{t.deliveries.late}</li>
            </ul>
            <p>
              <Link href="/zona" className={cx(BLOCK_LINK, LINK)}>
                {t.deliveries.checkZone}
              </Link>
            </p>
          </Section>

          <Section id="pagos" title={t.payments.title}>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                <strong>{t.payments.sinpeName}</strong> {t.payments.sinpe}
              </li>
              <li>
                <strong>{t.payments.cardName}</strong> {t.payments.card(brand.name)}
              </li>
              <li>
                <strong>{t.payments.cashName}</strong> {t.payments.cash}
              </li>
            </ul>
            <p>{t.payments.prices}</p>
          </Section>

          <Section id="devoluciones" title={t.returns.title}>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                <strong>{t.returns.withdrawalName}</strong> {t.returns.withdrawal}
              </li>
              <li>
                <strong>{t.returns.refundName}</strong> {t.returns.refund(refundTime({ locale }))}
              </li>
              <li>
                <strong>{t.returns.warrantyName}</strong> {t.returns.warranty}
              </li>
              <li>{t.returns.exceptions}</li>
            </ul>
            <p>{t.returns.how}</p>
            <div>
              <Link href="/pedidos" className={carretaButtonClass({ kind: "outline" })}>
                {t.returns.orders}
              </Link>
            </div>
          </Section>

          <Section id="horario" title={t.hours.title}>
            <p data-testid="service-hours">{serviceHoursText(undefined, { locale })}</p>
            <p>{serviceDaysNote({ locale })}</p>
          </Section>

          <Section id="reclamos" title={t.complaints.title}>
            <p>
              {t.complaints.formBefore}
              <Link className={LINK} href="/reclamo">
                {t.complaints.formLink}
              </Link>
              {t.complaints.formAfter}
              <a className={cx(LINK, KEEP.anywhere)} href={`mailto:${email}`}>
                {email}
              </a>
              {t.complaints.formEnd} {complaintPromise({ locale })}
            </p>
            <p>{t.complaints.authority}</p>
            <p>{t.complaints.report}</p>
            <div>
              <Link href="/reclamo" className={carretaButtonClass({ kind: "outline" })}>
                {t.complaints.action}
              </Link>
            </div>
          </Section>

          <Section id="como-ordenamos" title={t.ranking.title}>
            <p>{t.ranking.intro}</p>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>{t.ranking.rating(percent(ranking.rating))}</li>
              <li>{t.ranking.sales(percent(ranking.popularity), percent(ranking.conversion))}</li>
              <li>{t.ranking.speed(percent(ranking.speed), percent(ranking.price))}</li>
              <li>{t.ranking.down}</li>
            </ul>
            <p>{t.ranking.offers(brand.name)}</p>
          </Section>

          <Section id="terminos" title={t.terms.title}>
            <Notice kind="info" announce="none" title={t.draftTitle}>
              {t.draft}
            </Notice>
            <p>{t.terms.body(brand.name)}</p>
          </Section>

          <Section id="privacidad" title={t.privacy.title}>
            <Notice kind="info" announce="none" title={t.draftTitle}>
              {t.draft}
            </Notice>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>{t.privacy.use}</li>
              <li>{t.privacy.seller}</li>
              <li>{t.privacy.rights(email)}</li>
            </ul>
            <p>
              <Link href="/ayuda/eliminar-cuenta" className={cx(BLOCK_LINK, LINK)}>
                {t.privacy.deleteLink}
              </Link>
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className={cx("flex flex-col gap-3 text-(--yt-ink)", TYPE.body, KEEP.breakWord)}
    >
      <h2 id={id} className={cx(TYPE.section, "scroll-mt-(--yt-header-h) text-(--yt-ink)")}>
        {title}
      </h2>
      {children}
    </section>
  );
}
