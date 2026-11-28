/**
 * §2.3 on the web export: every control a phone component draws takes the
 * 3 pt focus ring when focus comes from the keyboard, the link-shaped ones
 * (inside an expo-router Link, whose style cannot be a function) included.
 *
 * Focus cannot be moved in a static render, so this file answers «focus is
 * visible» for every control (`focusVisible` and `useFocusRing`), renders
 * each part, and reads that every focusable element carries the ring. A part
 * that never asks for the ring fails here. The stories run (tools/native-e2e
 * stories/run.cjs) checks the same with real keyboard focus in a browser.
 */

import { createRequire } from "node:module";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", async () => await import("react-native-web"));
vi.mock("react-native-svg", async () => (await import("./testing/stubs")).svg);
vi.mock("expo-router", async () => (await import("./testing/stubs")).router);
vi.mock("react-native-safe-area-context", async () => (await import("./testing/stubs")).safeArea);
vi.mock("./style", async (original) => ({
  ...(await original<typeof import("./style")>()),
  focusVisible: () => true,
  useFocusRing: () => ({ visible: true, onFocus: () => {}, onBlur: () => {} }),
}));

const { ThemeProvider } = await import("../theme/provider");
const { theme, themeDark } = await import("../theme/tokens");
const { CarretaButton } = await import("./button");
const { Check, Choice } = await import("./field");
const { Row, RowList } = await import("./rows");
const { StackHeader, TabBar, SegmentedViews, Lockup } = await import("./frame");
const { RouteLine } = await import("./delivery");
const { RefusedScan, PhoneProductCard } = await import("./more");
const { IconButton, LinkButton, TextLink, Button } = await import("../ui/button");

const { renderToStaticMarkup } = createRequire(import.meta.url)("react-dom/server") as {
  renderToStaticMarkup: (element: ReactElement) => string;
};
const { StyleSheet: WebSheet } = (await import("react-native-web")) as unknown as {
  StyleSheet: { getSheet: () => { textContent: string } };
};

/** Each element's class declarations, added next to its inline style. */
function withClassStyles(html: string): string {
  const rules = new Map<string, string>();
  for (const m of WebSheet.getSheet().textContent.matchAll(/\.(r-[\w-]+)\{([^}]*)\}/g)) {
    rules.set(m[1] as string, (m[2] as string).replace(/;$/, ""));
  }
  return html.replace(/class="([^"]*)"/g, (whole, names: string) => {
    const css = names
      .split(" ")
      .map((name) => rules.get(name))
      .filter(Boolean)
      .join(";");
    return css ? `${whole} data-css="${css};"` : whole;
  });
}

const rgba = (hex: string) => {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(n.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},1.00)`;
};
const noop = () => {};
const say = (words: string) => words;

/** The opening tags of every element a keyboard can reach. */
const CONTROL =
  /<(?:button|a|input|textarea|div)\b[^>]*(?:role="(?:button|link|checkbox|radio|tab)"|href=|<input)[^>]*>/g;
const controlsOf = (html: string) =>
  [...html.matchAll(CONTROL)].map((m) => m[0]).filter((tag) => !tag.includes('tabindex="-1"'));

describe.each([
  ["light", theme],
  ["dark", themeDark],
] as const)("in %s", (scheme, t) => {
  const render = (element: ReactElement) =>
    withClassStyles(renderToStaticMarkup(<ThemeProvider scheme={scheme}>{element}</ThemeProvider>));

  const parts: Record<string, ReactElement> = {
    "Button (a button)": (
      <CarretaButton kind="primary" onPress={noop}>
        {say("Guardar")}
      </CarretaButton>
    ),
    "Button (a link-button)": (
      <CarretaButton kind="linkButton" href="/pedidos">
        {say("Ver los pedidos")}
      </CarretaButton>
    ),
    "today's LinkButton": <LinkButton href="/pedidos">{say("Ver los pedidos")}</LinkButton>,
    "today's Button": <Button onPress={noop}>{say("Guardar")}</Button>,
    "today's TextLink": <TextLink href="/ayuda">{say("Ayuda")}</TextLink>,
    "today's IconButton": (
      <IconButton label="Cerrar" onPress={noop}>
        {null}
      </IconButton>
    ),
    "Check (a tick box)": <Check checked={false} onChange={noop} label="Acepto las condiciones" />,
    "Check (a radio row)": <Check type="radio" checked onChange={noop} label="San Pedro" />,
    Choice: <Choice selected={false} onSelect={noop} title="Pago contra entrega" />,
    "Row (opens a screen)": <Row title="Su cuenta" href="/cuenta" />,
    "Row (does something)": <Row title="Su cuenta" onPress={noop} />,
    RowList: <RowList items={[{ key: "a", title: "Pedido de ejemplo", href: "/pedidos/a" }]} />,
    PhoneProductCard: (
      <PhoneProductCard
        href="/producto/ejemplo"
        name="Taza de ejemplo"
        image={null}
        amountMinor={1_250_000}
        locale="es"
      />
    ),
    StackHeader: (
      <StackHeader
        title="Pedido"
        back={{ label: "Pedidos", accessibilityLabel: "Volver a Pedidos", onPress: noop }}
        action={{ label: "Ayuda", onPress: noop }}
      />
    ),
    TabBar: (
      <TabBar
        label="Secciones"
        items={[
          { key: "a", label: "Inicio", icon: "inicio", current: true, onPress: noop },
          { key: "b", label: "Cuenta", icon: "persona", current: false, onPress: noop },
        ]}
      />
    ),
    SegmentedViews: (
      <SegmentedViews
        label="Vistas"
        items={[
          { key: "a", label: "Todos", current: true, onPress: noop },
          { key: "b", label: "Hoy", current: false, onPress: noop },
        ]}
      />
    ),
    "Lockup (opens Inicio)": <Lockup wordmark="marca" descriptor={null} label="Inicio" href="/" />,
    "RouteLine (a station that opens)": (
      <RouteLine
        form="steps"
        label="Seguimiento"
        wheelLabel={null}
        stations={[
          {
            key: "a",
            label: "Pagado",
            stepLabel: "Paso 1 de 1: ",
            position: "done",
            onPress: noop,
          },
        ]}
      />
    ),
    RefusedScan: (
      <RefusedScan
        title="No va aquí"
        sentence="Lea otra vez."
        actionLabel="Entendido"
        onAction={noop}
      />
    ),
  };

  it.each(Object.keys(parts))("%s draws the 3 pt ring on every control", (name) => {
    const html = render(parts[name] as ReactElement);
    const controls = controlsOf(html);
    expect(controls.length, `${name} has a control`).toBeGreaterThan(0);
    for (const tag of controls) {
      expect(tag, `${name}: ${tag.slice(0, 120)}`).toMatch(/outline-width:3px/);
      expect(tag).toMatch(/outline-style:solid/);
    }
  });

  it("the ring is the focus colour off a coloured bar", () => {
    for (const element of [
      <Check key="c" checked={false} onChange={noop} label="Acepto" />,
      <Choice key="h" selected onSelect={noop} title="Pago" />,
      <Row key="r" title="Su cuenta" href="/cuenta" />,
      <TextLink key="t" href="/ayuda">
        {say("Ayuda")}
      </TextLink>,
    ]) {
      // react-native-web writes an outline colour as given (hex), other colours as rgba.
      expect(render(element).toLowerCase()).toMatch(
        new RegExp(
          `outline-color:(?:${t.colors.focus.toLowerCase()}|${rgba(t.colors.focus).replace(/[().]/g, "\\$&")})`,
        ),
      );
    }
  });

  it("a row takes the ring inside its edges; a control outside them", () => {
    expect(render(<Row title="Su cuenta" href="/cuenta" />)).toContain("outline-offset:-6px");
    expect(render(<Check checked={false} onChange={noop} label="Acepto" />)).toContain(
      "outline-offset:2px",
    );
  });

  it("today's IconButton and TextLink are 48 pt or more (§2.1 target.app)", () => {
    expect(
      render(
        <IconButton label="Cerrar" onPress={noop}>
          {null}
        </IconButton>,
      ),
    ).toMatch(new RegExp(`min-width:${t.target.app}px[\\s\\S]*min-height:${t.target.app}px`));
    expect(render(<TextLink href="/ayuda">{say("Ayuda")}</TextLink>)).toContain(
      `min-height:${t.target.app}px`,
    );
  });
});
