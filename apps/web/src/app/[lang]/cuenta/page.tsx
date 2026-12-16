import type { WebMessages } from "@yuntera/i18n";
import { ChangePasswordForm } from "@yuntera/next-kit/client";
import { carretaButtonClass, cx, FOCUS_RING, Icon, KEEP, Notice, TYPE } from "@yuntera/ui";
import type { Metadata, Route } from "next";
import { type ReactNode, Suspense } from "react";
import { deleteAddress, signOut } from "@/app/account-actions";
import { ProfileForm } from "@/components/auth-forms";
import { AddressForm } from "@/components/shared/address-form";
import { ShopSubmit } from "@/components/shared/forms";
import { ErrorState, LoadingBlocks } from "@/components/shared/states";
import { KeptSpanish } from "@/components/shell/kept-spanish";
import { LanguageChoice } from "@/components/shell/language-choice";
import Link from "@/components/shell/link";
import { getDistricts } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { getLocale, getWords } from "@/lib/words";

/**
 * The shopper's account (SISTEMA.md T11, cuenta.html): 720 px wide at most;
 * the title with the person's name and e-mail, the hub rows (title, current
 * value, chevron), then the sections the rows lead to: their details, their
 * addresses, password and security, the language, signing out, and deleting
 * the account last (a link to the confirmation page, T14).
 *
 * The page frame is static; everything about the person sits inside
 * <Suspense> (`Account`). The notification settings have their own page
 * (/cuenta/notificaciones), which the «Avisos» row opens.
 */

type Api = Awaited<ReturnType<typeof sessionApi>>;
type Address = Awaited<ReturnType<Api["myAddresses"]>>[number];
type Words = WebMessages["account"]["account"];

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getWords();
  return { title: account.account.metaTitle, robots: { index: false } };
}

export default async function AccountPage() {
  const words = await getWords();
  return (
    <div className="shell pt-6 pb-16 desk:pt-8">
      <div className="flex max-w-180 flex-col gap-8">
        <Suspense
          fallback={
            <>
              <h1 className={cx(TYPE.title, "text-(--yt-ink)")}>{words.account.account.title}</h1>
              <LoadingBlocks lines={6} />
            </>
          }
        >
          <Account />
        </Suspense>
      </div>
    </div>
  );
}

async function Account() {
  const [words, locale] = await Promise.all([getWords(), getLocale()]);
  const t = words.account.account;
  const viewer = await requireViewer("/cuenta");
  let data: Awaited<ReturnType<typeof read>>;
  try {
    data = await read();
  } catch (error) {
    console.error(error);
    return (
      <ErrorState
        headingLevel={1}
        title={t.failedTitle}
        action={{ href: "/cuenta", label: t.retry }}
        data-testid="account-failed"
      >
        {t.failedBody}
      </ErrorState>
    );
  }
  const { profile, addresses, settings, districts } = data;
  const name = profile?.full_name ?? viewer.name ?? "";
  const main = addresses.find((address) => address.is_default) ?? addresses[0];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className={cx(TYPE.title, "text-(--yt-ink)", KEEP.anywhere)}>{t.title}</h1>
        <p className={cx(TYPE.body, "text-(--yt-ink-muted)", KEEP.anywhere)}>
          {t.who(name, profile?.email ?? viewer.email ?? "")}
        </p>
      </div>

      <nav aria-label={t.hubLabel}>
        <ul className="border-t border-(--yt-rule)" data-testid="account-hub">
          <HubRow href="/pedidos" title={t.orders} value={t.ordersValue} />
          <HubRow
            href="#direcciones"
            title={t.addresses}
            value={
              main
                ? t.addressesValue(
                    main.district,
                    main.canton,
                    Boolean(main.is_default),
                    addresses.length - 1,
                  )
                : t.addressesNone
            }
          />
          <HubRow
            href="/cuenta/notificaciones"
            title={t.notices}
            value={t.noticesValue(
              settings.email_locked || settings.email_enabled,
              settings.whatsapp_enabled,
            )}
          />
          <HubRow href="#seguridad" title={t.security} value={t.securityValue} />
          <HubRow href="/cuenta/casos" title={t.cases} value={t.casesValue} />
          <HubRow href="/ayuda" title={t.help} value={t.helpValue} />
        </ul>
      </nav>

      <Section id="datos" title={t.detailsTitle}>
        <ProfileForm
          fullName={profile?.full_name ?? ""}
          phone={profile?.phone?.replace("+506", "") ?? ""}
          words={t.profile}
        />
      </Section>

      <Section id="direcciones" title={t.addressesTitle}>
        {addresses.length > 0 ? (
          <ul className="flex flex-col" data-testid="account-addresses">
            {addresses.map((address) => (
              <AddressRow key={address.id} address={address} words={t} />
            ))}
          </ul>
        ) : (
          <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{t.addressesNone}</p>
        )}
        <details
          className="group border-t border-(--yt-rule)"
          open={addresses.length === 0}
          data-testid="account-add-address"
        >
          <summary
            className={cx(
              "flex min-h-(--yt-target) cursor-pointer items-center gap-2 text-(--yt-link) underline",
              TYPE.label,
              FOCUS_RING,
            )}
          >
            {t.addAddress}
          </summary>
          <div className="bg-(--yt-band) p-4 desk:p-6">
            <AddressForm
              districts={districts}
              defaultName={name}
              returnTo="/cuenta"
              words={words.shell.address}
            />
          </div>
        </details>
      </Section>

      <Section id="seguridad" title={t.securityTitle} intro={t.securityBody}>
        <KeptSpanish locale={locale} note={words.shell.language.keptSpanish}>
          <ChangePasswordForm />
        </KeptSpanish>
      </Section>

      <div className="border-t border-(--yt-rule) pt-8">
        <LanguageChoice back="/cuenta" />
      </div>

      <Section id="salir" title={t.signOutTitle} intro={t.signOutBody}>
        <form action={signOut}>
          <ShopSubmit kind="outline" pendingLabel={t.signingOut}>
            {t.signOut}
          </ShopSubmit>
        </form>
      </Section>

      <section
        aria-labelledby="eliminar"
        className="flex flex-col gap-3 border-t-2 border-(--yt-ink) pt-6"
      >
        <h2 id="eliminar" className={cx(TYPE.section, "text-(--yt-ink)")}>
          {t.deleteTitle}
        </h2>
        <p className={cx(TYPE.body, "text-(--yt-ink)")}>{t.deleteBody}</p>
        <div>
          <Link
            href="/cuenta/eliminar"
            className={cx(carretaButtonClass({ kind: "outline" }), "text-(--yt-danger)")}
          >
            {t.deleteLink}
          </Link>
        </div>
      </section>
    </>
  );
}

async function read() {
  const api = await sessionApi();
  const [profile, addresses, settings, districts] = await Promise.all([
    api.myProfile(),
    api.myAddresses(),
    api.myNotificationSettings(),
    getDistricts(),
  ]);
  return { profile, addresses, settings, districts };
}

/** A hub row (T11): title, current value, chevron; the whole row is the 44 px link. */
function HubRow({ href, title, value }: { href: string; title: string; value: string }) {
  return (
    <li className="border-b border-(--yt-rule)">
      <Link
        href={href as Route}
        className={cx(
          "flex min-h-(--yt-target) items-center gap-4 py-3 text-(--yt-ink) no-underline",
          FOCUS_RING,
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cx(TYPE.label, KEEP.breakWord)}>{title}</span>
          <span className={cx(TYPE.small, "text-(--yt-ink-muted)", KEEP.breakWord)}>{value}</span>
        </span>
        <Icon name="derecha" />
      </Link>
    </li>
  );
}

/** One section of the account under a rule, with its heading (the anchor the hub rows open). */
function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className="flex scroll-mt-(--yt-header-h) flex-col gap-4 border-t border-(--yt-rule) pt-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-titulo`} className={cx(TYPE.section, "text-(--yt-ink)")}>
          {title}
        </h2>
        {intro ? <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}

function AddressRow({ address, words }: { address: Address; words: Words }) {
  const who = address.label
    ? `${address.label} · ${address.recipient_name}`
    : address.recipient_name;
  return (
    <li className="flex flex-col gap-2 border-t border-(--yt-rule) py-4 first:border-t-0 first:pt-0">
      <p className={cx(TYPE.label, "text-(--yt-ink)", KEEP.breakWord)}>
        {who}
        {address.is_default ? (
          <span className={cx(TYPE.small, "ml-2 text-(--yt-ink-muted)")}>{words.main}</span>
        ) : null}
      </p>
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)", KEEP.breakWord)}>
        {address.senas}. {address.district}, {address.canton}, {address.province}.
      </p>
      {address.plus_code ? (
        <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
          {words.plusCode(address.plus_code)}
        </p>
      ) : null}
      {address.zone_active ? null : (
        <Notice kind="warn" title={words.notServedTitle} announce="none">
          {words.notServedBody}
        </Notice>
      )}
      <form action={deleteAddress}>
        <input type="hidden" name="addressId" value={address.id} />
        <ShopSubmit kind="linkButton" pendingLabel={words.removing}>
          {words.removeAddress(address.label || address.recipient_name)}
        </ShopSubmit>
      </form>
    </li>
  );
}
