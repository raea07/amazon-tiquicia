import "server-only";
import { messageFor } from "@yuntera/db";
import { Alert, buttonClass, Skeleton } from "@yuntera/ui";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { isLinkType, isTokenHash } from "../auth-rules";
import {
  ChangePasswordForm,
  ConfirmLinkForm,
  DeleteAccountForm,
  EnrolFactor,
  NewPasswordForm,
  RecoveryForm,
  RemoveFactorForm,
  SecondFactorBadge,
  SecondFactorForm,
} from "../client/account-forms";
import {
  dbLocale,
  type KitLocale,
  kitWords,
  type Language,
  language,
  type PathOf,
} from "../language";
import { safeReturnPath, signInPath } from "../paths";
import { getSecurity, isRecoverySession, recoveryJustFinished } from "../server/account";
import { redirectTo, requireViewer } from "../server/session";
import { sessionApi } from "../server/supabase";

/**
 * The account-security pages every app shows the same way. Each app's route
 * file renders one of these (see apps/<app>/src/app/recuperar/page.tsx and the
 * others). Anything that reads the session or the address sits inside
 * <Suspense>, as Cache Components require.
 *
 * Each page takes the language (`locale`, Spanish unless "en") and the way to
 * write an address in it (`path`; by default Spanish addresses as they are,
 * English ones under /en). Without them a page reads and links exactly as it
 * always did, which is what the seller centre, the console and the field app
 * rely on (decision 86).
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type SignOut = () => Promise<void>;
type Where = { locale: KitLocale; path: PathOf };

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** The narrow card the sign-in pages use. */
function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="shell flex justify-center py-10">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-sm">
        {/* A title longer than the line may break (SISTEMA §3 rule 6). */}
        <h1 className="text-2xl font-bold [overflow-wrap:anywhere]">{title}</h1>
        {intro ? (
          <div className="mt-1 mb-5 text-sm text-ink-muted">{intro}</div>
        ) : (
          <div className="mb-5" />
        )}
        {children}
      </div>
    </div>
  );
}

function SignOutButton({ signOut, label }: { signOut: SignOut; label: string }) {
  return (
    <form action={signOut} className="mt-5 border-t border-border pt-4">
      <button type="submit" className={buttonClass({ variant: "ghost", size: "sm" })}>
        {label}
      </button>
    </form>
  );
}

// ── Password reset ──────────────────────────────────────────────────────────

export function RecoveryPage(given: Language = {}) {
  const { locale, path } = language(given);
  const words = kitWords(locale).recovery;
  return (
    <AuthCard title={words.title} intro={words.intro}>
      <RecoveryForm locale={locale} />
      <p className="mt-5 border-t border-border pt-4 text-sm">
        {words.remembered}{" "}
        <Link href={path("/ingresar") as never} className="font-semibold text-link underline">
          {words.backToSignIn}
        </Link>
      </p>
    </AuthCard>
  );
}

/** `home` is where «Continuar» goes at the end, already in the page's language. */
export function NewPasswordPage({ home, ...given }: { home?: string } & Language) {
  const where = language(given);
  return (
    <AuthCard title={kitWords(where.locale).newPassword.title}>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <NewPassword home={home ?? where.path("/")} where={where} />
      </Suspense>
    </AuthCard>
  );
}

async function NewPassword({ home, where }: { home: string; where: Where }) {
  const { locale, path } = where;
  const words = kitWords(locale);
  const security = await getSecurity();
  if (!security) {
    return (
      <Alert tone="danger" title={words.newPassword.linkDeadTitle}>
        <p>{words.newPassword.linkDead}</p>
        <p className="mt-2">
          <Link href={path("/recuperar") as never} className="font-semibold underline">
            {words.newPassword.askAgain}
          </Link>
        </p>
      </Alert>
    );
  }
  if (await recoveryJustFinished()) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success" title={words.newPassword.doneTitle}>
          {words.newPassword.done}
        </Alert>
        <Link href={home as never} className={buttonClass({ block: true })}>
          {words.common.continue}
        </Link>
      </div>
    );
  }
  // Signed in, but not through a reset link or code: the current password is
  // asked for on the account page instead.
  if (!(await isRecoverySession())) {
    return (
      <Alert tone="warning" title={words.newPassword.wrongPageTitle}>
        <p>{words.newPassword.wrongPage}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <Link href={path("/cuenta") as never} className="font-semibold underline">
            {words.newPassword.toAccount}
          </Link>
          <Link href={path("/recuperar") as never} className="font-semibold underline">
            {words.newPassword.askReset}
          </Link>
        </p>
      </Alert>
    );
  }
  return (
    <NewPasswordForm
      needsCode={Boolean(security.factorId) && security.aal !== "aal2"}
      home={home}
      locale={locale}
    />
  );
}

// ── E-mail links ────────────────────────────────────────────────────────────

function linkCopy(
  locale: KitLocale,
  type: unknown,
): { title: string; intro: string; button: string } {
  const words = kitWords(locale).links;
  if (type === "recovery") {
    return { title: words.recoveryTitle, intro: words.recoveryIntro, button: words.recoveryButton };
  }
  if (type === "email_change") {
    return {
      title: words.emailChangeTitle,
      intro: words.emailChangeIntro,
      button: words.emailChangeButton,
    };
  }
  return { title: words.confirmTitle, intro: words.confirmIntro, button: words.confirmButton };
}

/**
 * Where every e-mail link lands (`/auth/confirm?token_hash=…&type=…`). The
 * page only shows a button; the token is checked when it is pressed, on the
 * server, which then sets the session cookie. Opening the link — as mail
 * scanners do — uses nothing up.
 */
export function ConfirmLinkPage({
  searchParams,
  ...given
}: { searchParams: SearchParams } & Language) {
  return (
    <Suspense
      fallback={
        <div className="shell flex justify-center py-10">
          <Skeleton className="h-64 w-full max-w-md" />
        </div>
      }
    >
      <ConfirmLink searchParams={searchParams} where={language(given)} />
    </Suspense>
  );
}

async function ConfirmLink({ searchParams, where }: { searchParams: SearchParams; where: Where }) {
  const { locale, path } = where;
  const words = kitWords(locale);
  const query = await searchParams;
  const tokenHash = one(query.token_hash);
  const type = one(query.type);
  const copy = linkCopy(locale, type);
  if (!isTokenHash(tokenHash) || !isLinkType(type)) {
    return (
      <AuthCard title={words.links.incompleteTitle}>
        <Alert tone="danger">
          <p>{words.links.incomplete}</p>
          <p className="mt-2">
            <Link href={path("/recuperar") as never} className="font-semibold underline">
              {words.links.resetPassword}
            </Link>{" "}
            ·{" "}
            <Link href={path("/ingresar") as never} className="font-semibold underline">
              {words.common.signIn}
            </Link>
          </p>
        </Alert>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={copy.title} intro={copy.intro}>
      <ConfirmLinkForm tokenHash={tokenHash} type={type} button={copy.button} locale={locale} />
    </AuthCard>
  );
}

// ── Second factor ───────────────────────────────────────────────────────────

/** The second step after the password. Nothing else is reachable from here but signing out. */
export function VerifyPage({
  searchParams,
  signOut,
  ...given
}: {
  searchParams: SearchParams;
  signOut: SignOut;
} & Language) {
  const where = language(given);
  const words = kitWords(where.locale).secondFactor;
  return (
    <AuthCard title={words.title} intro={words.verifyIntro}>
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Verify searchParams={searchParams} where={where} />
      </Suspense>
      <SignOutButton signOut={signOut} label={words.signOutOther} />
    </AuthCard>
  );
}

async function Verify({ searchParams, where }: { searchParams: SearchParams; where: Where }) {
  const { locale, path } = where;
  const returnTo = safeReturnPath(path(safeReturnPath(one((await searchParams).siguiente))));
  const security = await getSecurity();
  if (!security) redirectTo(signInPath(returnTo, path));
  if (security.aal === "aal2" || !security.factorId) redirectTo(returnTo);
  return (
    <>
      <SecondFactorForm returnTo={returnTo} locale={locale} />
      <p className="mt-4 text-sm text-ink-muted">{kitWords(locale).secondFactor.lostPhone}</p>
    </>
  );
}

/** Turning the second factor on, or managing it once it is on. */
export function SecondFactorPage({
  searchParams,
  signOut,
  ...given
}: {
  searchParams: SearchParams;
  signOut: SignOut;
} & Language) {
  const where = language(given);
  const words = kitWords(where.locale);
  return (
    <AuthCard title={words.secondFactor.title} intro={words.secondFactor.setupIntro}>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <SecondFactor searchParams={searchParams} where={where} />
      </Suspense>
      <SignOutButton signOut={signOut} label={words.common.signOut} />
    </AuthCard>
  );
}

function outcomeOf(
  locale: KitLocale,
  state: string | undefined,
): { tone: "success" | "info"; text: string } | null {
  const words = kitWords(locale).secondFactor;
  if (state === "activada") return { tone: "success", text: words.activated };
  if (state === "quitada") return { tone: "info", text: words.removed };
  if (state === "cambiar") return { tone: "info", text: words.replace };
  return null;
}

async function SecondFactor({ searchParams, where }: { searchParams: SearchParams; where: Where }) {
  const { locale, path } = where;
  const words = kitWords(locale);
  const query = await searchParams;
  const next = one(query.siguiente);
  const outcome = outcomeOf(locale, one(query.estado));
  const notice = outcome ? <Alert tone={outcome.tone}>{outcome.text}</Alert> : null;
  const security = await getSecurity();
  if (!security) redirectTo(signInPath("/dos-pasos", path));
  if (security.factorId && security.aal !== "aal2") {
    redirectTo(path(`/verificar?siguiente=${encodeURIComponent(path("/dos-pasos"))}`));
  }
  if (security.factorId) {
    return (
      <div className="flex flex-col gap-4">
        {notice}
        <p className="flex items-center gap-2 text-sm">
          {words.secondFactor.state} <SecondFactorBadge active locale={locale} />
        </p>
        <RemoveFactorForm locale={locale} />
        {security.mfaRequired ? (
          <p className="text-sm text-ink-muted">{words.secondFactor.requiredRemove}</p>
        ) : null}
        <Link href={path("/cuenta") as never} className={buttonClass({ variant: "secondary" })}>
          {words.common.backToAccount}
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {notice}
      {security.mfaRequired ? (
        <Alert tone="warning" title={words.secondFactor.requiredTitle}>
          {words.secondFactor.required}
        </Alert>
      ) : null}
      <EnrolFactor
        returnTo={next ? safeReturnPath(path(safeReturnPath(next))) : undefined}
        locale={locale}
      />
    </div>
  );
}

// ── The account page's security section ─────────────────────────────────────

/**
 * Password change, the second factor (where `secondFactor` is offered) and the
 * way to delete the account, for an app's account page.
 */
export function AccountSecuritySection({
  secondFactor = false,
  ...given
}: { secondFactor?: boolean } & Language) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <AccountSecurity secondFactor={secondFactor} where={language(given)} />
    </Suspense>
  );
}

async function AccountSecurity({ secondFactor, where }: { secondFactor: boolean; where: Where }) {
  const { locale, path } = where;
  const words = kitWords(locale);
  const security = secondFactor ? await getSecurity() : null;
  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="contrasena"
        className="rounded-lg border border-border bg-surface p-5"
      >
        <h2 id="contrasena" className="text-lg font-bold">
          {words.change.title}
        </h2>
        <p className="mt-1 mb-4 text-sm text-ink-muted">{words.change.intro}</p>
        <ChangePasswordForm locale={locale} />
      </section>

      {secondFactor ? (
        <section
          aria-labelledby="dos-pasos"
          className="rounded-lg border border-border bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="dos-pasos" className="text-lg font-bold">
              {words.secondFactor.title}
            </h2>
            <SecondFactorBadge active={Boolean(security?.factorId)} locale={locale} />
          </div>
          <p className="mt-1 mb-4 text-sm text-ink-muted">
            {security?.factorId ? words.secondFactor.onBody : words.secondFactor.offBody}
          </p>
          <Link
            href={path("/dos-pasos") as never}
            className={buttonClass({ variant: "secondary" })}
          >
            {security?.factorId ? words.secondFactor.manage : words.secondFactor.activate}
          </Link>
        </section>
      ) : null}

      <section
        aria-labelledby="eliminar"
        className="rounded-lg border border-border bg-surface p-5"
      >
        <h2 id="eliminar" className="text-lg font-bold">
          {words.deletion.title}
        </h2>
        <p className="mt-1 mb-4 text-sm text-ink-muted">{words.deletion.sectionBody}</p>
        <Link
          href={path("/cuenta/eliminar") as never}
          className={buttonClass({ variant: "ghost" })}
        >
          {words.deletion.link}
        </Link>
      </section>
    </div>
  );
}

// ── Account deletion ────────────────────────────────────────────────────────

/** What deleting an account erases and what the law makes Yuntera keep. Also on the public page. */
export function DeletionTerms({ locale }: { locale?: KitLocale } = {}) {
  const words = kitWords(locale).deletion;
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div>
        <h2 className="text-base font-bold">{words.erasedTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {words.erased.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-base font-bold">{words.keptTitle}</h2>
        <p className="mt-2">{words.kept}</p>
      </div>
      <div>
        <h2 className="text-base font-bold">{words.afterTitle}</h2>
        <p className="mt-2">{words.after}</p>
      </div>
    </div>
  );
}

export function DeleteAccountPage(given: Language = {}) {
  const where = language(given);
  return (
    <div className="shell flex justify-center py-10">
      <div className="w-full max-w-2xl rounded-lg border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold [overflow-wrap:anywhere]">
          {kitWords(where.locale).deletion.title}
        </h1>
        <div className="mt-5">
          <Suspense fallback={<Skeleton className="h-96" />}>
            <DeleteAccount where={where} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function DeleteAccount({ where }: { where: Where }) {
  const { locale, path } = where;
  const words = kitWords(locale);
  await requireViewer("/cuenta/eliminar", where);
  const check = await (await sessionApi()).accountDeletionCheck();
  return (
    <div className="flex flex-col gap-6">
      <DeletionTerms locale={locale} />
      {check.blockers.length > 0 ? (
        <Alert tone="warning" title={words.deletion.blockedTitle}>
          <ul className="list-disc space-y-1 pl-5">
            {check.blockers.map((code) => (
              <li key={code}>{messageFor(code, dbLocale(locale))}</li>
            ))}
          </ul>
          <p className="mt-2">{words.deletion.blockedNext}</p>
        </Alert>
      ) : (
        <section aria-labelledby="confirmar" className="border-t border-border pt-5">
          <h2 id="confirmar" className="text-base font-bold">
            {words.deletion.confirmTitle}
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink-muted">
            {check.orders_kept > 0
              ? words.deletion.keptOrders(check.orders_kept)
              : words.deletion.noOrders}
          </p>
          <DeleteAccountForm locale={locale} />
        </section>
      )}
      <Link href={path("/cuenta") as never} className={buttonClass({ variant: "secondary" })}>
        {words.deletion.keep}
      </Link>
    </div>
  );
}

/** Shown once the account is gone. Needs no session. `home` is already in the page's language. */
export function AccountDeletedPage({ home, ...given }: { home?: string } & Language) {
  const { locale, path } = language(given);
  const words = kitWords(locale).deleted;
  return (
    <AuthCard title={words.title}>
      <div className="flex flex-col gap-4 text-sm">
        <p>{words.body}</p>
        <p>{words.again}</p>
        <Link href={(home ?? path("/")) as never} className={buttonClass({ block: true })}>
          {words.home}
        </Link>
      </div>
    </AuthCard>
  );
}
