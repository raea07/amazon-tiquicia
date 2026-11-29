import { localePath } from "@yuntera/i18n";
import { BackLink } from "@yuntera/next-kit/back-link";
import { cx, KEEP, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { Suspense } from "react";
import { NotificationForm } from "@/components/auth-forms";
import { ErrorState, LoadingBlocks } from "@/components/shared/states";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

/**
 * The shopper's notices (SISTEMA.md §8.1 web cuenta/notificaciones, T11,
 * cuenta.html «Avisos»): 720 px wide at most; back to the account, the
 * title, one sentence, then the form: channel boxes, the mobile number, the
 * separate and unticked advertising consent with its sentence, and one
 * «Guardar avisos». The result shows at the top of the form (§5.26).
 */

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.notifications.metaTitle, robots: { index: false } };
}

export default async function NotificationsPage() {
  const [locale, { account }] = await Promise.all([getLocale(), getWords()]);
  const t = account.notifications;
  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="flex max-w-180 flex-col gap-6">
        <BackLink href={localePath(locale, "/cuenta") as Route}>{t.back}</BackLink>
        <div className="flex flex-col gap-2">
          <h1 className={cx(TYPE.title, "text-(--yt-ink)", KEEP.anywhere)}>{t.title}</h1>
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)", KEEP.breakWord)}>{t.intro}</p>
        </div>
        <div className="border-t-2 border-(--yt-ink) pt-6">
          <Suspense fallback={<LoadingBlocks lines={6} />}>
            <Settings />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Settings() {
  await requireViewer("/cuenta/notificaciones");
  const { account } = await getWords();
  let settings: Awaited<
    ReturnType<Awaited<ReturnType<typeof sessionApi>>["myNotificationSettings"]>
  >;
  try {
    settings = await (await sessionApi()).myNotificationSettings();
  } catch (error) {
    console.error(error);
    return (
      <ErrorState
        title={account.account.failedTitle}
        action={{ href: "/cuenta/notificaciones", label: account.account.retry }}
      >
        {account.account.failedBody}
      </ErrorState>
    );
  }
  return (
    <NotificationForm
      words={{
        ...account.notifications,
        commercialGranted: account.notifications.commercialGranted("{day}"),
      }}
      settings={{
        ...settings,
        // Offer the profile's phone when it is a mobile; a landline cannot get WhatsApp.
        phone:
          settings.phone ??
          (/^\+506[5-8]/.test(settings.profile_phone ?? "") ? settings.profile_phone : null),
      }}
    />
  );
}
