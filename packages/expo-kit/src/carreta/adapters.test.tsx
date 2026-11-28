/**
 * One test per row of §2.5.5 and §2.5.6 for the phone apps: today's props of
 * Button, Badge, Alert, Card, ListRow and InfoRow (src/ui) map to the Carreta
 * props, and today's component, called with today's props, renders exactly
 * what the Carreta component renders with the mapped props.
 */

import { createRequire } from "node:module";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", async () => await import("react-native-web"));
vi.mock("react-native-svg", async () => (await import("./testing/stubs")).svg);
vi.mock("expo-router", async () => (await import("./testing/stubs")).router);
vi.mock("react-native-safe-area-context", async () => (await import("./testing/stubs")).safeArea);

const adapters = await import("./adapters");
const { CarretaButton } = await import("./button");
const { Tag } = await import("./tag");
const { Notice } = await import("./notice");
const { Row } = await import("./rows");
const ui = await import("../ui/index");
const { theme } = await import("../theme/tokens");

const { renderToStaticMarkup } = createRequire(import.meta.url)("react-dom/server") as {
  renderToStaticMarkup: (element: ReactElement) => string;
};
const html = (element: ReactElement) => renderToStaticMarkup(element);
const noop = () => {};
/** Words passed as children (a literal would read as raw text to the linter). */
const say = (words: string) => words;

describe("Button (§2.5.5): variant and size map onto kind and size", () => {
  it.each([
    ["primary", "primary"],
    ["secondary", "outline"],
    ["ghost", "linkButton"],
    ["danger", "danger"],
  ] as const)("variant %s → kind %s", (variant, kind) => {
    expect(adapters.buttonKindOf(variant)).toBe(kind);
  });

  it.each([
    ["md", "default"],
    ["sm", "sm"],
    ["lg", "lg"],
  ] as const)("size %s → %s", (size, carreta) => {
    expect(adapters.buttonSizeOf(size)).toBe(carreta);
  });

  it("defaults: primary, md → primary, default; loading keeps today's words", () => {
    expect(adapters.buttonPropsOf({})).toEqual({ kind: "primary", size: "default" });
    expect(adapters.buttonPropsOf({ loading: true })).toMatchObject({ loading: "Un momento…" });
    expect(adapters.buttonPropsOf({ loading: true, loadingLabel: "Guardando…" })).toMatchObject({
      loading: "Guardando…",
    });
    expect(
      adapters.buttonPropsOf({ loading: false, loadingLabel: "Guardando…" }),
    ).not.toHaveProperty("loading");
  });

  it("today's Button renders the Carreta button with the mapped props", () => {
    expect(
      html(
        <ui.Button variant="secondary" size="lg" testID="b" onPress={noop}>
          {say("Ver el pedido")}
        </ui.Button>,
      ),
    ).toBe(
      html(
        <CarretaButton kind="outline" size="lg" testID="b" onPress={noop}>
          {say("Ver el pedido")}
        </CarretaButton>,
      ),
    );
    expect(
      html(
        <ui.Button loading loadingLabel="Enviando…">
          {say("Enviar")}
        </ui.Button>,
      ),
    ).toBe(
      html(
        <CarretaButton kind="primary" loading="Enviando…">
          {say("Enviar")}
        </CarretaButton>,
      ),
    );
    // With `kind`, Button is the Carreta button itself.
    expect(
      html(
        <ui.Button kind="ghostBand" size="driver">
          {say("Llamar")}
        </ui.Button>,
      ),
    ).toBe(
      html(
        <CarretaButton kind="ghostBand" size="driver">
          {say("Llamar")}
        </CarretaButton>,
      ),
    );
  });

  it("today's LinkButton renders the Carreta button as a link", () => {
    expect(
      html(
        <ui.LinkButton href="/pedidos" variant="ghost" testID="l">
          {say("Ver pedidos")}
        </ui.LinkButton>,
      ),
    ).toBe(
      html(
        <CarretaButton kind="linkButton" size="default" block={false} href="/pedidos" testID="l">
          {say("Ver pedidos")}
        </CarretaButton>,
      ),
    );
  });
});

describe("Badge (§2.5.6): tone → the sign of a Tag", () => {
  it.each([
    ["neutral", "notYet"],
    ["info", "half"],
    ["success", "ok"],
    ["warning", "warn"],
    ["danger", "err"],
    ["promo", "plain"],
  ] as const)("tone %s → %s", (tone, tag) => {
    expect(adapters.tagToneOfBadge(tone)).toBe(tag);
  });

  it("today's Badge renders the Tag, and a Badge without a tone is ○", () => {
    expect(html(<ui.Badge tone="warning">{say("Por atender")}</ui.Badge>)).toBe(
      html(<Tag tone="warn">{say("Por atender")}</Tag>),
    );
    expect(html(<ui.Badge>{say("Borrador")}</ui.Badge>)).toBe(
      html(<Tag tone="notYet">{say("Borrador")}</Tag>),
    );
  });
});

describe("Alert (§2.5.6): tone → the kind of a Notice", () => {
  it.each([
    ["success", "ok"],
    ["info", "info"],
    ["warning", "warn"],
    ["danger", "err"],
  ] as const)("tone %s → %s", (tone, kind) => {
    expect(adapters.noticeKindOfAlert(tone)).toBe(kind);
  });

  it("keeps the title, the words and the testID, and only those given", () => {
    expect(
      adapters.noticePropsOfAlert({ tone: "danger", title: "No se pudo", testID: "x" }),
    ).toEqual({
      kind: "err",
      title: "No se pudo",
      testID: "x",
    });
    expect(adapters.noticePropsOfAlert({})).toEqual({ kind: "info" });
  });

  it("today's Alert and FormMessage render the Notice, with their roles", () => {
    expect(
      html(
        <ui.Alert tone="danger" title="No se guardó" testID="a">
          {say("Intente de nuevo.")}
        </ui.Alert>,
      ),
    ).toBe(
      html(
        <Notice kind="err" title="No se guardó" testID="a">
          {say("Intente de nuevo.")}
        </Notice>,
      ),
    );
    const ok = html(<ui.FormMessage ok="Listo: guardado." testID="m" />);
    expect(ok).toBe(
      html(
        <Notice kind="ok" testID="m">
          {say("Listo: guardado.")}
        </Notice>,
      ),
    );
    expect(ok).toContain('role="status"');
    expect(html(<ui.FormMessage error="No se pudo." />)).toContain('role="alert"');
  });
});

describe("Card (§2.5.6): a band, no card on a card", () => {
  it("draws the band fill with no border and no radius, keeps its testID", () => {
    expect(adapters.CARD_AS_BAND).toEqual({
      padding: 16,
      gap: 12,
      borderRadius: 0,
      borderWidth: 0,
    });
    const card = html(<ui.Card testID="c">{say("x")}</ui.Card>);
    expect(card).toContain('data-testid="c"');
    expect(theme.colors.band).toBe("#F3EEE6");
  });

  it("keeps today's surface until the app moves, then takes the theme's band", async () => {
    const { colors } = await import("../theme/tokens");
    const { ThemeProvider } = await import("../theme/provider");
    const rgba = (hex: string) => {
      const n = Number.parseInt(hex.slice(1), 16);
      return `background-color:rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1.00)`;
    };
    // Not moved: the app's own text colours were contrast-tested on today's surface.
    const today = html(<ui.Card>{say("x")}</ui.Card>);
    expect(today).toContain(rgba(colors.surface));
    expect(today).not.toContain(rgba(theme.colors.band));
    // Moved: the band of §5.23.
    const moved = html(
      <ThemeProvider>
        <ui.Card>{say("x")}</ui.Card>
      </ThemeProvider>,
    );
    expect(moved).toContain(rgba(theme.colors.band));
  });
});

describe("ListRow and InfoRow (§2.5.6): RowList rows", () => {
  it("ListRow maps onto a row that opens, inset 16 pt as today", () => {
    expect(adapters.rowPropsOfListRow({ title: "Pedido", href: "/p", testID: "r" })).toMatchObject({
      title: "Pedido",
      href: "/p",
      testID: "r",
      inset: true,
    });
    const pressOnly = adapters.rowPropsOfListRow({ title: "Cuenta" });
    expect(typeof pressOnly.onPress).toBe("function");
  });

  it("today's ListRow renders the Row", () => {
    expect(
      html(<ui.ListRow title="Pedido YT-000001" subtitle="Por preparar" href="/p" testID="r" />),
    ).toBe(
      html(<Row title="Pedido YT-000001" subtitle="Por preparar" href="/p" testID="r" inset />),
    );
    expect(html(<ui.ListRow title="Cuenta" onPress={noop} />)).toContain('role="button"');
  });

  it("InfoRow maps onto a row that only shows: the term muted, a strong total in ink", () => {
    expect(adapters.infoRowParts({ label: "Envío", value: "₡0" })).toEqual({
      term: "Envío",
      value: "₡0",
      emphasis: "term",
    });
    expect(adapters.infoRowParts({ label: "Total", value: "₡9", strong: true }).emphasis).toBe(
      "strong",
    );
    const row = html(<ui.InfoRow label="Total" value="₡12 500" strong />);
    expect(row).not.toContain("role=");
    expect(row).toContain("Total");
    expect(row).toContain("₡12 500");
  });
});

describe("fields keep their props", () => {
  it("TextField's «(opcional)» and its testID", () => {
    const field = html(<ui.TextField label="Señas" optional testID="f" />);
    expect(field).toContain(" (opcional)");
    expect(field).toContain('data-testid="f"');
  });

  it("ChoiceList keeps the ids of its rows and nothing starts chosen", () => {
    const list = html(
      <ui.ChoiceList
        label="Pago"
        testID="pay"
        value={null}
        onChange={noop}
        choices={[
          { value: "sinpe", title: "SINPE Móvil" },
          { value: "cash", title: "Efectivo", disabled: true, disabledReason: "Solo en el GAM" },
        ]}
      />,
    );
    expect(list).toContain('data-testid="pay-sinpe"');
    expect(list).toContain('role="radiogroup"');
    expect(list).not.toContain('aria-checked="true"');
    expect(list).toContain("Solo en el GAM");
  });
});
