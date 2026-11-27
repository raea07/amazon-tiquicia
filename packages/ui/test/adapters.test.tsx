/**
 * The adapters of SISTEMA.md §2.5.5 (web rows) and §2.5.6 (the rows that
 * live in packages/ui): one test per row for the mapping, and for each
 * adapter a test that, with its switch on, the old props render the Carreta
 * component (§20.3, step 2: "every adapter has a test that the old props
 * render the new component"). The switches are put back after each test.
 */

import { statusValues } from "@yuntera/core";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  buttonKindOf,
  buttonPropsOf,
  buttonSizeOf,
  CarretaButton,
  CarretaPrice,
  carretaButtonClass,
  invoiceStatusTagProps,
  Notice,
  noticeKindOfAlert,
  noticePropsOfAlert,
  OrderStatusBadge,
  orderStatusTagProps,
  Price,
  priceProps,
  ShipmentStatusBadge,
  StatusTag,
  SWITCHES,
  shipmentStatusTagProps,
  Tag,
  tagPropsOfBadge,
  tagToneOfBadge,
} from "../src/index";

const html = renderToStaticMarkup;
const saved = { ...SWITCHES };
afterEach(() => {
  Object.assign(SWITCHES, saved);
});

describe("every switch is off in the API commit (no screen changed)", () => {
  it("has all five switches off", () => {
    expect(SWITCHES).toEqual({
      button: false,
      badge: false,
      statusBadges: false,
      alert: false,
      price: false,
    });
  });
});

describe("§2.5.5 Button kinds and sizes (web)", () => {
  it.each([
    ["primary", "primary"],
    ["secondary", "outline"],
    ["ghost", "linkButton"],
    ["danger", "danger"],
  ] as const)("variant %s → kind %s", (variant, kind) => {
    expect(buttonKindOf(variant)).toBe(kind);
  });

  it.each([
    ["sm", "sm"],
    ["md", "default"],
    ["lg", "default"],
  ] as const)("size %s → %s", (size, carreta) => {
    expect(buttonSizeOf(size)).toBe(carreta);
  });

  it("no variant and no size are today's defaults: primary, md → primary, default", () => {
    expect(buttonPropsOf({})).toEqual({ kind: "primary", size: "default" });
  });

  it("with the switch on, buttonClass({variant, size}) gives the Carreta classes", () => {
    SWITCHES.button = true;
    expect(buttonClass({ variant: "secondary", size: "sm", block: true, className: "mt-4" })).toBe(
      carretaButtonClass({ kind: "outline", size: "sm", block: true, className: "mt-4" }),
    );
  });

  it("with the switch on, Button({variant, size}) renders the Carreta button", () => {
    SWITCHES.button = true;
    expect(
      html(
        <Button variant="danger" size="lg" type="submit" data-testid="x">
          Cancelar el pedido YT-100018
        </Button>,
      ),
    ).toBe(
      html(
        <CarretaButton kind="danger" size="default" type="submit" data-testid="x">
          Cancelar el pedido YT-100018
        </CarretaButton>,
      ),
    );
  });

  it("with the switch off, `kind` still gives the Carreta button", () => {
    expect(html(<Button kind="outline">Volver</Button>)).toBe(
      html(<CarretaButton kind="outline">Volver</CarretaButton>),
    );
    expect(buttonClass({ kind: "primary" })).toBe(carretaButtonClass({ kind: "primary" }));
  });
});

describe("§2.5.6 Badge({tone}) → Tag", () => {
  it.each([
    ["neutral", "notYet"],
    ["info", "half"],
    ["success", "ok"],
    ["warning", "warn"],
    ["danger", "err"],
    ["promo", "plain"],
  ] as const)("tone %s → %s", (tone, tag) => {
    expect(tagToneOfBadge(tone)).toBe(tag);
  });

  it("Badge without a tone is neutral → notYet", () => {
    expect(tagPropsOfBadge({ children: "Nuevo" })).toEqual({ tone: "notYet", children: "Nuevo" });
  });

  it("with the switch on, Badge renders the Tag", () => {
    SWITCHES.badge = true;
    expect(html(<Badge tone="warning">Por atender</Badge>)).toBe(
      html(<Tag tone="warn">Por atender</Tag>),
    );
  });
});

describe("§2.5.6 status badges → StatusTag", () => {
  for (const status of statusValues("order_status")) {
    it(`OrderStatusBadge ${status} → StatusTag order_status (shopper by default)`, () => {
      expect(orderStatusTagProps({ status })).toEqual({
        kind: "order_status",
        value: status,
        viewer: "shopper",
        locale: "es",
      });
      expect(orderStatusTagProps({ status, viewer: "staff" }).viewer).toBe("staff");
    });
  }

  for (const status of statusValues("shipment_status")) {
    it(`ShipmentStatusBadge ${status} → StatusTag shipment_status (staff by default)`, () => {
      expect(shipmentStatusTagProps({ status })).toEqual({
        kind: "shipment_status",
        value: status,
        viewer: "staff",
        locale: "es",
      });
    });
  }

  for (const status of statusValues("invoice_status")) {
    it(`InvoiceStatusBadge ${status} → StatusTag invoice_status (staff)`, () => {
      expect(invoiceStatusTagProps({ status })).toEqual({
        kind: "invoice_status",
        value: status,
        viewer: "staff",
        locale: "es",
      });
    });
  }

  it("with the switch on, the badges render StatusTag with the same word", () => {
    SWITCHES.statusBadges = true;
    expect(html(<OrderStatusBadge status="confirmed" viewer="seller" />)).toBe(
      html(<StatusTag kind="order_status" value="confirmed" viewer="seller" locale="es" />),
    );
    expect(html(<ShipmentStatusBadge status="delivery_failed" />)).toBe(
      html(<StatusTag kind="shipment_status" value="delivery_failed" viewer="staff" locale="es" />),
    );
  });
});

describe("§2.5.6 Alert({tone, title}) → Notice", () => {
  it.each([
    ["success", "ok"],
    ["info", "info"],
    ["warning", "warn"],
    ["danger", "err"],
  ] as const)("tone %s → kind %s", (tone, kind) => {
    expect(noticeKindOfAlert(tone)).toBe(kind);
  });

  it("Alert without a tone is info; title and children carry over", () => {
    expect(noticePropsOfAlert({ title: "Guardado", children: "Listo." })).toEqual({
      kind: "info",
      title: "Guardado",
      children: "Listo.",
    });
    expect(noticePropsOfAlert({ tone: "danger" })).toEqual({ kind: "err" });
  });

  it("with the switch on, Alert renders the Notice", () => {
    SWITCHES.alert = true;
    expect(
      html(
        <Alert tone="danger" title="No se pudo guardar" data-testid="n">
          Inténtelo de nuevo.
        </Alert>,
      ),
    ).toBe(
      html(
        <Notice kind="err" title="No se pudo guardar" data-testid="n">
          Inténtelo de nuevo.
        </Notice>,
      ),
    );
  });
});

describe("§5.12 today's Price → the Carreta price", () => {
  it("lg → xl, sm and md → default, a higher list price → regular", () => {
    expect(priceProps({ amountMinor: 100, size: "lg" })).toEqual({
      amountMinor: 100,
      locale: "es",
      size: "xl",
    });
    expect(priceProps({ amountMinor: 100, size: "sm" }).size).toBe("default");
    expect(priceProps({ amountMinor: 100 }).size).toBe("default");
    expect(priceProps({ amountMinor: 100, listAmountMinor: 200 }).regular).toEqual({
      amountMinor: 200,
      label: "Precio regular:",
    });
    expect(priceProps({ amountMinor: 200, listAmountMinor: 100 }).regular).toBeUndefined();
    expect(priceProps({ amountMinor: 200, listAmountMinor: null }).regular).toBeUndefined();
  });

  it("with the switch on, Price renders the Carreta price; with `locale` it always does", () => {
    SWITCHES.price = true;
    expect(html(<Price amountMinor={1950000} size="lg" />)).toBe(
      html(<CarretaPrice amountMinor={1950000} locale="es" size="xl" />),
    );
    SWITCHES.price = false;
    expect(html(<Price amountMinor={1950000} locale="en" />)).toBe(
      html(<CarretaPrice amountMinor={1950000} locale="en" />),
    );
  });
});
