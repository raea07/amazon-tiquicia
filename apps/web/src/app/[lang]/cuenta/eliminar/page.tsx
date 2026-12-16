import { messageFor } from "@yuntera/db";
import { DeleteAccountForm } from "@yuntera/next-kit/client";
import { carretaButtonClass, cx, Notice, StateBlock, TYPE } from "@yuntera/ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { DeletionTerms } from "@/components/auth-forms";
import { ErrorState, LoadingBlocks } from "@/components/shared/states";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import Link from "@/components/shell/link";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

/**
 * Deleting the account (SISTEMA.md T14 destructive confirmation, avisos.html
 * «¿Eliminar su cuenta?»): the `!` disc, the question as the title, what is
 * erased and what is kept, then either why it cannot happen yet (a warn
 * notice with the database's reasons) or the confirmation: next-kit's form
 * (password, the unticked «entiendo» box, the danger button naming the
 * action), and «No, volver a mi cuenta».
 */

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.deletion.metaTitle, robots: { index: false } };
}

export default async function DeleteAccountPage() {
  const { account } = await getWords();
  const t = account.deletion;
  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="flex max-w-160 flex-col gap-8">
        <StateBlock picture="error" title={t.title} headingLevel={1}>
          {t.intro}
        </StateBlock>
        <DeletionTerms
          words={{
            erasedTitle: t.erasedTitle,
            erased: t.erased,
            keptTitle: t.keptTitle,
            kept: t.kept,
            afterTitle: t.afterTitle,
            after: t.after,
          }}
        />
        <Suspense fallback={<LoadingBlocks lines={3} />}>
          <Confirm />
        </Suspense>
        <div>
          <Link href="/cuenta" className={carretaButtonClass({ kind: "outline" })}>
            {t.keep}
          </Link>
        </div>
      </div>
    </div>
  );
}

async function Confirm() {
  await requireViewer("/cuenta/eliminar");
  const [locale, { account, shell }] = await Promise.all([getLocale(), getWords()]);
  const t = account.deletion;
  let check: Awaited<ReturnType<Awaited<ReturnType<typeof sessionApi>>["accountDeletionCheck"]>>;
  try {
    check = await (await sessionApi()).accountDeletionCheck();
  } catch (error) {
    // The check decides whether the form may show at all: without it, say so
    // and offer to try again (§11 error), never the confirmation.
    console.error(error);
    return (
      <ErrorState
        title={t.checkFailedTitle}
        action={{ href: "/cuenta/eliminar", label: account.account.retry }}
      >
        {t.checkFailedBody}
      </ErrorState>
    );
  }
  if (check.blockers.length > 0) {
    return (
      <Notice kind="warn" title={t.blockedTitle} data-testid="deletion-blocked">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {check.blockers.map((code) => (
            <li key={code}>{messageFor(code, locale === "en" ? "en" : "es-CR")}</li>
          ))}
        </ul>
        <p className="mt-2">{t.blockedNext}</p>
      </Notice>
    );
  }
  return (
    <section
      aria-labelledby="confirmar"
      className="flex flex-col gap-4 border-t-2 border-(--yt-ink) pt-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="confirmar" className={cx(TYPE.section, "text-(--yt-ink)")}>
          {t.confirmTitle}
        </h2>
        <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>
          {check.orders_kept > 0 ? t.keptOrders(check.orders_kept) : t.noOrders}
        </p>
      </div>
      <KeptSpanish locale={locale} note={shell.language.keptSpanish}>
        <DeleteAccountForm />
      </KeptSpanish>
    </section>
  );
}
