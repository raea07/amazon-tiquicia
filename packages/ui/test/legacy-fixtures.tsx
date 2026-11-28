/**
 * Every export of packages/ui that a screen uses today, with a fixed set of
 * props. `legacy-html.test.tsx` renders each case and compares it with
 * `legacy-html.json`, which was written from main at b3b9347, before step 2.
 *
 * Until the ui owner switches an adapter on (src/adapters.ts, `SWITCHES`),
 * every case must render exactly what main rendered: no screen changes. When
 * an adapter is switched on, its cases change on purpose; the owner rewrites
 * the expectations with `UPDATE_LEGACY_HTML=1 pnpm --filter @yuntera/ui test`
 * and the diff of the json shows exactly what the switch changed.
 *
 * Only today's props are used here (no `kind`, no `locale`): these are the
 * calls the apps make now.
 */

import type { ReactElement } from "react";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Card,
  cx,
  EmptyState,
  formatDate,
  formatDateTime,
  formatPrice,
  OrderStatusBadge,
  Price,
  ratingScore,
  SelectField,
  SHIPMENT_STATUS_LABEL,
  ShipmentStatusBadge,
  Skeleton,
  Spinner,
  Stars,
  TextAreaField,
  TextField,
  touchLinkClass,
  WheelGlyph,
  YunteraLogo,
  YunteraMark,
} from "../src/index";

type Case = () => ReactElement | string | number | Readonly<Record<string, string>>;

const ORDER = [
  "pending_payment",
  "payment_review",
  "confirmed",
  "processing",
  "partially_shipped",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
] as const;

const SHIPMENT = [
  "pending",
  "picking",
  "packed",
  "ready_for_dispatch",
  "out_for_delivery",
  "delivered",
  "delivery_failed",
  "returning",
  "returned",
  "cancelled",
] as const;

const VARIANTS = ["primary", "secondary", "ghost", "danger"] as const;
const SIZES = ["sm", "md", "lg"] as const;
const TONES = ["neutral", "info", "success", "warning", "danger", "promo"] as const;
const ALERT_TONES = ["info", "success", "warning", "danger"] as const;
const APPS = ["shop", "seller", "ops", "driver", "warehouse"] as const;

export const cases: Record<string, Case> = {};

// ── brand re-exports ────────────────────────────────────────────────────────
for (const app of APPS) {
  cases[`YunteraLogo app=${app}`] = () => <YunteraLogo app={app} />;
}
cases["YunteraLogo size=40 markOnly className"] = () => (
  <YunteraLogo app="ops" size={40} markOnly className="text-ink" />
);
cases.YunteraMark = () => <YunteraMark className="size-8" />;
cases["YunteraMark title"] = () => <YunteraMark title="Inicio" />;

// ── buttons ─────────────────────────────────────────────────────────────────
cases["buttonClass()"] = () => buttonClass();
for (const variant of VARIANTS) {
  for (const size of SIZES) {
    cases[`buttonClass variant=${variant} size=${size}`] = () => buttonClass({ variant, size });
    cases[`Button variant=${variant} size=${size}`] = () => (
      <Button variant={variant} size={size}>
        Guardar
      </Button>
    );
  }
}
cases["buttonClass block className"] = () =>
  buttonClass({ variant: "secondary", block: true, className: "mt-4" });
cases["Button default"] = () => <Button>Guardar</Button>;
cases["Button submit disabled block name value"] = () => (
  <Button type="submit" block disabled name="intent" value="save" aria-busy>
    Un momento…
  </Button>
);
cases["Button aria-disabled data-testid"] = () => (
  <Button variant="danger" aria-disabled="true" data-testid="cancel-order" className="ml-2">
    Cancelar el pedido
  </Button>
);
cases["touchLinkClass()"] = () => touchLinkClass();
cases["touchLinkClass className"] = () => touchLinkClass("font-semibold");
cases.cx = () => cx("a", false, null, undefined, "b");

// ── fields ──────────────────────────────────────────────────────────────────
cases["TextField basic"] = () => <TextField id="email" name="email" label="Correo" />;
cases["TextField hint optional"] = () => (
  <TextField id="phone" name="phone" label="Teléfono" hint="8 dígitos" optional type="tel" />
);
cases["TextField error keeps value"] = () => (
  <TextField
    id="email"
    name="email"
    label="Correo"
    hint="Le escribimos aquí"
    error="Escriba un correo como nombre@ejemplo.com."
    defaultValue="maria@"
  />
);
cases["TextField no id"] = () => <TextField name="q" label="Buscar" className="max-w-sm" />;
cases.SelectField = () => (
  <SelectField id="district" name="district" label="Distrito" hint="Donde entregamos">
    <option value="">Elija uno</option>
    <option value="11501">San Pedro</option>
  </SelectField>
);
cases["SelectField error optional"] = () => (
  <SelectField id="zone" name="zone" label="Zona" error="Elija una zona." optional>
    <option value="a">Este</option>
  </SelectField>
);
cases.TextAreaField = () => <TextAreaField id="notes" name="notes" label="Señas" />;
cases["TextAreaField rows hint error"] = () => (
  <TextAreaField
    id="reason"
    name="reason"
    label="Motivo"
    rows={5}
    hint="Lo lee el cliente"
    error="Escriba el motivo."
  />
);

// ── feedback ────────────────────────────────────────────────────────────────
cases["Badge default"] = () => <Badge>Nuevo</Badge>;
for (const tone of TONES) {
  cases[`Badge tone=${tone}`] = () => <Badge tone={tone}>Palabra</Badge>;
}
cases["Badge className data-testid"] = () => (
  <Badge tone="success" className="ml-1" data-testid="badge">
    Pagado
  </Badge>
);
cases["Alert default"] = () => <Alert>Guardamos sus cambios.</Alert>;
for (const tone of ALERT_TONES) {
  cases[`Alert tone=${tone} title`] = () => (
    <Alert tone={tone} title="Lo que pasó">
      Lo que puede hacer.
    </Alert>
  );
  cases[`Alert tone=${tone} no title`] = () => <Alert tone={tone}>Una frase.</Alert>;
}
cases["Alert title only className data-testid"] = () => (
  <Alert tone="warning" title="Falta un dato" className="mt-4" data-testid="notice" />
);
cases.Card = () => <Card className="p-4">Contenido</Card>;
cases.EmptyState = () => <EmptyState title="Todavía no tiene pedidos." />;
cases["EmptyState children action"] = () => (
  <EmptyState title="Nada aquí" action={<a href="/">Volver</a>}>
    Cuando haya algo, aparece aquí.
  </EmptyState>
);
cases.Skeleton = () => <Skeleton className="h-8 w-32" />;
cases["Skeleton none"] = () => <Skeleton />;
cases["Spinner default"] = () => <Spinner />;
cases["Spinner label"] = () => <Spinner label="Buscando…" />;
cases.WheelGlyph = () => <WheelGlyph className="size-6" />;
cases["WheelGlyph spin"] = () => <WheelGlyph spin />;

// ── commerce ────────────────────────────────────────────────────────────────
for (const amount of [0, 1, 99, 100, 150050, 1950000, 1725664, -50000, 123456789]) {
  cases[`formatPrice ${amount}`] = () => formatPrice(amount);
}
cases.Price = () => <Price amountMinor={1950000} />;
cases["Price sm"] = () => <Price amountMinor={250000} size="sm" />;
cases["Price lg discount"] = () => (
  <Price amountMinor={1600000} listAmountMinor={1950000} size="lg" className="mt-2" />
);
cases["Price small discount (no stamp)"] = () => (
  <Price amountMinor={1900000} listAmountMinor={1950000} />
);
cases["Price list lower"] = () => <Price amountMinor={1950000} listAmountMinor={1000000} />;
cases["Price list null"] = () => <Price amountMinor={1950000} listAmountMinor={null} />;
cases["Stars none"] = () => <Stars ratingSum={0} ratingCount={0} />;
cases["Stars 4.5 of 2"] = () => <Stars ratingSum={9} ratingCount={2} />;
cases["Stars 1 review"] = () => <Stars ratingSum={4} ratingCount={1} className="mt-1" />;
cases["Stars 3.4 no count"] = () => <Stars ratingSum={17} ratingCount={5} showCount={false} />;
cases["Stars 4.3"] = () => <Stars ratingSum={43} ratingCount={10} />;
cases.ratingScore = () => String(ratingScore(43, 10));
cases["ratingScore none"] = () => String(ratingScore(0, 0));
for (const status of ORDER) {
  cases[`OrderStatusBadge ${status}`] = () => <OrderStatusBadge status={status} />;
  cases[`OrderStatusBadge ${status} staff`] = () => (
    <OrderStatusBadge status={status} viewer="staff" />
  );
}
for (const status of SHIPMENT) {
  cases[`ShipmentStatusBadge ${status}`] = () => <ShipmentStatusBadge status={status} />;
  cases[`ShipmentStatusBadge ${status} shopper`] = () => (
    <ShipmentStatusBadge status={status} viewer="shopper" />
  );
}
cases.SHIPMENT_STATUS_LABEL = () => SHIPMENT_STATUS_LABEL;
for (const value of ["2026-11-27", "2026-11-27T16:31:00Z", "2026-12-02T03:05:00Z"]) {
  cases[`formatDate ${value}`] = () => formatDate(value);
  cases[`formatDateTime ${value}`] = () => formatDateTime(value);
}
cases["formatDate options"] = () =>
  formatDate("2026-11-27T16:31:00Z", { day: "numeric", month: "long", year: "numeric" });
// The other option sets the apps pass today (grep of apps/*/src at step 2).
cases["formatDate weekday short day month short"] = () =>
  formatDate("2026-12-02", { weekday: "short", day: "numeric", month: "short" });
cases["formatDate day month short"] = () =>
  formatDate("2026-11-27T16:31:00Z", { day: "numeric", month: "short" });
cases["formatDate day month long"] = () =>
  formatDate("2026-11-27", { day: "numeric", month: "long" });
cases["formatDate day month short year"] = () =>
  formatDate("2026-01-05T15:00:00Z", { day: "numeric", month: "short", year: "numeric" });
cases["formatDate month year"] = () =>
  formatDate("2025-03-14T15:00:00Z", { month: "long", year: "numeric" });
