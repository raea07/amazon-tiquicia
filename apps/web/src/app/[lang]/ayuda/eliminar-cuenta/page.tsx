import { brand } from "@yuntera/brand";
import { carretaButtonClass, cx, KEEP, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { DeletionTerms } from "@/components/auth-forms";
import Link from "@/components/shell/link";
import { languageAlternates } from "@/lib/seo";
import { getLocale, getWords } from "@/lib/words";

/**
 * The public page about deleting an account (SISTEMA.md T15). Both app
 * stores ask for a web address where anyone, signed in or not, can learn how
 * to request deletion and what is kept; this is it, for all four apps.
 * Static: no session needed.
 */

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { account }] = await Promise.all([getLocale(), getWords()]);
  return {
    title: account.deletionHelp.metaTitle,
    description: account.deletionHelp.metaDescription,
    alternates: languageAlternates(locale, "/ayuda/eliminar-cuenta"),
  };
}

export default async function DeletionHelpPage() {
  const { account } = await getWords();
  const t = account.deletionHelp;
  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="flex max-w-prose flex-col gap-10 text-(--yt-ink)">
        <div className="flex flex-col gap-2">
          <h1 className={cx(TYPE.title, KEEP.anywhere)}>{t.title}</h1>
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{t.intro}</p>
        </div>

        <section aria-labelledby="como" className={cx("flex flex-col gap-3", TYPE.body)}>
          <h2 id="como" className={TYPE.section}>
            {t.howTitle}
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            {t.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p>{t.immediate}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/cuenta/eliminar" className={carretaButtonClass({ kind: "outline" })}>
              {t.deleteLink}
            </Link>
            <Link href="/recuperar" className={carretaButtonClass({ kind: "linkButton" })}>
              {t.forgotLink}
            </Link>
          </div>
          <p className={cx(TYPE.small, "text-(--yt-ink-muted)", KEEP.breakWord)}>
            {t.byEmail(brand.support.email)}
          </p>
        </section>

        <section aria-labelledby="cuando-no" className={cx("flex flex-col gap-3", TYPE.body)}>
          <h2 id="cuando-no" className={TYPE.section}>
            {t.waitTitle}
          </h2>
          <p>{t.waitIntro}</p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {t.waitReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>

        <section
          aria-label={account.deletion.erasedTitle}
          className="border-t border-(--yt-rule) pt-8"
        >
          <DeletionTerms
            words={{
              erasedTitle: account.deletion.erasedTitle,
              erased: account.deletion.erased,
              keptTitle: account.deletion.keptTitle,
              kept: account.deletion.kept,
              afterTitle: account.deletion.afterTitle,
              after: account.deletion.after,
            }}
          />
        </section>
      </div>
    </div>
  );
}
