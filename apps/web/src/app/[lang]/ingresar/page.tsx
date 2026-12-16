import { localePath } from "@yuntera/i18n";
import { PASSWORD_MIN_LENGTH } from "@yuntera/next-kit/auth-rules";
import { endedSessionMessage } from "@yuntera/next-kit/guard";
import { endedSessionNotice } from "@yuntera/next-kit/server";
import { carretaButtonClass, cx, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm, SignUpForm } from "@/components/auth-forms";
import { LoadingBlocks } from "@/components/shared/states";
import { ClosedHeader } from "@/components/shell/closed-header";
import Link from "@/components/shell/link";
import { getViewer, safeReturnPath } from "@/lib/session";
import { getLocale, getWords } from "@/lib/words";

/**
 * Sign-in and sign-up (SISTEMA.md T13, ingresar.html): the closed header; the
 * form in the first column (440 px from 900 px) and, under a 2 px ink rule,
 * the other way in: «¿Primera vez en Yuntera?» with «Crear una cuenta», or
 * «¿Ya tiene cuenta?» with «Ingresar». The address keeps `siguiente` (where to
 * go afterwards, made safe) and `modo=crear` for the sign-up.
 */

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * The tab names the form the page shows: «Crear su cuenta» with `modo=crear`.
 * Reading the query is runtime data; the page's own query read inside
 * <Suspense> already makes it partly dynamic, so the title streams in.
 */
export async function generateMetadata({
  searchParams,
}: PageProps<"/[lang]/ingresar">): Promise<Metadata> {
  const [{ account }, query] = await Promise.all([getWords(), searchParams]);
  const creating = one(query.modo) === "crear";
  return {
    title: creating ? account.signUp.metaTitle : account.signIn.metaTitle,
    robots: { index: false },
  };
}

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/ingresar">) {
  const { account } = await getWords();
  return (
    <>
      <ClosedHeader back="shop" />
      <div className="shell pt-8 pb-16 desk:pt-12">
        <Suspense
          fallback={
            <div className="max-w-md" role="status">
              <span className="sr-only">{account.signIn.loading}</span>
              <LoadingBlocks lines={4} />
            </div>
          }
        >
          <Access searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Access({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, locale, words] = await Promise.all([searchParams, getLocale(), getWords()]);
  const returnTo = safeReturnPath(one(query.siguiente));
  if (await getViewer()) redirect(localePath(locale, returnTo) as Route);

  const creating = one(query.modo) === "crear";
  const other = `/ingresar?${new URLSearchParams({
    ...(creating ? {} : { modo: "crear" }),
    siguiente: returnTo,
  })}`;
  const t = words.account;
  const humanCheck = words.shared.humanCheck.legend;
  const keptSpanish = words.shell.language.keptSpanish;
  const ended = await endedSessionNotice();
  // next-kit says why the session ended in Spanish; the page says it in its own words.
  const notice = ended
    ? ended === endedSessionMessage("idle")
      ? t.signIn.endedIdle
      : t.signIn.endedExpired
    : null;

  return (
    <div className="grid gap-12 desk:grid-cols-2 desk:gap-16">
      <section aria-labelledby="ingresar-titulo" className="flex max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 id="ingresar-titulo" className={cx(TYPE.title, "text-(--yt-ink)")}>
            {creating ? t.signUp.title : t.signIn.title}
          </h1>
          {creating ? (
            <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{t.signUp.intro}</p>
          ) : null}
        </div>
        {creating ? (
          <SignUpForm
            returnTo={returnTo}
            words={{ ...t.signUp, ruleLength: t.signUp.ruleLength(PASSWORD_MIN_LENGTH) }}
            humanCheck={humanCheck}
            keptSpanish={keptSpanish}
          />
        ) : (
          <SignInForm
            returnTo={returnTo}
            notice={notice}
            words={t.signIn}
            sentTo={t.authErrors.sentTo("{email}")}
            humanCheck={humanCheck}
            keptSpanish={keptSpanish}
          />
        )}
      </section>
      <section
        aria-labelledby="otra-via"
        className="flex flex-col gap-4 self-start border-t-2 border-(--yt-ink) pt-6"
      >
        <h2 id="otra-via" className={cx(TYPE.section, "text-(--yt-ink)")}>
          {creating ? t.signUp.haveAccountTitle : t.signIn.firstTimeTitle}
        </h2>
        <p className={cx(TYPE.body, "text-(--yt-ink)")}>
          {creating ? t.signUp.haveAccountBody : t.signIn.firstTimeBody}
        </p>
        <Link
          href={other as Route}
          className={carretaButtonClass({ kind: "outline", block: true })}
          data-testid="sign-in-switch"
        >
          {creating ? t.signUp.signIn : t.signIn.createAccount}
        </Link>
      </section>
    </div>
  );
}
