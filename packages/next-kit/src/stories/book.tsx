/**
 * The story page of the shared components (SISTEMA.md §20.3): every piece of
 * packages/ui and packages/next-kit an app can use, each in its states, with
 * invented data only. Each web app mounts it at `/sistema-interno`, which
 * answers 404 unless the server variable YUNTERA_STORIES is 1.
 *
 * The words come from @yuntera/i18n (passed in by the app's page). next-kit
 * has no package dependency on i18n yet, so its types are read by path,
 * as types only (nothing of it is bundled from here).
 *
 * No delivery code appears on any of the four pages: the shopper's code block
 * is drawn on the shop's page with dots in place of digits (§20.4).
 */

import { dark } from "@yuntera/brand";
import { formatDay, formatPrice, formatQuantity, formatTime } from "@yuntera/core";
import type { InvoiceDetail } from "@yuntera/db";
import {
  ArrivalDate,
  Breadcrumbs,
  CarretaButton,
  CarretaPrice,
  Check,
  Choice,
  CodeBlock,
  CountBadge,
  carretaButtonClass,
  cx,
  DangerZone,
  DeliveryStrip,
  DetailLayout,
  Disclosure,
  ErrorSummary,
  Facts,
  FieldInput,
  FieldSelect,
  Fieldset,
  FieldTextArea,
  FOCUS_RING,
  FOCUS_RING_INSET,
  HistoryList,
  ICON_NAMES,
  Icon,
  KeyValue,
  Lockup,
  Monogram,
  Notice,
  PageHead,
  Pager,
  Price,
  ProductCard,
  QuantityStepper,
  QueueItem,
  RefusedScan,
  RouteLine,
  Rows,
  ScanField,
  SellerBlock,
  ShopFace,
  Skeleton,
  SkipLink,
  StateBlock,
  StatusTag,
  TabsRow,
  Tag,
  TaskRow,
  TYPE,
  UploadSlot,
  VariantChoice,
  Wheel,
} from "@yuntera/ui";
import { Fragment, type ReactNode } from "react";
import type { Locale, SharedMessages, StoryMessages } from "../../../i18n/src/index";
import { BulkBar } from "../client/bulk-bar";
import { DistrictPicker } from "../client/district-picker";
import { DateField, FormResult, PasswordField } from "../client/fields";
import { SignInForm } from "../client/forms";
import { HumanCheckFrame } from "../client/human-check";
import { StickyBar } from "../client/measure";
import { type ConfirmAction, ConfirmDialog, Dialog, Drawer, Menu, Sheet } from "../client/overlays";
import { PinPicker } from "../client/pin-picker";
import { SideNav } from "../client/side-nav";
import { FiscalDocumentView } from "../fiscal-document";
import { AppBar, BAR_LINK, PageHeader, Stat } from "../heads";
import { ToolShell } from "../shell";
import { DataTable, type DataTableColumn } from "../table";

export type SystemStoriesProps = {
  /** Which web app the page is in: it decides which pieces are shown. */
  app: "web" | "seller" | "ops" | "field";
  locale: Locale;
  shared: SharedMessages;
  words: StoryMessages;
  /** The addresses of the page in each language (`?idioma=en`). */
  languageHref: Record<Locale, string>;
  /**
   * The page's one Server Action (`sistema-interno/actions.ts`), which only
   * refuses: the confirmation dialog and the sign-in form show its answer.
   */
  actions: { refuse: ConfirmAction };
};

// ── Invented data ───────────────────────────────────────────────────────────

/** A fixed «now» for every date on the page (dates never come from the clock here). */
const NOW = new Date("2026-11-27T15:00:00-06:00");

interface SampleOrder {
  number: string;
  name: string;
  district: string;
  status: "confirmed" | "processing" | "shipped" | "delivered";
  totalMinor: number;
  placed: string;
}

const ORDERS = (w: StoryMessages): SampleOrder[] => [
  {
    number: "YT-000001",
    name: w.people.ana,
    district: w.people.districtA,
    status: "confirmed",
    totalMinor: 1_950_000,
    placed: "2026-11-27T09:42:00-06:00",
  },
  {
    number: "YT-000002",
    name: w.people.luis,
    district: w.people.districtB,
    status: "shipped",
    totalMinor: 4_250_050,
    placed: "2026-11-26T18:33:00-06:00",
  },
  {
    number: "YT-000003",
    name: w.people.marta,
    district: w.people.districtA,
    status: "delivered",
    totalMinor: 875_000,
    placed: "2026-11-02T07:05:00-06:00",
  },
];

/** The Carreta dark values on a wrapper, so a story shows its dark form in any app (§2.1). */
function darkSheet(): string {
  const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const declarations = Object.entries(dark)
    .map(([key, value]) => `--yt-${kebab(key)}:${value};`)
    .join("");
  const body = `${declarations}--yt-ring:var(--yt-focus);color-scheme:dark;`;
  return `@media (prefers-color-scheme: dark){.yt-story{${body}}}.yt-story[data-tema="oscuro"]{${body}}`;
}

/** An invented electronic invoice (no real issuer, receiver, clave or number). */
const SAMPLE_INVOICE = (w: StoryMessages): InvoiceDetail => ({
  id: "00000000-0000-4000-8000-000000000001",
  kind: "delivery",
  document_type: "01",
  clave: "50627112600310100000000100001010000000001100000001",
  consecutivo: "00100001010000000001",
  issued_at: "2026-11-27T09:42:00-06:00",
  status: "accepted",
  hacienda_state: "aceptado",
  total_minor: 1_950_000,
  order_number: "YT-000001",
  receiver_name: w.fiscal.receiver,
  seller_name: w.fiscal.issuerTrade,
  references_clave: null,
  reference_code: null,
  replaces_id: null,
  replaced_by_id: null,
  has_xml: true,
  has_response: true,
  accepted_at: "2026-11-27T10:05:00-06:00",
  rejected_at: null,
  situation: "1",
  issuer: {
    name: w.fiscal.issuer,
    commercial_name: w.fiscal.issuerTrade,
    id_type: "02",
    id_number: "3101000000",
    activity_code: "000000",
    location: { province: 1, canton: 1, district: 1, other_signs: "" },
    emails: ["comprobantes@ejemplo.com"],
  },
  provider_id: "3101000000",
  receiver: {
    name: w.fiscal.receiver,
    id_type: "01",
    id_number: "100000000",
    email: "ana@ejemplo.com",
    activity_code: null,
  },
  sale_condition: "01",
  payments: [{ code: "06", other: null, amount: "19500.00000" }],
  lines: [
    {
      number: 1,
      cabys: "0000000000000",
      quantity: "1.000",
      unit: "Unid",
      description: w.fiscal.line,
      unit_price: "17256.63717",
      total: "17256.63717",
      subtotal: "17256.63717",
      base: "17256.63717",
      tax: { code: "01", tarifa_code: "08", rate: "13.00", amount: "2243.36283" },
      net_tax: "2243.36283",
      line_total: "19500.00000",
    },
  ],
  summary: {
    total_sale: "17256.63717",
    total_net: "17256.63717",
    total_tax: "2243.36283",
    total: "19500.00000",
    breakdown: [{ code: "01", tarifa_code: "08", amount: "2243.36283" }],
  },
  references: [],
  hacienda_message: null,
  rejection_source: null,
  submitted_at: "2026-11-27T09:43:00-06:00",
  made_available_at: "2026-11-27T09:42:30-06:00",
  replaces: null,
  replaced_by: null,
});

// ── Layout of the page ──────────────────────────────────────────────────────

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 border-t-2 border-(--yt-ink) pt-4">
      <h2 id={id} className={cx(TYPE.section, "text-(--yt-ink) [overflow-wrap:break-word]")}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{label}</p>
      <div className="flex min-w-0 flex-wrap items-start gap-3">{children}</div>
    </div>
  );
}

// ── The page ────────────────────────────────────────────────────────────────

export function SystemStories({
  app,
  locale,
  shared,
  words: w,
  languageHref,
  actions,
}: SystemStoriesProps) {
  const tools = app === "seller" || app === "ops";
  const orders = ORDERS(w);
  const id = (name: string) => `historia-${name}`;
  return (
    <div className="yt-story flex flex-col gap-8 bg-(--yt-page) px-4 py-6 text-(--yt-ink) min-[900px]:px-8">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated from the brand tokens, no input */}
      <style dangerouslySetInnerHTML={{ __html: darkSheet() }} />
      <div className="flex flex-col gap-2">
        <p className={cx(TYPE.display, "[overflow-wrap:anywhere]")}>{w.page.title}</p>
        <p className={cx(TYPE.body, "max-w-prose")}>{w.page.lead}</p>
        <nav aria-label={w.page.language} className="flex flex-wrap gap-2">
          <a
            href={languageHref.es}
            lang="es"
            aria-current={locale === "es" ? "page" : undefined}
            className={carretaButtonClass({
              kind: locale === "es" ? "primary" : "outline",
              size: "sm",
            })}
          >
            {w.page.spanish}
          </a>
          <a
            href={languageHref.en}
            lang="en"
            aria-current={locale === "en" ? "page" : undefined}
            className={carretaButtonClass({
              kind: locale === "en" ? "primary" : "outline",
              size: "sm",
            })}
          >
            {w.page.english}
          </a>
        </nav>
      </div>

      <Buttons w={w} app={app} />
      <LongWords w={w} locale={locale} />
      <Fields w={w} shared={shared} app={app} />
      <Stamps w={w} locale={locale} />
      <Notices w={w} shared={shared} />
      <Section id={id("encabezados")} title={w.sections.heads}>
        <Specimen label={tools || app === "field" ? "PageHead · tool" : "PageHead · shop"}>
          <PageHead
            level={app === "web" ? "shop" : "tool"}
            title={app === "web" ? w.heads.shopTitle : w.heads.toolTitle}
            back={
              <a
                href="#historia-encabezados"
                className={cx(
                  "inline-flex min-h-11 items-center text-(--yt-link) underline",
                  FOCUS_RING,
                )}
              >
                {w.heads.back}
              </a>
            }
            status={<Tag tone="warn">{w.stamps.warn}</Tag>}
            actions={<CarretaButton kind="primary">{w.heads.action}</CarretaButton>}
            className="w-full"
          >
            {app === "web" ? w.heads.shopLead : w.heads.toolLead}
          </PageHead>
        </Specimen>
        <Specimen label="PageHeader (adapter)">
          <div className="w-full">
            <PageHeader title={w.heads.toolTitle}>{w.heads.toolLead}</PageHeader>
          </div>
        </Specimen>
      </Section>
      <Figures w={w} locale={locale} />
      {tools ? <Tables w={w} shared={shared} locale={locale} orders={orders} /> : null}
      <Navigation w={w} shared={shared} />
      <Overlays w={w} shared={shared} locale={locale} app={app} refuse={actions.refuse} />
      <States w={w} />
      {tools ? <Detail w={w} shared={shared} locale={locale} /> : null}
      {tools ? <ShellParts w={w} shared={shared} app={app} /> : null}
      <Identity w={w} shared={shared} app={app} />
      <Sticky w={w} />
      <SignIn w={w} returnTo={languageHref[locale]} refuse={actions.refuse} />
      {app !== "field" ? <Fiscal w={w} /> : null}
      {app === "web" ? <ShopPieces w={w} shared={shared} locale={locale} /> : null}
      {app === "field" ? <FieldPieces w={w} shared={shared} /> : null}
    </div>
  );
}

// ── Sections ────────────────────────────────────────────────────────────────

function Buttons({ w, app }: { w: StoryMessages; app: SystemStoriesProps["app"] }) {
  const kinds = [
    ["primary", w.button.save],
    ["outline", w.button.outline],
    ["linkButton", w.button.link],
  ] as const;
  return (
    <Section id="historia-botones" title={w.sections.buttons}>
      {kinds.map(([kind, label]) => (
        <Specimen key={kind} label={kind}>
          <CarretaButton kind={kind}>{label}</CarretaButton>
          <CarretaButton kind={kind} disabled>
            {label}
          </CarretaButton>
          <CarretaButton kind={kind} aria-disabled="true">
            {label}
          </CarretaButton>
          <CarretaButton kind={kind} loading={w.button.saving}>
            {label}
          </CarretaButton>
          <CarretaButton kind={kind} size="sm">
            {w.button.small}
          </CarretaButton>
        </Specimen>
      ))}
      {app !== "web" ? (
        <Specimen label="danger">
          <CarretaButton kind="danger">{w.button.danger}</CarretaButton>
          <CarretaButton kind="danger" disabled>
            {w.button.danger}
          </CarretaButton>
        </Specimen>
      ) : null}
      <Specimen label="onBand · ghostBand">
        <div className="flex flex-wrap gap-2 rounded-(--yt-radius-control) bg-(--yt-app-ops) p-3 text-(--yt-on-app) [--yt-ring:var(--yt-on-app)]">
          <CarretaButton kind="onBand">{w.button.onBand}</CarretaButton>
          <CarretaButton kind="ghostBand">{w.button.ghostBand}</CarretaButton>
        </div>
      </Specimen>
      {app === "field" ? (
        <Specimen label="lg · xl">
          <CarretaButton kind="primary" size="lg">
            {w.button.large}
          </CarretaButton>
          <CarretaButton kind="primary" size="xl">
            {w.button.extra}
          </CarretaButton>
        </Specimen>
      ) : null}
    </Section>
  );
}

/** Invented places for the pickers: one province, one canton, two districts. */
function storyDistricts(f: StoryMessages["field"]) {
  const base = {
    canton_code: "001",
    canton: f.cantonA,
    province_code: 1,
    province: f.provinceA,
    zone_id: "muestra",
  };
  return [
    { ...base, postal_code: "00001", district: f.districtA, zone_active: true },
    { ...base, postal_code: "00002", district: f.districtB, zone_active: false },
  ];
}

function Fields({
  w,
  shared,
  app,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  app: SystemStoriesProps["app"];
}) {
  const f = w.field;
  return (
    <Section id="historia-campos" title={w.sections.fields}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 min-[900px]:grid-cols-2">
        <FieldInput
          id="h-nombre"
          name="nombre"
          label={f.name}
          hint={f.nameHint}
          autoComplete="off"
        />
        <FieldInput
          id="h-correo"
          name="correo"
          type="email"
          label={f.email}
          error={f.emailError}
          defaultValue="ana@ejemplo"
          autoComplete="off"
        />
        <FieldInput id="h-nota" name="nota" label={f.note} optionalMark={shared.form.optional} />
        <FieldInput
          id="h-desactivado"
          name="desactivado"
          label={f.note}
          disabled
          defaultValue={f.readOnlyValue}
        />
        <FieldInput
          id="h-lectura"
          name="lectura"
          label={f.readOnly}
          readOnly
          defaultValue={f.readOnlyValue}
        />
        <FieldSelect id="h-distrito" name="distrito" label={f.district} defaultValue="">
          <option value="" disabled>
            {f.districtChoose}
          </option>
          <option value="a">{f.districtA}</option>
          <option value="b">{f.districtB}</option>
        </FieldSelect>
        <FieldTextArea
          id="h-texto"
          name="texto"
          label={f.note}
          optionalMark={shared.form.optional}
        />
        <PasswordField
          id="h-clave"
          name="clave-muestra"
          label={shared.password.label}
          showLabel={shared.password.show}
          hideLabel={shared.password.hide}
          autoComplete="off"
          optionalMark={shared.form.optional}
        />
        <DateField
          id="h-desde"
          name="desde"
          label={shared.date.label(f.from)}
          calendarLabel={shared.date.calendar}
          optionalMark={shared.form.optional}
        />
        <DateField
          id="h-desde-error"
          name="desde-error"
          label={shared.date.label(f.from)}
          calendarLabel={shared.date.calendar}
          error={shared.date.formatError(f.dateError)}
          defaultValue="31/02/2026"
        />
      </div>
      <Specimen label="Check">
        <div className="flex flex-col">
          <Check id="h-ofertas" name="ofertas" label={f.consent} description={f.consentSentence} />
          <Check id="h-aviso" name="aviso" label={f.ticked} defaultChecked />
          <Check id="h-aviso-off" name="aviso-off" label={f.ticked} disabled />
        </div>
      </Specimen>
      <Fieldset legend={f.radioLegend}>
        <Choice
          id="h-efectivo"
          name="pago"
          value="efectivo"
          title={f.cash}
          sentence={f.cashSentence}
        />
        <Choice
          id="h-transferencia"
          name="pago"
          value="transferencia"
          title={f.transfer}
          sentence={f.transferSentence}
        />
      </Fieldset>
      {app === "field" ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 min-[900px]:grid-cols-2">
          <ScanField
            inputId="h-codigo"
            name="codigo"
            label={f.scan}
            hint={f.scanHint}
            buttonLabel={shared.scan.search}
          />
          <ScanField
            inputId="h-codigo-error"
            name="codigo-error"
            label={f.scan}
            error={f.scanError}
            buttonLabel={shared.scan.search}
            defaultValue="PQ-0000"
          />
        </div>
      ) : null}
      {app === "web" ? (
        <>
          {/* §5.2: today's shared pickers (their words are still their own). */}
          <Specimen label="DistrictPicker">
            <div className="w-full">
              <DistrictPicker districts={storyDistricts(f)} defaultPostalCode="00001" />
            </div>
          </Specimen>
          <Specimen label="PinPicker">
            <div className="w-full">
              <PinPicker explanation={f.pinExplanation} emptyHint={f.pinEmpty} />
            </div>
          </Specimen>
          {/* §5.32: its own labelled block, above the form's final button. */}
          <Specimen label="HumanCheckFrame">
            <div className="flex w-full flex-col gap-4">
              <HumanCheckFrame id="h-persona" legend={shared.humanCheck.legend}>
                <div
                  className={cx(TYPE.small, "min-h-16 bg-(--yt-band) p-3 text-(--yt-ink-muted)")}
                >
                  {f.humanStandIn}
                </div>
              </HumanCheckFrame>
              <HumanCheckFrame
                id="h-persona-error"
                legend={shared.humanCheck.legend}
                error={f.humanError}
              >
                <div
                  className={cx(TYPE.small, "min-h-16 bg-(--yt-band) p-3 text-(--yt-ink-muted)")}
                >
                  {f.humanStandIn}
                </div>
              </HumanCheckFrame>
            </div>
          </Specimen>
        </>
      ) : null}
    </Section>
  );
}

function Stamps({ w, locale }: { w: StoryMessages; locale: Locale }) {
  const s = w.stamps;
  const tones = [
    ["notYet", s.notYet],
    ["half", s.half],
    ["done", s.done],
    ["ok", s.ok],
    ["warn", s.warn],
    ["err", s.err],
    ["ended", s.ended],
    ["plain", s.plain],
    ["brand", s.brand],
    ["discount", s.discount],
  ] as const;
  return (
    <Section id="historia-sellos" title={w.sections.stamps}>
      <Specimen label="Tag">
        {tones.map(([tone, label]) => (
          <Tag key={tone} tone={tone}>
            {label}
          </Tag>
        ))}
      </Specimen>
      <Specimen label="Tag · solid">
        <Tag tone="ok" solid>
          {s.ok}
        </Tag>
        <Tag tone="err" solid>
          {s.err}
        </Tag>
        {/* §4.3 `.half.solid`: the headline state of a page, on primary. */}
        <Tag tone="half" solid>
          {s.half}
        </Tag>
      </Specimen>
      <Specimen label="StatusTag">
        <StatusTag kind="order_status" value="confirmed" viewer="shopper" locale={locale} />
        <StatusTag kind="order_status" value="delivered" viewer="shopper" locale={locale} />
        <StatusTag kind="shipment_status" value="returning" viewer="staff" locale={locale} />
        <StatusTag kind="order_status" value="cancelled" viewer="staff" locale={locale} />
      </Specimen>
      <Specimen label="CountBadge">
        <CountBadge count={3} label={s.countLabel} />
      </Specimen>
    </Section>
  );
}

function Notices({ w, shared }: { w: StoryMessages; shared: SharedMessages }) {
  const n = w.notices;
  return (
    <Section id="historia-avisos" title={w.sections.notices}>
      <Notice kind="ok" title={n.okTitle} announce="none">
        {n.okBody}
      </Notice>
      <Notice kind="info" title={n.infoTitle} announce="none">
        {n.infoBody}
      </Notice>
      <Notice kind="warn" title={n.warnTitle} announce="none">
        {n.warnBody}
      </Notice>
      <Notice kind="err" title={n.errTitle} announce="none">
        {n.errBody}
      </Notice>
      <Notice kind="offline" title={n.offlineTitle} announce="none">
        {n.offlineBody}
      </Notice>
      <Notice
        kind="ok"
        announce="none"
        action={
          <CarretaButton kind="linkButton" size="sm">
            {shared.undo}
          </CarretaButton>
        }
      >
        {n.undoBody}
      </Notice>
      <ErrorSummary
        title={shared.form.errorSummary(2)}
        errors={[
          { fieldId: "h-correo", message: w.field.emailError },
          { fieldId: "h-desde-error", message: shared.date.formatError(w.field.dateError) },
        ]}
      />
      <Specimen label="FormResult">
        {/* §5.26: the notices stay until a field of their form changes. */}
        <form
          aria-label={n.sendForm}
          className="flex w-full flex-col gap-3"
          data-testid="historia-resultado"
        >
          <FormResult state={{ ok: n.formOk }} />
          <FormResult state={{ error: n.formErr }} />
          <FieldInput
            id="h-resultado"
            name="resultado"
            label={w.field.name}
            optionalMark={shared.form.optional}
            autoComplete="off"
          />
        </form>
      </Specimen>
    </Section>
  );
}

function Figures({ w, locale }: { w: StoryMessages; locale: Locale }) {
  const f = w.figures;
  return (
    <Section id="historia-cifras" title={w.sections.figures}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 min-[900px]:grid-cols-2">
        <KeyValue
          term={f.sales}
          value={<CarretaPrice amountMinor={124_050_000} locale={locale} />}
          hint={f.salesHint}
        />
        <Stat label={f.late} value={2} tone="danger" hint={f.lateHint} />
        <Stat label={f.returns} value={1} tone="warning" />
        <Stat label={f.pack} value={14} />
      </div>
      <div className="flex flex-col border-t-2 border-(--yt-ink)">
        <TaskRow
          name={f.pack}
          count={14}
          deadline={f.packDeadline}
          urgent={f.urgent}
          link={{ href: "#historia-cifras", label: f.packLink }}
          zeroText={f.returnsZero}
        />
        <TaskRow
          name={f.returns}
          count={0}
          link={{ href: "#historia-cifras", label: f.returnsLink }}
          zeroText={f.returnsZero}
        />
      </div>
    </Section>
  );
}

function Tables({
  w,
  shared,
  locale,
  orders,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  locale: Locale;
  orders: SampleOrder[];
}) {
  const t = w.table;
  const day = (value: string) => formatDay(value, { now: NOW, time: true, locale });
  const columns: DataTableColumn<SampleOrder>[] = [
    {
      key: "pedido",
      label: t.order,
      frozen: true,
      sort: true,
      render: (o) => (
        <a
          href={`#${o.number}`}
          className={cx("flex min-h-11 flex-col justify-center text-(--yt-ink)", FOCUS_RING_INSET)}
        >
          <span className="font-semibold underline underline-offset-3">{o.name}</span>
          <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
            {o.number} · {o.district}
          </span>
        </a>
      ),
    },
    {
      key: "estado",
      label: t.status,
      status: true,
      under: "pedido",
      render: (o) => (
        <StatusTag kind="order_status" value={o.status} viewer="staff" locale={locale} />
      ),
    },
    { key: "recibido", label: t.placed, sort: true, render: (o) => day(o.placed) },
    {
      key: "total",
      label: t.total,
      align: "end",
      sort: true,
      under: "pedido",
      render: (o) => formatPrice(o.totalMinor),
    },
    {
      key: "acciones",
      label: t.actions,
      actions: true,
      render: (o) => (
        <a href={`#${o.number}`} className={carretaButtonClass({ kind: "outline", size: "sm" })}>
          {t.open}
          <span className="sr-only"> {o.number}</span>
        </a>
      ),
    },
  ];
  const sort = {
    key: "recibido",
    dir: "desc" as const,
    href: (key: string) => `?orden=${key}`,
    words: {
      ascending: shared.table.sortedAscending,
      descending: shared.table.sortedDescending,
      sortBy: shared.table.sortBy,
      apply: shared.table.sortApply,
    },
  };
  return (
    <Section id="historia-tablas" title={w.sections.table}>
      <Specimen label="DataTable · cards (T7a)">
        <form id="h-lote" className="flex w-full flex-col gap-2">
          <DataTable
            caption={t.caption}
            captionVisible
            columns={columns}
            rows={orders}
            rowKey={(o) => o.number}
            sort={sort}
            selectable={{
              name: "pedidos",
              value: (o) => o.number,
              label: (o) => shared.table.chooseRow(o.number),
              checked: [orders[0]?.number ?? ""],
              allLabel: shared.table.chooseAll,
            }}
            bulk={
              <BulkBar
                name="pedidos"
                chosen={{
                  one: shared.bulk.chosenOne(t.rowNoun),
                  many: shared.bulk.chosenMany(t.rowNouns),
                }}
                clearLabel={shared.bulk.clear}
              >
                <CarretaButton kind="onBand" size="sm">
                  {t.bulkAction}
                </CarretaButton>
                <CarretaButton kind="ghostBand" size="sm">
                  {t.bulkSecond}
                </CarretaButton>
              </BulkBar>
            }
            empty={<p>{t.empty}</p>}
            className="w-full"
          />
        </form>
      </Specimen>
      <Specimen label="DataTable · compare (T7b)">
        <DataTable
          caption={t.compareCaption}
          captionVisible
          layout="compare"
          columns={columns}
          rows={orders}
          rowKey={(o) => o.number}
          sort={sort}
          slideHint={shared.table.slideHint}
          empty={<p>{t.empty}</p>}
          className="w-full"
        />
      </Specimen>
      <Specimen label="DataTable · empty">
        <DataTable
          caption={t.caption}
          columns={columns}
          rows={[]}
          rowKey={(o) => o.number}
          empty={<StateBlock picture="empty" title={t.empty} />}
        />
      </Specimen>
      <Specimen label="DataTable({caption, head, children}) (adapter)">
        <div className="w-full">
          <DataTable caption={t.legacyCaption} head={[t.order, t.customer, t.total, t.status]}>
            {/* One row arrives inside a fragment, as a caller may write it. */}
            {orders.map((o, i) => (
              <Fragment key={o.number}>
                {i === 1 ? (
                  <Fragment key="inner">{legacyRow(o, locale)}</Fragment>
                ) : (
                  legacyRow(o, locale)
                )}
              </Fragment>
            ))}
          </DataTable>
        </div>
      </Specimen>
    </Section>
  );
}

/** A row as today's callers of the old DataTable write it. */
const legacyRow = (o: SampleOrder, locale: Locale) => (
  <tr key={o.number}>
    <td>
      <a
        href={`#${o.number}`}
        className={cx(
          "inline-flex min-h-11 items-center font-semibold text-(--yt-link) underline",
          FOCUS_RING_INSET,
        )}
      >
        {o.number}
      </a>
    </td>
    <td>{o.name}</td>
    <td className="tabular-nums">{formatPrice(o.totalMinor)}</td>
    <td>
      <StatusTag kind="order_status" value={o.status} viewer="staff" locale={locale} />
    </td>
  </tr>
);

function Navigation({ w, shared }: { w: StoryMessages; shared: SharedMessages }) {
  const n = w.navigation;
  return (
    <Section id="historia-navegacion" title={w.sections.navigation}>
      <TabsRow
        label={shared.navigation.views}
        items={[
          {
            key: "todos",
            href: "#historia-navegacion",
            label: n.tabAll,
            count: "(214)",
            current: true,
          },
          {
            key: "abiertos",
            href: "#historia-navegacion",
            label: n.tabOpen,
            count: "(12)",
            current: false,
          },
          { key: "listos", href: "#historia-navegacion", label: n.tabDone, current: false },
        ]}
      />
      <Breadcrumbs
        label={shared.navigation.breadcrumbs}
        items={[
          { key: "inicio", label: n.crumbHome, href: "#historia-navegacion" },
          { key: "audio", label: n.crumbSection, href: "#historia-navegacion" },
          { key: "aqui", label: n.crumbHere },
        ]}
      />
      <Disclosure summary={n.disclosure}>
        <p className={TYPE.body}>{n.disclosureBody}</p>
      </Disclosure>
      <Pager
        label={shared.pager.label}
        summary={shared.pager.summary(1, 7, 214, n.pagerNoun, 1, 31)}
        previous={{ href: null, label: shared.pager.previous }}
        next={{ href: "?pagina=2", label: shared.pager.next }}
        jump={{
          label: shared.pager.jump,
          buttonLabel: shared.pager.go,
          name: "pagina",
          max: 31,
          action: "",
        }}
      />
      <Pager label={n.pagerSingle} summary={shared.pager.single(4, n.pagerNoun)} />
    </Section>
  );
}

function Overlays({
  w,
  shared,
  locale,
  app,
  refuse,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  locale: Locale;
  app: SystemStoriesProps["app"];
  refuse: ConfirmAction;
}) {
  const o = w.overlays;
  return (
    <Section id="historia-ventanas" title={w.sections.overlays}>
      <Specimen label="Dialog · Sheet · Drawer · Menu · ConfirmDialog">
        <Dialog
          trigger={{ label: o.openDialog }}
          title={o.dialogTitle}
          closeLabel={shared.overlay.close}
        >
          <p>{o.dialogBody}</p>
        </Dialog>
        <Sheet
          trigger={{ label: o.openSheet }}
          title={o.sheetTitle}
          closeLabel={shared.overlay.close}
        >
          <p>{o.sheetBody}</p>
        </Sheet>
        <Drawer
          trigger={{ label: o.openDrawer }}
          title={o.drawerTitle}
          closeLabel={shared.overlay.close}
        >
          <p>{o.drawerBody}</p>
        </Drawer>
        <Menu
          label={o.openMenu}
          closeLabel={shared.overlay.close}
          items={[
            { key: "editar", label: o.menuEdit, href: "#historia-ventanas" },
            { key: "copiar", label: o.menuCopy, href: "#historia-ventanas" },
          ]}
        />
        {/* The shopper's form: primary, the reason optional. The action only refuses. */}
        <ConfirmDialog
          trigger={{ label: o.openConfirm, kind: "outline", "data-testid": "historia-confirmar" }}
          title={o.confirmTitle}
          sentence={o.confirmBody(formatPrice(1_950_000))}
          reason={{
            name: "motivo",
            label: o.reason,
            required: false,
            optionalMark: shared.form.optional,
          }}
          keepLabel={shared.confirm.keepOrder}
          confirmLabel={o.confirmAction}
          confirmKind="primary"
          pendingLabel={o.confirmPending}
          action={refuse}
          closeLabel={shared.overlay.close}
        >
          <input type="hidden" name="idioma" value={locale} />
        </ConfirmDialog>
        {app !== "web" ? (
          // Staff: danger, and the reason is required (it is sent to the shopper).
          <ConfirmDialog
            trigger={{
              label: o.openStaffConfirm,
              kind: "danger",
              "data-testid": "historia-confirmar-personal",
            }}
            title={o.staffConfirmTitle}
            sentence={o.staffConfirmBody}
            reason={{ name: "motivo", label: o.reason, hint: o.reasonHint, required: true }}
            keepLabel={o.staffKeep}
            confirmLabel={o.staffConfirmAction}
            confirmKind="danger"
            pendingLabel={o.confirmPending}
            action={refuse}
            closeLabel={shared.overlay.close}
          >
            <input type="hidden" name="idioma" value={locale} />
          </ConfirmDialog>
        ) : null}
      </Specimen>
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")} lang={locale}>
        {formatDay(NOW, { form: "long", time: true, locale })}
      </p>
    </Section>
  );
}

function States({ w }: { w: StoryMessages }) {
  const s = w.blocks;
  return (
    <Section id="historia-estados" title={w.sections.states}>
      <StateBlock
        picture="delivery"
        title={s.deliveryTitle}
        actions={
          <a href="#historia-estados" className={carretaButtonClass({ kind: "outline" })}>
            {s.goHome}
          </a>
        }
      >
        {s.deliveryBody}
      </StateBlock>
      <StateBlock picture="empty" title={s.emptyTitle}>
        {s.emptyBody}
      </StateBlock>
      <StateBlock picture="error" title={s.errorTitle}>
        {s.errorBody}
      </StateBlock>
      <StateBlock picture="offline" title={s.offlineTitle}>
        {s.offlineBody}
      </StateBlock>
      <div aria-hidden="true" className="flex flex-col gap-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
    </Section>
  );
}

function Detail({
  w,
  shared,
  locale,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  locale: Locale;
}) {
  const d = w.detail;
  return (
    <Section id="historia-detalle" title={w.sections.detail}>
      <DetailLayout
        main={
          <>
            <Facts
              items={[
                { key: "pedido", term: d.factOrder, value: "YT-000001" },
                {
                  key: "recibido",
                  term: d.factPlaced,
                  value: formatDay("2026-11-27T09:42:00-06:00", { now: NOW, time: true, locale }),
                },
                { key: "pago", term: d.factPay, value: d.payWord },
              ]}
            />
            <Rows
              items={[
                {
                  key: "total",
                  term: w.table.total,
                  value: <CarretaPrice amountMinor={1_950_000} locale={locale} />,
                },
                {
                  key: "hora",
                  term: d.factPlaced,
                  value: formatTime("2026-11-27T09:42:00-06:00", { locale }),
                },
              ]}
            />
            <HistoryList
              title={d.historyTitle}
              items={[
                {
                  key: "1",
                  sentence: d.historyOne,
                  when: formatDay("2026-11-27T10:05:00-06:00", { now: NOW, time: true, locale }),
                },
                {
                  key: "2",
                  sentence: d.historyTwo,
                  when: formatDay("2026-11-26T18:33:00-06:00", { now: NOW, time: true, locale }),
                },
              ]}
            />
            <QueueItem
              thumbnail={<div className="size-24 bg-(--yt-photo)" />}
              kind={d.queueKind}
              reason={d.queueReason}
              context={d.queueContext}
              actions={
                <>
                  <CarretaButton kind="primary">
                    {w.long.approveReturn(formatPrice(2_650_000))}
                  </CarretaButton>
                  <CarretaButton kind="outline">{d.refuse}</CarretaButton>
                </>
              }
            />
          </>
        }
        side={
          <DangerZone title={d.dangerTitle} sentence={d.dangerSentence}>
            <CarretaButton kind="danger">{w.button.danger}</CarretaButton>
          </DangerZone>
        }
      />
      {/* §5.31: each slot says its state in words. */}
      <UploadSlot
        state="uploading"
        title={shared.upload.uploading(2)}
        percent={40}
        percentText={formatQuantity(40, "%", { locale })}
      />
      <UploadSlot
        state="failed"
        title={shared.upload.failed(3)}
        retry={
          <CarretaButton kind="linkButton" size="sm">
            {shared.upload.retry}
          </CarretaButton>
        }
      />
    </Section>
  );
}

function ShellParts({
  w,
  shared,
  app,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  app: "web" | "seller" | "ops" | "field";
}) {
  const n = w.navigation;
  const tool = app === "seller" ? "seller" : "ops";
  const descriptor = tool === "seller" ? shared.lockup.seller : shared.lockup.ops;
  return (
    <Section id="historia-marco" title={w.sections.shell}>
      <Specimen label="ToolShell · SideNav">
        {/* The frame itself: a column from 900 px, a bar and a drawer under it. */}
        <div className="w-full border-[1.5px] border-(--yt-edge)" data-testid="historia-marco">
          <ToolShell
            specimen
            headerId="historia-marco-barra"
            app={tool}
            skipLabel={shared.shell.skipToContent}
            lockup={{
              wordmark: shared.lockup.wordmark,
              descriptor,
              href: "#historia-marco",
              label: shared.shell.homeLink(`${shared.lockup.wordmark} ${descriptor}`),
            }}
            who={<p>{w.frame.who}</p>}
            openLabel={shared.shell.openSections}
            closeLabel={shared.shell.closeSections}
            foot={
              <>
                <a href="#historia-marco" className={BAR_LINK}>
                  {shared.shell.yourAccount}
                </a>
                <a href="#historia-marco" className={BAR_LINK}>
                  {shared.shell.signOut}
                </a>
              </>
            }
            nav={
              <SideNav
                label={shared.shell.sections}
                groups={[
                  {
                    key: "hoy",
                    title: app === "ops" ? n.sideGroupToday : null,
                    items: [
                      { href: "/sistema-interno", label: n.sideHome },
                      {
                        href: "/pedidos",
                        label: n.sideOrders,
                        count: 3,
                        countLabel: n.sideCountLabel,
                      },
                      { href: "/productos", label: n.sideProducts },
                    ],
                  },
                  {
                    key: "dinero",
                    title: app === "ops" ? n.sideGroupMoney : null,
                    items: [
                      {
                        href: "/pagos",
                        label: n.sideMoney,
                        children: [{ href: "/pagos/reembolsos", label: n.sideSub }],
                      },
                    ],
                  },
                ]}
              />
            }
          >
            <p className={TYPE.body}>{w.frame.body}</p>
          </ToolShell>
        </div>
      </Specimen>
    </Section>
  );
}

function LongWords({ w, locale }: { w: StoryMessages; locale: Locale }) {
  const l = w.long;
  return (
    <Section id="historia-largas" title={w.sections.long}>
      <div className="flex flex-wrap items-start gap-3" lang={locale}>
        <CarretaButton kind="outline">{l.cancelOrder}</CarretaButton>
        <CarretaButton kind="primary">{l.approveReturn(formatPrice(2_650_000))}</CarretaButton>
        <CarretaButton kind="primary">{l.addOffer}</CarretaButton>
        <CarretaButton kind="outline">{l.openStop}</CarretaButton>
        <CarretaButton kind="outline">{l.understood}</CarretaButton>
        <CarretaButton kind="primary">{l.nextStep}</CarretaButton>
        <CarretaButton kind="primary">{l.saveAddress}</CarretaButton>
        <CarretaButton kind="outline">{l.deleteAccount}</CarretaButton>
        <Tag tone="warn">{l.waitingPayment}</Tag>
        <a href="#historia-largas" className={carretaButtonClass({ kind: "linkButton" })}>
          {l.allCategories}
        </a>
      </div>
    </Section>
  );
}

function Identity({
  w,
  shared,
  app,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  app: SystemStoriesProps["app"];
}) {
  const i = w.identity;
  const descriptors: (string | null)[] =
    app === "web"
      ? [null]
      : app === "seller"
        ? [shared.lockup.seller]
        : app === "ops"
          ? [shared.lockup.ops]
          : [shared.lockup.driver, shared.lockup.warehouse];
  return (
    <Section id="historia-identidad" title={w.sections.identity}>
      <Specimen label={i.wheelPainted}>
        {([24, 28, 32] as const).map((size) => (
          <Wheel key={size} size={size} painted label={shared.wheel.delivered} />
        ))}
      </Specimen>
      <Specimen label={i.wheelPlain}>
        <Wheel size={48} painted={false} label={shared.wheel.here} />
        <Wheel size={32} painted={false} label={null} />
      </Specimen>
      <Specimen label={i.lockup}>
        {descriptors.map((descriptor) => {
          const name = descriptor
            ? `${shared.lockup.wordmark} ${descriptor}`
            : shared.lockup.wordmark;
          return (
            <Fragment key={descriptor ?? "tienda"}>
              <Lockup
                wordmark={shared.lockup.wordmark}
                descriptor={descriptor}
                href="#historia-identidad"
                label={shared.shell.homeLink(name)}
              />
              {/* bodega's bar is cal (§2.1 --yt-app-warehouse): its lockup is the plain one. */}
              {descriptor && descriptor !== shared.lockup.warehouse ? (
                <div
                  className={cx(
                    "px-2 text-(--yt-on-app) [--yt-ring:var(--yt-on-app)]",
                    app === "seller"
                      ? "bg-(--yt-app-seller)"
                      : app === "ops"
                        ? "bg-(--yt-app-ops)"
                        : "bg-(--yt-app-driver)",
                  )}
                >
                  <Lockup
                    onBand
                    wordmark={shared.lockup.wordmark}
                    descriptor={descriptor}
                    href="#historia-identidad"
                    label={shared.shell.homeLink(name)}
                  />
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </Specimen>
      {app === "web" || app === "seller" ? (
        <Specimen label="ShopFace · Monogram">
          <div className="flex w-full flex-col gap-4">
            <ShopFace
              name={w.people.shop}
              trade={w.people.trade}
              place={w.people.place}
              attendedBy={i.shopAttended}
            />
            <div className="flex gap-3">
              <Monogram name={w.people.shop} />
              <Monogram name={w.people.shop} size={96} />
            </div>
          </div>
        </Specimen>
      ) : null}
      <Specimen label={i.icons}>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {ICON_NAMES.map((name) => (
            <li key={name} className={cx(TYPE.small, "inline-flex items-center gap-2")}>
              <Icon name={name} size={24} />
              <span lang="en">{name}</span>
            </li>
          ))}
        </ul>
      </Specimen>
      <Specimen label={i.skip}>
        <SkipLink href="#historia-identidad" label={shared.shell.skipToContent} />
      </Specimen>
    </Section>
  );
}

function Sticky({ w }: { w: StoryMessages }) {
  const s = w.sticky;
  return (
    <Section id="historia-barra" title={w.sections.sticky}>
      <p className={cx(TYPE.body, "max-w-prose")}>{s.lead}</p>
      <form className="flex flex-col gap-4" aria-label={w.sections.sticky}>
        <FieldInput id="h-tienda" name="tienda" label={s.first} autoComplete="off" />
        <FieldInput
          id="h-telefono-tienda"
          name="telefono-tienda"
          type="tel"
          label={s.second}
          autoComplete="off"
        />
        <StickyBar data-testid="historia-barra-fija">
          <CarretaButton kind="primary" type="button">
            {s.save}
          </CarretaButton>
        </StickyBar>
      </form>
    </Section>
  );
}

function SignIn({
  w,
  returnTo,
  refuse,
}: {
  w: StoryMessages;
  returnTo: string;
  refuse: ConfirmAction;
}) {
  return (
    <Section id="historia-ingresar" title={w.sections.signIn}>
      {/* Today's sign-in form, with its own Spanish words until each app passes them (step 3). */}
      <div className="w-full max-w-[420px]" data-testid="historia-ingresar">
        <SignInForm action={refuse} returnTo={returnTo} />
      </div>
    </Section>
  );
}

function Fiscal({ w }: { w: StoryMessages }) {
  return (
    <Section id="historia-comprobante" title={w.sections.fiscal}>
      {/* Today's document view in the Carreta look; its words are Spanish until step 3. */}
      <FiscalDocumentView doc={SAMPLE_INVOICE(w)} filesBase="#historia-comprobante" />
    </Section>
  );
}

function ShopPieces({
  w,
  shared,
  locale,
}: {
  w: StoryMessages;
  shared: SharedMessages;
  locale: Locale;
}) {
  const s = w.shop;
  return (
    <Section id="historia-tienda" title={w.sections.shop}>
      <DeliveryStrip
        order={s.stripOrder}
        arrival={s.stripArrival}
        ownDrivers={s.stripOwn}
        zoneLink={{ href: "#historia-tienda", label: s.zone }}
        wheelLabel={null}
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 min-[900px]:grid-cols-4">
        <ProductCard
          href="#historia-tienda"
          name={s.product}
          brand={s.brand}
          image={<div className="aspect-square w-full bg-(--yt-photo)" />}
          amountMinor={1_950_000}
          locale={locale}
          regular={{ amountMinor: 2_450_000, label: s.regular }}
          discount={w.stamps.discount}
          unitPrice={s.unit(formatPrice(1_950_000))}
          madeHere={s.madeHere}
          rating={{ score: 4.5, value: s.rating, count: s.ratingCount }}
          soldBy={s.soldBy}
          delivery={{ form: "delivered", text: s.delivered }}
        />
        <ProductCard
          href="#historia-tienda"
          name={s.product}
          image={<div className="aspect-square w-full bg-(--yt-photo)" />}
          amountMinor={875_000}
          locale={locale}
          delivery={{ form: "date", text: s.arrival }}
        />
      </div>
      <Specimen label="CarretaPrice · Price (adapter)">
        <CarretaPrice amountMinor={1_725_664} locale={locale} size="xl" />
        <CarretaPrice
          amountMinor={1_950_000}
          locale={locale}
          regular={{ amountMinor: 2_450_000, label: s.regular }}
        />
        <Price amountMinor={1_950_000} listAmountMinor={2_450_000} />
      </Specimen>
      <Specimen label="ArrivalDate">
        <ArrivalDate form="line">{s.arrival}</ArrivalDate>
        <ArrivalDate form="stamp">{s.arrival}</ArrivalDate>
        <ArrivalDate form="delivered">{s.delivered}</ArrivalDate>
      </Specimen>
      <RouteLine
        form="track"
        label={s.routeLabel}
        wheelLabel={shared.wheel.here}
        stations={[
          {
            key: "1",
            label: s.routePaid,
            position: "done",
            positionWord: shared.route.done,
            stepLabel: shared.route.step(1, 4),
          },
          {
            key: "2",
            label: s.routePacked,
            position: "done",
            positionWord: shared.route.done,
            stepLabel: shared.route.step(2, 4),
          },
          {
            key: "3",
            label: s.routeOnTheWay,
            position: "now",
            positionWord: shared.route.now,
            stepLabel: shared.route.step(3, 4),
          },
          {
            key: "4",
            label: s.routeHome,
            position: "todo",
            positionWord: shared.route.todo,
            stepLabel: shared.route.step(4, 4),
          },
        ]}
      />
      {/* §4.5 `steps`: the checkout's numbered steps; never a wheel. */}
      <RouteLine
        form="steps"
        label={s.stepsLabel}
        wheelLabel={null}
        stations={[
          {
            key: "1",
            label: s.stepAddress,
            position: "done",
            positionWord: shared.route.done,
            stepLabel: shared.route.step(1, 3),
          },
          {
            key: "2",
            label: s.stepPayment,
            position: "now",
            positionWord: shared.route.now,
            stepLabel: shared.route.step(2, 3),
          },
          {
            key: "3",
            label: s.stepReview,
            position: "todo",
            positionWord: shared.route.todo,
            stepLabel: shared.route.step(3, 3),
          },
        ]}
      />
      <SellerBlock
        name={w.people.shop}
        href="#historia-tienda"
        trade={w.people.trade}
        lead={w.people.lead}
        place={w.people.place}
      />
      <form className="flex flex-wrap items-end gap-6">
        <QuantityStepper
          name="cantidad"
          value={1}
          max={5}
          decreaseLabel={shared.quantity.decrease}
          increaseLabel={shared.quantity.increase}
          valueLabel={shared.quantity.label}
        />
        <QuantityStepper
          name="cantidad-linea"
          value={2}
          max={5}
          size="line"
          decreaseLabel={shared.quantity.decrease}
          increaseLabel={shared.quantity.increase}
          valueLabel={shared.quantity.label}
        />
      </form>
      <VariantChoice
        legend={s.variantLegend}
        options={[
          {
            key: "negro",
            href: "#historia-tienda",
            name: s.variantBlack,
            sentence: s.variantBlackSentence(formatPrice(1_950_000)),
            current: true,
          },
          {
            key: "blanco",
            href: "#historia-tienda",
            name: s.variantWhite,
            sentence: s.variantWhiteSentence,
            current: false,
            unavailable: true,
          },
        ]}
      />
      {/* The shopper's code block, with dots instead of digits: no code on any story page. */}
      <CodeBlock code="· · · ·" title={s.codeTitle} sentence={s.codeSentence} />
    </Section>
  );
}

function FieldPieces({ w, shared }: { w: StoryMessages; shared: SharedMessages }) {
  const f = w.fieldApp;
  return (
    <Section id="historia-campo" title={w.sections.field}>
      <AppBar
        app="driver"
        title={f.barRoute}
        measured={false}
        back={{ href: "#historia-campo", label: shared.shell.back }}
        end={
          <a href="#historia-campo" className={cx(BAR_LINK, "min-h-12")}>
            {shared.shell.change}
          </a>
        }
      />
      <AppBar app="warehouse" title={f.barWarehouse} measured={false} />
      <RouteLine
        form="stops"
        label={f.stopsLabel}
        wheelLabel={null}
        stations={[
          {
            key: "1",
            label: f.stopOne,
            position: "done",
            positionWord: shared.route.done,
            stepLabel: shared.route.step(1, 3),
          },
          {
            key: "2",
            label: f.stopTwo,
            position: "now",
            positionWord: shared.route.now,
            stepLabel: shared.route.step(2, 3),
          },
          {
            key: "3",
            label: f.stopThree,
            position: "todo",
            positionWord: shared.route.todo,
            stepLabel: shared.route.step(3, 3),
          },
        ]}
      />
      <RefusedScan
        title={f.refusedTitle}
        sentence={f.refusedSentence}
        action={<CarretaButton kind="outline">{f.refusedAction}</CarretaButton>}
      />
    </Section>
  );
}
