/**
 * Render tests of the Carreta phone components (§5.23 and the phone rows of
 * the component map), in light and dark: each state draws what §5 asks, with
 * the colours of the theme and the targets of §2.1. Rendered with
 * react-native-web and react-dom/server, so what is checked is the HTML the
 * web export of the apps serves.
 */

import { createRequire } from "node:module";
import { statusWord } from "@yuntera/core";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", async () => await import("react-native-web"));
vi.mock("react-native-svg", async () => (await import("./testing/stubs")).svg);
vi.mock("expo-router", async () => (await import("./testing/stubs")).router);
vi.mock("react-native-safe-area-context", async () => (await import("./testing/stubs")).safeArea);

const { ThemeProvider } = await import("../theme/provider");
const { theme, themeDark } = await import("../theme/tokens");
const { CarretaButton, buttonColours, buttonHeight, BUTTON_KINDS, CARRETA_BUTTON_SIZES } =
  await import("./button");
const { Tag, StatusTag, CountBadge, TAG_TONES, tagColours, SIGN_OF_TONE } = await import("./tag");
const { Notice, NOTICE_KINDS } = await import("./notice");
const { Price } = await import("./price");
const { CarretaTextField, Check, Choice, PasswordField } = await import("./field");
const { Row, RowList, KeyValue } = await import("./rows");
const { StackHeader, AppBar, TabBar, SegmentedViews, Lockup, appBarLook } = await import("./frame");
const { Wheel, RouteLine, CodeBlock } = await import("./delivery");
const { Icon, ICON_NAMES } = await import("./icon");
const { StateBlock, RefusedScan, PhoneProductCard, Sheet } = await import("./more");
const { textOf } = await import("./style");

const { renderToStaticMarkup } = createRequire(import.meta.url)("react-dom/server") as {
  renderToStaticMarkup: (element: ReactElement) => string;
};

const { StyleSheet: WebSheet } = (await import("react-native-web")) as unknown as {
  StyleSheet: { getSheet: () => { textContent: string } };
};

/**
 * react-native-web writes a StyleSheet's styles as atomic classes; this adds
 * each element's class declarations next to its inline style, so a test can
 * read every size and colour the element gets.
 */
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

type Scheme = "light" | "dark";
const render = (element: ReactElement, scheme: Scheme = "light") =>
  withClassStyles(renderToStaticMarkup(<ThemeProvider scheme={scheme}>{element}</ThemeProvider>));
/** The words of an element, tags left out. */
const words = (html: string) => html.replace(/<[^>]+>/g, "");
/** react-native-web writes colours as rgba(r,g,b,1.00). */
const rgba = (hex: string) => {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(n.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},1.00)`;
};
const themes = { light: theme, dark: themeDark } as const;
const noop = () => {};
/** Words passed as children (a literal would read as raw text to the linter). */
const say = (words: string) => words;

describe.each(["light", "dark"] as const)("in %s", (scheme) => {
  const t = themes[scheme];

  it("Button: every kind takes the colours of §5.1 and is announced as a button", () => {
    for (const kind of BUTTON_KINDS) {
      const html = render(
        <CarretaButton kind={kind}>{say("Guardar el producto")}</CarretaButton>,
        scheme,
      );
      const look = buttonColours(t, kind);
      expect(html).toContain('role="button"');
      if (look.fill !== "transparent")
        expect(html).toContain(`background-color:${rgba(look.fill)}`);
      expect(html).toContain(`color:${rgba(look.label)}`);
      expect(html).toContain("Guardar el producto");
    }
  });

  it("Button: the sizes of §2.5.5 (52, 48, 56, 56, 64), never under 48", () => {
    const heights = Object.fromEntries(CARRETA_BUTTON_SIZES.map((s) => [s, buttonHeight(t, s)]));
    expect(heights).toEqual({ default: 52, sm: 48, lg: 56, driver: 56, driverFixed: 64 });
    for (const size of CARRETA_BUTTON_SIZES) {
      const html = render(
        <CarretaButton kind="primary" size={size}>
          {say("Llegué")}
        </CarretaButton>,
        scheme,
      );
      expect(html).toContain(`min-height:${buttonHeight(t, size)}px`);
    }
    // The driver's fixed action takes the whole width and the 20/24 step.
    const fixed = render(
      <CarretaButton kind="primary" size="driverFixed">
        {say("Entregar")}
      </CarretaButton>,
      scheme,
    );
    expect(fixed).toContain("align-self:stretch");
    expect(fixed).toContain("font-size:20px");
  });

  it("Button: disabled is a band fill, a dashed edge, muted words and aria-disabled", () => {
    const html = render(
      <CarretaButton kind="primary" disabled>
        {say("Enviar")}
      </CarretaButton>,
      scheme,
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain(`background-color:${rgba(t.colors.band)}`);
    expect(html).toContain("border-top-style:dashed");
    expect(html).toContain(`color:${rgba(t.colors.inkMuted)}`);
  });

  it("Button: loading says what is happening, is busy and draws the 2 pt bar", () => {
    const html = render(
      <CarretaButton kind="primary" loading="Agregando…">
        {say("Agregar al carrito")}
      </CarretaButton>,
      scheme,
    );
    expect(html).toContain("Agregando…");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("height:2px");
  });

  it("Button: loading keeps the width (§5.1): the label stays in place, unseen and unheard", () => {
    const resting = render(
      <CarretaButton kind="primary" icon={<Icon name="carrito" size={20} color="#000000" />}>
        {say("Agregar al carrito")}
      </CarretaButton>,
      scheme,
    );
    const busy = render(
      <CarretaButton
        kind="primary"
        loading="Agregando…"
        icon={<Icon name="carrito" size={20} color="#000000" />}
      >
        {say("Agregar al carrito")}
      </CarretaButton>,
      scheme,
    );
    // The element that gives the button its width is the resting label, in
    // the flow, at the same type, while busy too: hidden from sight and from
    // a screen reader.
    const restingLabel = /<div dir="auto"[^>]*>Agregar al carrito<\/div>/.exec(busy)?.[0] ?? "";
    expect(restingLabel).toContain('aria-hidden="true"');
    expect(restingLabel).toContain("opacity:0");
    expect(restingLabel).not.toContain("position:absolute");
    // So is the icon: it keeps its room.
    expect(busy).toMatch(/<div aria-hidden="true"[^>]*opacity:0;[^>]*><svg/);
    // The loading words are drawn over the label, out of the flow.
    expect(busy).toMatch(/position:absolute;[^"]*"><div dir="auto"[^>]*>Agregando…</);
    // The accessible words are the loading words alone.
    const heard = busy.replace(/<[^>]*aria-hidden="true"[^>]*>[^<]*<\/div>/g, "");
    expect(words(heard)).toBe("Agregando…");
    // At rest nothing is hidden and nothing is drawn over the label.
    expect(resting).not.toContain("opacity:0");
    expect(resting).not.toContain("position:absolute");
  });

  it("Button: with href it is a link", () => {
    const html = render(
      <CarretaButton kind="outline" href="/pedidos">
        {say("Ver mis pedidos")}
      </CarretaButton>,
      scheme,
    );
    expect(html).toContain('role="link"');
    expect(html).toContain('href="/pedidos"');
  });

  it("Tag: every tone draws its sign as a shape, so the text is the word alone", () => {
    for (const tone of TAG_TONES) {
      const html = render(<Tag tone={tone}>{say("Por preparar")}</Tag>, scheme);
      const look = tagColours(t, tone);
      expect(html).toContain(`background-color:${rgba(look.fill)}`);
      expect(html).toContain(`color:${rgba(look.text)}`);
      expect(words(html)).toBe("Por preparar");
      if (SIGN_OF_TONE[tone] === null) expect(html).not.toContain('aria-hidden="true"');
      else expect(html).toContain('aria-hidden="true"');
    }
  });

  it("StatusTag: the word and the sign come from core, for the viewer and the language", () => {
    const html = render(
      <StatusTag kind="shipment_status" value="packed" viewer="shopper" locale="es" />,
      scheme,
    );
    expect(words(html)).toBe(
      statusWord("shipment_status", "packed", { viewer: "shopper", locale: "es" }).word,
    );
    const english = render(
      <StatusTag kind="stop_status" value="failed" viewer="driver" locale="en" />,
      scheme,
    );
    expect(words(english)).toBe("Not delivered");
    expect(english).toContain(`background-color:${rgba(t.colors.warning)}`);
    const locked = render(
      <StatusTag
        kind="stop_status"
        value="pending"
        viewer="driver"
        locale="es"
        details={{ pinAttemptsLeft: 0 }}
      />,
      scheme,
    );
    expect(locked).toContain("Código bloqueado");
  });

  it("CountBadge: the number is shown, the label is what is read", () => {
    const html = render(<CountBadge count={3} label="3 pedidos por empacar" />, scheme);
    expect(html).toContain('aria-label="3 pedidos por empacar"');
    expect(html).toContain(">3<");
    expect(html).toContain(`background-color:${rgba(t.colors.primary)}`);
  });

  it("Notice: every kind, errors interrupt and the rest wait", () => {
    for (const kind of NOTICE_KINDS) {
      const html = render(
        <Notice kind={kind} title="Guardamos el cambio" testID={`n-${kind}`}>
          {say("Puede seguir con el siguiente producto.")}
        </Notice>,
        scheme,
      );
      expect(html).toContain(`role="${kind === "err" ? "alert" : "status"}"`);
      expect(html).toContain(`data-testid="n-${kind}"`);
      expect(html).toContain("Guardamos el cambio");
    }
    expect(render(<Notice kind="warn">{say("Falta un dato.")}</Notice>, scheme)).toContain(
      `background-color:${rgba(t.colors.warning)}`,
    );
    expect(render(<Notice kind="err">{say("No se pudo.")}</Notice>, scheme)).toContain(
      `border-top-color:${rgba(t.colors.danger)}`,
    );
    expect(
      render(
        <Notice kind="info" announce="none">
          {say("Así funciona.")}
        </Notice>,
        scheme,
      ),
    ).not.toContain("role=");
  });

  it("Price: core's characters, Epilogue, and a regular price named in words", () => {
    const html = render(
      <Price
        amountMinor={1_950_000}
        locale="es"
        size="xl"
        regular={{ amountMinor: 2_400_000, label: "Precio regular:" }}
      />,
      scheme,
    );
    expect(html).toContain("₡19 500");
    expect(html).toContain('aria-label="Precio regular: ₡24 000"');
    expect(html).toContain("line-through");
    expect(html).toContain("font-family:Epilogue");
    expect(html).toContain("font-size:32px");
    // No regular price when it is not higher.
    expect(
      render(
        <Price
          amountMinor={500}
          locale="en"
          regular={{ amountMinor: 500, label: "Regular price:" }}
        />,
        scheme,
      ),
    ).not.toContain("line-through");
  });

  it("TextField: the label above, the error above the input, 52 pt, 3 pt rojo edge", () => {
    const html = render(
      <CarretaTextField
        label="Teléfono"
        hint="Ocho números"
        error="Escriba los ocho números"
        testID="phone"
        defaultValue="8888"
      />,
      scheme,
    );
    expect(html.indexOf("Teléfono")).toBeLessThan(html.indexOf("Escriba los ocho números"));
    expect(html.indexOf("Escriba los ocho números")).toBeLessThan(html.indexOf("<input"));
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("min-height:52px");
    expect(html).toContain("border-top-width:3px");
    expect(html).toContain(`border-top-color:${rgba(t.colors.danger)}`);
    expect(html).toContain('value="8888"');
    const off = render(<CarretaTextField label="Cédula" editable={false} />, scheme);
    expect(off).toContain("border-top-style:dashed");
    expect(off).toContain(`background-color:${rgba(t.colors.band)}`);
    const optional = render(<CarretaTextField label="Señas" optionalMark="(opcional)" />, scheme);
    expect(optional).toContain(" (opcional)");
  });

  it("PasswordField: hidden at first, «Mostrar» with aria-pressed", () => {
    const html = render(
      <PasswordField label="Contraseña" showLabel="Mostrar" hideLabel="Ocultar" />,
      scheme,
    );
    expect(html).toContain('type="password"');
    expect(html).toContain("Mostrar");
    expect(html).toContain('aria-pressed="false"');
    // §5.34: an outline button, as on the web (a 2 pt ink edge).
    // §5.34: an outline button, as on the web.
    expect(html).toMatch(/aria-pressed="false"[^>]*data-kind="outline"/);
  });

  it("CarretaTextField step codeEntry: Fira 700 32/40 for the 6-digit code (§5.34)", () => {
    const html = render(<CarretaTextField label="Código" step="codeEntry" />, scheme);
    expect(html).toContain("font-size:32px");
    expect(html).toContain("line-height:40px");
    expect(html).toContain("font-weight:700");
    expect(render(<CarretaTextField label="Nombre" />, scheme)).not.toContain("font-size:32px");
  });

  it("Check and Choice: 48 pt rows, on = primary fill, disabled dashed", () => {
    const on = render(<Check checked onChange={noop} label="Acepto los términos" />, scheme);
    expect(on).toContain('role="checkbox"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain("min-height:48px");
    expect(on).toContain(`background-color:${rgba(t.colors.primary)}`);
    const off = render(<Check checked={false} onChange={noop} label="Recibir ofertas" />, scheme);
    expect(off).toContain('aria-checked="false"');
    const radio = render(
      <Check type="radio" checked onChange={noop} label="San Pedro" count="12" />,
      scheme,
    );
    expect(radio).toContain('role="radio"');
    expect(radio).toContain("12");
    const disabled = render(
      <Check checked={false} disabled onChange={noop} label="Agotado" />,
      scheme,
    );
    expect(disabled).toContain("border-top-style:dashed");
    const choice = render(
      <Choice selected onSelect={noop} title="Pago contra entrega" sentence="Paga al recibir." />,
      scheme,
    );
    expect(choice).toContain('role="radio"');
    expect(choice).toContain("border-top-width:3px");
    expect(choice).toContain(`border-top-color:${rgba(t.colors.primary)}`);
  });

  it("Row and RowList: 56 pt rows, a link or a button, a row with neither only shows", () => {
    const html = render(
      <RowList
        label="Pedidos"
        items={[
          { key: "a", title: "Pedido YT-000001", subtitle: "Por preparar", href: "/pedidos/1" },
          { key: "b", title: "Cuenta", onPress: noop, testID: "row-b" },
          { key: "c", title: "Total", emphasis: "term" },
        ]}
      />,
      scheme,
    );
    expect(html).toContain('role="list"');
    expect(html.match(/role="listitem"/g)).toHaveLength(3);
    expect(html).toContain('role="link"');
    expect(html).toContain('role="button"');
    expect(html).toContain('data-testid="row-b"');
    expect(html.match(/min-height:56px/g)?.length).toBeGreaterThanOrEqual(3);
    expect(html).toContain(`border-bottom-color:${rgba(t.colors.rule)}`);
    const shows = render(<Row title="Envío" />, scheme);
    expect(shows).not.toContain("role=");
  });

  it("KeyValue: the term, the count in Epilogue, the hint", () => {
    const html = render(
      <KeyValue term="Por empacar" value={12} hint="Antes de las 2 p. m." />,
      scheme,
    );
    expect(html).toContain("font-family:Epilogue");
    expect(html).toContain("font-size:34px");
    expect(html).toContain("Antes de las 2 p. m.");
  });

  it("StackHeader: back with its word on iOS, an arrow named «Volver a …» on Android", () => {
    const ios = render(
      <StackHeader
        title="Audio y audífonos"
        platform="ios"
        back={{ label: "Inicio", accessibilityLabel: "Volver a Inicio", onPress: noop }}
        action={{ label: "Filtrar", onPress: noop }}
      />,
      scheme,
    );
    expect(ios).toContain(">Inicio<");
    expect(ios).toContain('role="heading"');
    expect(ios).toContain("text-align:center");
    expect(ios).toContain("Filtrar");
    expect(ios).toContain("min-height:48px");
    const android = render(
      <StackHeader
        title="Parada 3"
        platform="android"
        back={{ label: "Ruta", accessibilityLabel: "Volver a Ruta", onPress: noop }}
      />,
      scheme,
    );
    expect(android).toContain('aria-label="Volver a Ruta"');
    expect(android).not.toContain(">Ruta<");
    expect(android).toContain("text-align:left");
  });

  it("AppBar: the identity colour of each app, bodega with its 3 pt ink rule", () => {
    for (const app of ["seller", "driver", "warehouse"] as const) {
      const html = render(<AppBar app={app} title="Pedidos" />, scheme);
      expect(html).toContain(`background-color:${rgba(appBarLook(t, app).fill)}`);
      expect(html).toContain('role="heading"');
      expect(html).toContain("padding-top:47px");
    }
    expect(render(<AppBar app="warehouse" title="Bodega" />, scheme)).toContain(
      "border-bottom-width:3px",
    );
  });

  it("TabBar: tabs with one word, the current one selected, the badge in the name", () => {
    const html = render(
      <TabBar
        label="Secciones"
        items={[
          { key: "i", label: "Inicio", icon: "inicio", current: true, onPress: noop },
          {
            key: "c",
            label: "Carrito",
            icon: "carrito",
            current: false,
            onPress: noop,
            badge: { count: 3, label: "3 productos" },
            testID: "tab-cart",
          },
        ]}
      />,
      scheme,
    );
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-label="Carrito, 3 productos"');
    expect(html).toContain('data-testid="tab-cart"');
    expect(html).toContain("min-height:56px");
    expect(html).toContain(`border-top-color:${rgba(t.colors.ink)}`);
  });

  it("SegmentedViews: 48 pt views in one group, the current one on primary; 2 to 4 only", () => {
    const html = render(
      <SegmentedViews
        label="Vistas"
        items={[
          { key: "a", label: "En su bodega", current: true, onPress: noop },
          { key: "b", label: "Envíos", current: false, onPress: noop },
        ]}
      />,
      scheme,
    );
    expect(html).toContain("flex-wrap:wrap");
    expect(html).toContain("min-height:48px");
    expect(html).toContain(`background-color:${rgba(t.colors.primary)}`);
    expect(() =>
      render(
        <SegmentedViews
          label="x"
          items={[{ key: "a", label: "a", current: true, onPress: noop }]}
        />,
        scheme,
      ),
    ).toThrow(RangeError);
  });

  it("Lockup: the mark and the words, one name for a screen reader, 48 pt", () => {
    const html = render(
      <Lockup wordmark="yuntera" descriptor="vende" label="Yuntera Vende, inicio" href="/" />,
      scheme,
    );
    expect(html).toContain('aria-label="Yuntera Vende, inicio"');
    expect(html).toContain("min-height:48px");
  });

  it("Wheel, RouteLine and CodeBlock: the brand colour, the wheel only on «now»", () => {
    const wheel = render(<Wheel size={48} painted={false} label={null} />, scheme);
    expect(wheel).toContain('aria-hidden="true"');
    expect(wheel).not.toContain(t.colors.brand);
    expect(render(<Wheel size={32} painted label="Aquí va su pedido" />, scheme)).toContain(
      t.colors.brand,
    );
    const line = render(
      <RouteLine
        form="track"
        label="Dónde va su pedido"
        wheelLabel="Aquí va su pedido"
        stations={[
          {
            key: "1",
            label: "Pedido confirmado",
            position: "done",
            stepLabel: "Paso 1 de 3: ",
            positionWord: "Hecho",
          },
          {
            key: "2",
            label: "En camino",
            position: "now",
            stepLabel: "Paso 2 de 3: ",
            positionWord: "Ahora",
          },
          {
            key: "3",
            label: "Entregado",
            position: "todo",
            stepLabel: "Paso 3 de 3: ",
            positionWord: "Falta",
          },
        ]}
      />,
      scheme,
    );
    expect(line).toContain('aria-label="Dónde va su pedido"');
    expect(line).toContain('aria-current="step"');
    expect(line).toContain('aria-label="Aquí va su pedido"');
    expect(line).toContain("Paso 2 de 3: ");
    const steps = render(
      <RouteLine
        form="steps"
        label="Pasos del pago"
        wheelLabel="Aquí va su pedido"
        stations={[
          { key: "1", label: "Dirección", position: "done", stepLabel: "Paso 1 de 2: " },
          { key: "2", label: "Pago", position: "now", stepLabel: "Paso 2 de 2: " },
        ]}
      />,
      scheme,
    );
    expect(steps).not.toContain("Aquí va su pedido");
    const code = render(
      <CodeBlock
        code="000000"
        title="Su código de entrega"
        sentence="Dígaselo a quien le entregue."
      />,
      scheme,
    );
    expect(code).toContain(`background-color:${rgba(t.colors.brand)}`);
    expect(code).toContain("font-size:60px");
  });

  it("Icon: all 39 drawings of §12, hidden, in the colour asked", () => {
    expect(ICON_NAMES).toHaveLength(39);
    for (const name of ICON_NAMES) {
      const html = render(<Icon name={name} />, scheme);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain(`stroke="${t.colors.ink}"`);
    }
  });

  it("StateBlock, RefusedScan, the product card and the sheet", () => {
    const empty = render(
      <StateBlock picture="delivery" title="Todavía no tiene pedidos.">
        {say("Aquí aparecerán.")}
      </StateBlock>,
      scheme,
    );
    expect(empty).toContain('role="heading"');
    expect(render(<StateBlock picture="error" title="No pudimos cargar" />, scheme)).not.toContain(
      t.colors.brand,
    );
    const refused = render(
      <RefusedScan
        title="Este paquete no va en esta ruta"
        sentence="Déjelo en el estante de devoluciones."
        actionLabel="Entendido, vuelvo a leer"
        onAction={noop}
      />,
      scheme,
    );
    expect(refused).toContain('role="alert"');
    expect(refused).toContain(`background-color:${rgba(t.colors.danger)}`);
    expect(refused).toContain("min-height:56px");
    const card = render(
      <PhoneProductCard
        href="/p/uno"
        name="Taza de barro"
        image={null}
        amountMinor={850_000}
        locale="es"
        delivery="Entregado por Yuntera"
      />,
      scheme,
    );
    expect(card).toContain('role="link"');
    expect(card).toContain("₡8 500");
    expect(card).toContain(`color:${rgba(t.colors.brand)}`);
    const closed = render(
      <Sheet open={false} onClose={noop} title="Filtros" closeLabel="Cerrar">
        {say("x")}
      </Sheet>,
      scheme,
    );
    expect(closed).not.toContain("Filtros");
  });
});

describe("type and targets", () => {
  it("textOf keeps the step's size and line and refuses a weight the face does not have", () => {
    expect(textOf(theme, "label", "700")).toMatchObject({
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "700",
    });
    expect(() => textOf(theme, "price", "400")).toThrow(RangeError);
    expect(() => textOf(theme, "body", "800")).toThrow(RangeError);
  });

  it("nothing a finger hits is under 48", () => {
    for (const size of CARRETA_BUTTON_SIZES)
      expect(buttonHeight(theme, size)).toBeGreaterThanOrEqual(48);
  });
});
