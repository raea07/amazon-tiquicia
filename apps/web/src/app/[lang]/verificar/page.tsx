import { localePath } from "@yuntera/i18n";
import { SecondFactorForm } from "@yuntera/next-kit/client";
import { getSecurity, safeReturnPath } from "@yuntera/next-kit/server";
import { cx, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/account-actions";
import { ShopSubmit } from "@/components/shared/forms";
import { LoadingBlocks } from "@/components/shared/states";
import { ClosedHeader } from "@/components/shell/closed-header";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import { signInUrl } from "@/lib/session";
import { getLocale, getWords, wordsFor } from "@/lib/words";

/**
 * The second step after the password (SISTEMA.md T13 verify step): the
 * closed header, the title, one 6-digit field (next-kit's SecondFactorForm,
 * `one-time-code`), and only the way out: signing out. Nothing else of the
 * shop is reachable until the step is passed (next-kit's proxy).
 */

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.verify.metaTitle, robots: { index: false } };
}

export default async function VerifyPage({ searchParams }: PageProps<"/[lang]/verificar">) {
  const { account } = await getWords();
  const t = account.verify;
  return (
    <>
      <ClosedHeader back="shop" />
      <div className="shell pt-8 pb-16 desk:pt-12">
        <section aria-labelledby="verificar-titulo" className="flex max-w-md flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 id="verificar-titulo" className={cx(TYPE.title, "text-(--yt-ink)")}>
              {t.title}
            </h1>
            <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{t.intro}</p>
          </div>
          <Suspense fallback={<LoadingBlocks lines={3} />}>
            <Verify searchParams={searchParams} />
          </Suspense>
          <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{t.lostPhone}</p>
          <form action={signOut} className="border-t border-(--yt-rule) pt-4">
            <ShopSubmit kind="outline" pendingLabel={t.signingOut}>
              {t.signOut}
            </ShopSubmit>
          </form>
        </section>
      </div>
    </>
  );
}

async function Verify({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, locale] = await Promise.all([searchParams, getLocale()]);
  const returnTo = safeReturnPath(one(query.siguiente));
  const security = await getSecurity();
  if (!security) redirect(signInUrl(returnTo, locale));
  if (security.aal === "aal2" || !security.factorId)
    redirect(localePath(locale, returnTo) as Route);
  return (
    <KeptSpanish locale={locale} note={wordsFor(locale).shell.language.keptSpanish}>
      <SecondFactorForm returnTo={localePath(locale, returnTo)} />
    </KeptSpanish>
  );
}
