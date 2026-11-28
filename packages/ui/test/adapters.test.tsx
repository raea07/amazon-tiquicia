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
  legacyDiscountWords,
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

describe("which adapters are switched on (each switch is its own commit)", () => {
  it("has exactly these switches on", () => {
    expect(SWITCHES).toEqual({
      button: true,
      badge: true,
      statusBadges: true,
      alert: true,
      price: true,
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

  // One test per row of §2.5.5 (web): today's props render the Carreta button.
  it.each([
    [undefined, undefined, "primary", "default"],
    ["primary", "md", "primary", "default"],
    ["secondary", "md", "outline", "default"],
    ["ghost", "md", "linkButton", "default"],
    ["danger", "md", "danger", "default"],
    ["primary", "sm", "primary", "sm"],
    ["secondary", "sm", "outline", "sm"],
    ["ghost", "sm", "linkButton", "sm"],
    ["primary", "lg", "primary", "default"],
    ["secondary", "lg", "outline", "default"],
  ] as const)(
    "row: Button variant=%s size=%s renders CarretaButton %s %s",
    (variant, size, kind, carreta) => {
      SWITCHES.button = true;
      expect(
        html(
          <Button variant={variant} size={size} name="accion" value="1">
            Guardar
          </Button>,
        ),
      ).toBe(
        html(
          <CarretaButton kind={kind} size={carreta} name="accion" value="1">
            Guardar
          </CarretaButton>,
        ),
      );
      expect(buttonClass({ variant, size })).toBe(carretaButtonClass({ kind, size: carreta }));
    },
  );

  it("with the switch on, a small button is 44 px with a mouse too (never today's 36)", () => {
    SWITCHES.button = true;
    const classes = buttonClass({ variant: "ghost", size: "sm" }).split(" ");
    expect(classes).toContain("min-h-11");
    expect(classes).not.toContain("min-h-9");
  });

  it("with the switch on, disabled, aria-* and data-testid reach the button", () => {
    SWITCHES.button = true;
    const out = html(
      <Button disabled aria-describedby="nota" data-testid="pagar">
        Pagar
      </Button>,
    );
    expect(out).toContain('disabled=""');
    expect(out).toContain('aria-describedby="nota"');
    expect(out).toContain('data-testid="pagar"');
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

  // One test per row of §2.5.6 (Badge): today's props render the Tag.
  it.each([
    [undefined, "notYet"],
    ["neutral", "notYet"],
    ["info", "half"],
    ["success", "ok"],
    ["warning", "warn"],
    ["danger", "err"],
    ["promo", "plain"],
  ] as const)("row: Badge tone=%s renders Tag %s", (tone, tag) => {
    SWITCHES.badge = true;
    expect(html(<Badge tone={tone}>Palabra</Badge>)).toBe(html(<Tag tone={tag}>Palabra</Tag>));
  });

  it("with the switch on, a Badge's className still places it", () => {
    SWITCHES.badge = true;
    expect(html(<Badge className="ml-2">x</Badge>)).toBe(
      html(
        <Tag tone="notYet" className="ml-2">
          x
        </Tag>,
      ),
    );
  });

  it("with the switch on, Badge renders the Tag", () => {
    SWITCHES.badge = true;
    expect(html(<Badge tone="warning">Por atender</Badge>)).toBe(
      html(<Tag tone="warn">Por atender</Tag>),
    );
  });

  it("with the switch on, Badge keeps every attribute a caller can set today on the root", () => {
    SWITCHES.badge = true;
    const out = html(
      <Badge
        tone="info"
        id="b1"
        title="Desde ayer"
        role="status"
        aria-hidden="true"
        aria-label="En camino desde ayer"
        data-testid="badge"
      >
        En camino
      </Badge>,
    );
    const open = out.slice(0, out.indexOf(">"));
    for (const attr of [
      'id="b1"',
      'title="Desde ayer"',
      'role="status"',
      'aria-hidden="true"',
      'aria-label="En camino desde ayer"',
      'data-testid="badge"',
    ]) {
      expect(open, attr).toContain(attr);
    }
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

  // One test per row of §2.5.6 (status badges) and per status: today's props render StatusTag.
  for (const status of statusValues("order_status")) {
    it(`row: OrderStatusBadge ${status} renders StatusTag, as the shopper and as staff`, () => {
      SWITCHES.statusBadges = true;
      expect(html(<OrderStatusBadge status={status} />)).toBe(
        html(<StatusTag kind="order_status" value={status} viewer="shopper" locale="es" />),
      );
      expect(html(<OrderStatusBadge status={status} viewer="staff" />)).toBe(
        html(<StatusTag kind="order_status" value={status} viewer="staff" locale="es" />),
      );
    });
  }

  for (const status of statusValues("shipment_status")) {
    it(`row: ShipmentStatusBadge ${status} renders StatusTag, as staff and as the shopper`, () => {
      SWITCHES.statusBadges = true;
      expect(html(<ShipmentStatusBadge status={status} />)).toBe(
        html(<StatusTag kind="shipment_status" value={status} viewer="staff" locale="es" />),
      );
      expect(html(<ShipmentStatusBadge status={status} viewer="shopper" />)).toBe(
        html(<StatusTag kind="shipment_status" value={status} viewer="shopper" locale="es" />),
      );
    });
  }

  for (const status of statusValues("invoice_status")) {
    it(`row: invoiceStatusTagProps ${status} renders the staff word (next-kit draws it)`, () => {
      expect(html(<StatusTag {...invoiceStatusTagProps({ status })} />)).toBe(
        html(<StatusTag kind="invoice_status" value={status} viewer="staff" locale="es" />),
      );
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

  // One test per row of §2.5.6 (Alert): today's props render the Notice.
  it.each([
    [undefined, "info"],
    ["success", "ok"],
    ["info", "info"],
    ["warning", "warn"],
    ["danger", "err"],
  ] as const)("row: Alert tone=%s renders Notice %s", (tone, kind) => {
    SWITCHES.alert = true;
    expect(
      html(
        <Alert tone={tone} title="Lo que pasó" className="mt-4">
          Lo que puede hacer.
        </Alert>,
      ),
    ).toBe(
      html(
        <Notice kind={kind} title="Lo que pasó" className="mt-4">
          Lo que puede hacer.
        </Notice>,
      ),
    );
  });

  it("errors interrupt (role alert), everything else waits (role status), as today", () => {
    SWITCHES.alert = true;
    expect(html(<Alert tone="danger">x</Alert>)).toContain('role="alert"');
    for (const tone of ["success", "info", "warning"] as const) {
      expect(html(<Alert tone={tone}>x</Alert>)).toContain('role="status"');
    }
  });

  it("id, data-testid and aria-* reach the root, with the switch on and off", () => {
    for (const on of [true, false]) {
      SWITCHES.alert = on;
      const out = html(
        <Alert tone="info" id="aviso" data-testid="aviso" aria-labelledby="t">
          x
        </Alert>,
      );
      const open = out.slice(0, out.indexOf(">"));
      for (const attr of ['id="aviso"', 'data-testid="aviso"', 'aria-labelledby="t"']) {
        expect(open, attr).toContain(attr);
      }
    }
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

  it.each([
    [8000, 10000, "\u221220\u00a0%"],
    [9500, 10000, "\u22125\u00a0%"],
    [9600, 10000, null],
    [100, 100, null],
    [200, 100, null],
    [100, null, null],
    [100, undefined, null],
    [1, 3, "\u221267\u00a0%"],
  ] as const)(
    "legacyDiscountWords(%i, %s) → %s, as today's Badge with the no-break space of §3 rule 8",
    (amountMinor, listAmountMinor, words) => {
      expect(legacyDiscountWords({ amountMinor, listAmountMinor })).toBe(words);
      // today's Price draws exactly these words in its discount badge, or none
      const legacy = html(<Price amountMinor={amountMinor} listAmountMinor={listAmountMinor} />);
      if (words) expect(legacy).toContain(`>${words}</span>`);
      else expect(legacy).not.toContain("%<");
    },
  );

  // One test per size of today's Price: the old props render the Carreta price.
  it.each([
    [undefined, "default"],
    ["sm", "default"],
    ["md", "default"],
    ["lg", "xl"],
  ] as const)("row: Price size=%s renders CarretaPrice %s", (size, carreta) => {
    SWITCHES.price = true;
    expect(html(<Price amountMinor={1950000} size={size} className="mt-1" />)).toBe(
      html(<CarretaPrice amountMinor={1950000} locale="es" size={carreta} className="mt-1" />),
    );
  });

  it("with the switch on, Price keeps today's discount stamp as a Tag tone discount", () => {
    SWITCHES.price = true;
    const out = html(<Price amountMinor={8000} listAmountMinor={10000} className="mt-1" />);
    expect(out).toBe(
      html(
        <span className="inline-flex flex-wrap items-baseline gap-x-2 mt-1">
          <CarretaPrice
            amountMinor={8000}
            locale="es"
            regular={{ amountMinor: 10000, label: "Precio regular:" }}
          />
          <Tag tone="discount">{"\u221220\u00a0%"}</Tag>
        </span>,
      ),
    );
    expect(out).toContain("\u221220\u00a0%");
    expect(out).toContain('data-tone="discount"');
    // under 5 % there is no stamp, as today
    expect(html(<Price amountMinor={9600} listAmountMinor={10000} />)).not.toContain(
      'data-tone="discount"',
    );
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
