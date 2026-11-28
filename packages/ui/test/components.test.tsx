/**
 * The API-first contract of the Carreta components (step 2a): each renders
 * the right element, role, accessible name and state attributes, shows only
 * the words it is given, and passes `id`, `data-testid` and `aria-*` to its
 * root. The look (and a render test per state of §5) comes with the ui
 * owner's fill; these tests must keep passing through it.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ArrivalDate,
  Breadcrumbs,
  CARRETA_BUTTON_SIZES,
  CarretaButton,
  CarretaPrice,
  Check,
  Choice,
  CodeBlock,
  CountBadge,
  carretaButtonClass,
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
  HistoryList,
  ICON_NAMES,
  Icon,
  KeyValue,
  Lockup,
  Monogram,
  NOTICE_KINDS,
  Notice,
  PageHead,
  Pager,
  ProductCard,
  QuantityStepper,
  QueueItem,
  RefusedScan,
  RouteLine,
  Rows,
  ScanField,
  SellerBlock,
  ShopFace,
  SkipLink,
  StateBlock,
  StatusTag,
  TAG_TONES,
  TabsRow,
  Tag,
  TaskRow,
  UploadSlot,
  VariantChoice,
  Wheel,
} from "../src/index";

const html = renderToStaticMarkup;
const ROOT = { id: "x-id", "data-testid": "x-test", "aria-describedby": "x-desc" } as const;

/** The root element's opening tag carries the three pass-through attributes. */
function expectRoot(markup: string) {
  const open = markup.slice(0, markup.indexOf(">") + 1);
  expect(open).toContain('id="x-id"');
  expect(open).toContain('data-testid="x-test"');
  expect(open).toContain('aria-describedby="x-desc"');
}

describe("Tag and StatusTag (§4.3, §5.3)", () => {
  it.each(TAG_TONES)("tone %s: a span with the word and the tone", (tone) => {
    const out = html(
      <Tag tone={tone} {...ROOT}>
        Palabra
      </Tag>,
    );
    expect(out.startsWith("<span")).toBe(true);
    expect(out).toContain(`data-tone="${tone}"`);
    expect(out).toContain("<span>Palabra</span>");
    expectRoot(out);
  });

  it("a stamp is the fine step at 600 (§5.3), with one weight and one size", () => {
    const classes = (html(<Tag tone="ok">Listo</Tag>).match(/class="([^"]*)"/)?.[1] ?? "").split(
      " ",
    );
    expect(classes).toContain("text-[13px]/[18px]");
    expect(classes).toContain("font-semibold");
    expect(classes).not.toContain("font-normal");
    expect(html(<ArrivalDate form="stamp">Llega antes</ArrivalDate>)).not.toContain("font-normal");
  });

  it("title and role reach the root (kept by the Badge adapter)", () => {
    const out = html(
      <Tag tone="half" title="Desde ayer" role="status">
        En camino
      </Tag>,
    );
    expect(out.slice(0, out.indexOf(">"))).toContain('title="Desde ayer"');
    expect(out.slice(0, out.indexOf(">"))).toContain('role="status"');
  });

  it("the sign is hidden from assistive technology; plain, brand and discount have none", () => {
    expect(html(<Tag tone="half">En camino</Tag>)).toContain('aria-hidden="true"');
    expect(html(<Tag tone="plain">Hecho en Costa Rica</Tag>)).not.toContain("aria-hidden");
  });

  it("StatusTag reads the sign and the word from packages/core, by viewer and language", () => {
    const seller = html(
      <StatusTag kind="order_status" value="confirmed" viewer="seller" locale="es" {...ROOT} />,
    );
    expect(seller).toContain("Por preparar");
    expect(seller).toContain('data-tone="notYet"');
    expectRoot(seller);
    const shopper = html(
      <StatusTag kind="order_status" value="confirmed" viewer="shopper" locale="en" />,
    );
    expect(shopper).toContain("Order confirmed");
    expect(shopper).toContain('data-tone="done"');
    const rescheduled = html(
      <StatusTag
        kind="shipment_status"
        value="delivery_failed"
        viewer="staff"
        locale="es"
        details={{ attemptCount: 0 }}
      />,
    );
    expect(rescheduled).toContain("Reprogramado");
  });

  it("CountBadge shows the number and reads its words", () => {
    const out = html(<CountBadge count={3} label="3 productos en el carrito" {...ROOT} />);
    expect(out).toContain('<span aria-hidden="true">3</span>');
    expect(out).toContain('<span class="sr-only">3 productos en el carrito</span>');
    expectRoot(out);
  });
});

describe("Notice and ErrorSummary (§5.4, §5.26)", () => {
  it.each(NOTICE_KINDS)("kind %s", (kind) => {
    const out = html(
      <Notice kind={kind} title="Lo que pasó" {...ROOT}>
        Lo que puede hacer.
      </Notice>,
    );
    expect(out).toContain(`data-kind="${kind}"`);
    expect(out).toContain(kind === "err" ? 'role="alert"' : 'role="status"');
    expect(out).toContain("Lo que pasó");
    expect(out).toContain("Lo que puede hacer.");
    expectRoot(out);
  });

  it("announce none drops the role; tabIndex -1 lets focus move to it", () => {
    const out = html(<Notice kind="warn" title="Pague" announce="none" tabIndex={-1} />);
    expect(out).not.toContain("role=");
    expect(out).toContain('tabindex="-1"');
  });

  it("the error summary links each field by id", () => {
    const out = html(
      <ErrorSummary
        title="Revise 2 datos para continuar"
        errors={[
          { fieldId: "correo", message: "Escriba su correo." },
          { fieldId: "telefono", message: "Escriba 8 números." },
        ]}
        {...ROOT}
      />,
    );
    expect(out).toContain('role="alert"');
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('href="#correo"');
    expect(out).toContain('href="#telefono"');
    expect(out).toContain("<h2");
    expectRoot(out);
  });
});

describe("CarretaButton (§5.1)", () => {
  it("is a button of type button by default, with its kind", () => {
    const out = html(
      <CarretaButton kind="outline" data-testid="x-test" id="x-id" aria-describedby="x-desc">
        Volver
      </CarretaButton>,
    );
    expect(out.startsWith('<button type="button"')).toBe(true);
    expect(out).toContain('data-kind="outline"');
    expectRoot(out);
  });

  it("loading says what is happening and sets aria-busy", () => {
    const out = html(
      <CarretaButton kind="primary" type="submit" loading="Agregando…">
        Agregar al carrito
      </CarretaButton>,
    );
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain("Agregando…");
    expect(out).not.toContain("Agregar al carrito");
  });

  it("has the four sizes of §5.1: 48, 44, and 56 and 64 for the web field app", () => {
    const of = (size: "default" | "sm" | "lg" | "xl") =>
      html(
        <CarretaButton kind="primary" size={size}>
          Entregar
        </CarretaButton>,
      );
    expect(CARRETA_BUTTON_SIZES).toEqual(["default", "sm", "lg", "xl"]);
    expect(of("default")).toContain("min-h-12 ");
    expect(of("default")).toContain("text-[16px]/[20px]");
    expect(of("sm")).toContain("min-h-11 ");
    expect(of("sm")).toContain("text-[15px]/[20px]");
    expect(of("lg")).toContain("min-h-14 ");
    expect(of("lg")).toContain("text-[17px]/[22px]");
    expect(of("xl")).toContain("min-h-16 w-full");
    expect(of("xl")).toContain("text-[20px]/[24px]");
    expect(of("xl")).toContain('data-size="xl"');
    // one font size per button: the size's step, never two competing ones
    for (const size of CARRETA_BUTTON_SIZES) {
      const classes = carretaButtonClass({ kind: "outline", size });
      expect(classes.match(/(^| )text-\[\d+px\]/g)?.length, size).toBe(1);
    }
  });

  it("disabled and aria-disabled pass through", () => {
    expect(
      html(
        <CarretaButton kind="primary" disabled>
          Pagar
        </CarretaButton>,
      ),
    ).toContain('disabled=""');
    expect(
      html(
        <CarretaButton kind="primary" aria-disabled="true">
          Pagar
        </CarretaButton>,
      ),
    ).toContain('aria-disabled="true"');
  });
});

describe("Fields (§5.2, §5.24, §10)", () => {
  it("FieldInput: label for the id, hint and error described, error above the input, aria-invalid", () => {
    const out = html(
      <FieldInput
        id="correo"
        name="correo"
        label="Correo"
        hint="Le escribimos aquí"
        error="Escriba un correo como nombre@ejemplo.com."
        defaultValue="maria@"
        data-testid="email"
      />,
    );
    expect(out).toContain('<label for="correo"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="correo-error correo-hint"');
    expect(out.indexOf("correo-error")).toBeLessThan(out.indexOf("<input"));
    expect(out).toContain('value="maria@"');
    expect(out).toContain('data-testid="email"');
    expect(out).toContain('required=""');
  });

  it("optionalMark shows its words and makes the field optional", () => {
    const out = html(<FieldInput id="t" name="t" label="Teléfono" optionalMark="(opcional)" />);
    expect(out).toContain("(opcional)");
    expect(out).not.toContain("required");
  });

  it("FieldSelect and FieldTextArea", () => {
    expect(
      html(
        <FieldSelect id="d" name="d" label="Distrito">
          <option value="1">San Pedro</option>
        </FieldSelect>,
      ),
    ).toContain('<select id="d"');
    expect(html(<FieldTextArea id="s" name="s" label="Señas" />)).toContain('<textarea id="s"');
  });

  it("the read-only look needs the readonly attribute: a select or a disabled input keeps its edge", () => {
    const input = html(<FieldInput id="a" name="a" label="A" />).replaceAll("&amp;", "&");
    const classes = input.match(/<input[^>]*class="([^"]*)"/)?.[1]?.split(" ") ?? [];
    // `read-only:` would also match every <select> and every disabled input (§5.2)
    expect(classes.filter((c) => c.startsWith("read-only:"))).toEqual([]);
    expect(classes).toContain("[&[readonly]]:bg-(--yt-band)");
    expect(classes).toContain("[&[readonly]]:border-(--yt-band)");
    expect(classes).toContain("disabled:border-dashed");
    const select = html(
      <FieldSelect id="d" name="d" label="Distrito">
        <option value="1">Uno</option>
      </FieldSelect>,
    );
    expect(select).toContain("border-(--yt-edge)");
    expect(select).not.toMatch(/read-only:/);
  });

  it("Check can be a plain radio row (§5.2 .check.radio) with a name, a value and a count", () => {
    const radio = html(
      <Check
        type="radio"
        id="orden-precio"
        name="orden"
        value="precio"
        label="Precio: menor a mayor"
        count="12"
        data-testid="sort-price"
      />,
    );
    expect(radio).toContain('type="radio"');
    expect(radio).toContain('name="orden"');
    expect(radio).toContain('value="precio"');
    expect(radio).toContain('data-type="radio"');
    expect(radio).toContain("rounded-(--yt-radius-round)");
    expect(radio).toContain('<label for="orden-precio"');
    expect(radio).toContain(">12<");
    expect(radio).not.toContain(" checked=");
    expect(radio).toMatch(/<input[^>]*data-testid="sort-price"/);
  });

  it("ScanField: the label names the input; no root id replaces it", () => {
    const scan = html(
      <ScanField
        inputId="scan"
        name="codigo"
        label="Escanee"
        buttonLabel="Buscar"
        data-testid="scan-root"
        {...({ id: "wrap" } as object)}
      />,
    );
    expect(scan).toContain('<label for="scan"');
    expect(scan).toContain('<input id="scan"');
    expect(scan).not.toContain('"wrap"');
    expect(scan.slice(0, scan.indexOf(">"))).toContain('data-testid="scan-root"');
  });

  it("Check starts unticked; Choice is a radio with its title", () => {
    const check = html(<Check id="c" name="promos" label="Ofertas por correo" />);
    expect(check).toContain('type="checkbox"');
    expect(check).not.toContain(" checked=");
    const choice = html(
      <Choice id="r1" name="pago" value="sinpe" title="SINPE Móvil" sentence="Paga al instante." />,
    );
    expect(choice).toContain('type="radio"');
    expect(choice).toContain("SINPE Móvil");
  });

  it("Fieldset has its legend; ScanField submits with Enter as search", () => {
    expect(
      html(
        <Fieldset legend="Entrega" {...ROOT}>
          x
        </Fieldset>,
      ),
    ).toContain("<legend");
    const scan = html(
      <ScanField
        inputId="codigo"
        name="codigo"
        label="Escanee o escriba cualquier código"
        buttonLabel="Buscar"
        inputTestId="scan"
        {...ROOT}
      />,
    );
    expect(scan).toContain('enterKeyHint="search"');
    expect(scan).toContain('type="submit"');
    expect(scan).toContain('data-testid="scan"');
  });
});

describe("Our own delivery (§4.1, §4.2, §4.5, §5.5, §5.6)", () => {
  it("Wheel: named image, or hidden when the words beside it say it", () => {
    const named = html(<Wheel size={32} painted label="Aquí va su pedido" {...ROOT} />);
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="Aquí va su pedido"');
    expect(html(<Wheel size={48} painted={false} label={null} />)).toContain('aria-hidden="true"');
  });

  it("DeliveryStrip: the sentence and a zone link", () => {
    const out = html(
      <DeliveryStrip
        order="Pida hoy antes de las 2 p. m."
        arrival="y le llega mañana, en el GAM."
        ownDrivers="Con nuestros propios repartidores."
        zoneLink={{ href: "/zona", label: "Cambiar zona" }}
        wheelLabel={null}
        {...ROOT}
      />,
    );
    expect(out.startsWith("<section")).toBe(true);
    expect(out).toContain("<strong");
    expect(out).toContain('href="/zona"');
    expectRoot(out);
  });

  it("ArrivalDate and CodeBlock", () => {
    expect(html(<ArrivalDate form="line">llega el viernes 27</ArrivalDate>)).toContain(
      "llega el viernes 27",
    );
    const code = html(
      <CodeBlock code="0000" title="Su código de entrega" sentence="Una frase." {...ROOT} />,
    );
    expect(code).toContain('translate="no"');
    expectRoot(code);
  });

  it("RouteLine: an ordered list with the current station marked", () => {
    const out = html(
      <RouteLine
        form="track"
        label="Dónde va su pedido"
        wheelLabel="Aquí va su pedido"
        stations={[
          {
            key: "a",
            label: "Confirmado",
            position: "done",
            positionWord: "Hecho",
            stepLabel: "Paso 1 de 3: ",
          },
          {
            key: "b",
            label: "En camino",
            position: "now",
            positionWord: "Ahora",
            stepLabel: "Paso 2 de 3: ",
          },
          {
            key: "c",
            label: "Entregado",
            position: "todo",
            positionWord: "Falta",
            stepLabel: "Paso 3 de 3: ",
          },
        ]}
        {...ROOT}
      />,
    );
    expect(out.startsWith("<ol")).toBe(true);
    expect(out).toContain('aria-label="Dónde va su pedido"');
    expect(out).toContain('aria-current="step"');
    expect(out).toContain('aria-label="Aquí va su pedido"');
    expect(out).toContain("Falta");
    expect(out).toContain('<span class="sr-only">Paso 3 de 3: </span>');
    expectRoot(out);
    const steps = html(
      <RouteLine
        form="steps"
        label="Pasos"
        wheelLabel="no se dibuja"
        stations={[
          {
            key: "1",
            label: "Entrega",
            position: "done",
            positionWord: "Hecho",
            stepLabel: "Paso 1 de 2: ",
          },
          {
            key: "2",
            label: "Pago",
            position: "now",
            positionWord: "Ahora",
            stepLabel: "Paso 2 de 2: ",
          },
        ]}
      />,
    );
    expect(steps).not.toContain("no se dibuja");
    // §4.5 `.linea.pasos`: the position word is drawn and every station says its place.
    expect(steps).toContain("Ahora");
    expect(steps).toContain("Hecho");
    expect(steps).toContain('<span class="sr-only">Paso 1 de 2: </span>');
    expect(steps).toContain('<span class="sr-only">Paso 2 de 2: </span>');
    expect(steps.indexOf("Paso 2 de 2: ")).toBeLessThan(steps.indexOf("Ahora"));
  });
});

describe("Money (§5.12)", () => {
  it("writes the amount with core formatPrice; the regular price has its words", () => {
    const out = html(
      <CarretaPrice
        amountMinor={1600000}
        locale="es"
        size="xl"
        regular={{ amountMinor: 1950000, label: "Precio regular:" }}
        {...ROOT}
      />,
    );
    expect(out).toContain("₡16\u202F000");
    expect(out).toContain("<s>₡19\u202F500</s>");
    expect(out).toContain("Precio regular:");
    expectRoot(out);
  });
});

describe("Sellers as people (§4.4, §5.8)", () => {
  it("SellerBlock links the name; Monogram is decorative; ShopFace has the H1", () => {
    const block = html(
      <SellerBlock
        name="Café Ejemplo"
        href="/tienda/cafe-ejemplo"
        trade="Café de altura"
        lead="Vendido por"
        {...ROOT}
      />,
    );
    expect(block).toContain('href="/tienda/cafe-ejemplo"');
    expect(block).toContain("Vendido por");
    expectRoot(block);
    expect(html(<Monogram name="café" />)).toContain(">C<");
    expect(html(<ShopFace name="Café Ejemplo" trade="Café de altura" />)).toContain("<h1");
  });
});

describe("Shop pieces (§5.7, §5.9, §5.33)", () => {
  it("ProductCard: one link, the price, the delivery words", () => {
    const out = html(
      <ProductCard
        href="/p/cafe"
        name="Café molido 340 g"
        image={<span>foto</span>}
        amountMinor={450000}
        locale="es"
        delivery={{ form: "delivered", text: "Entregado por Yuntera" }}
        {...ROOT}
      />,
    );
    expect(out.match(/<a /g)?.length).toBe(1);
    expect(out).toContain("₡4\u202F500");
    const rated = html(
      <ProductCard
        href="/p/cafe"
        name="Café"
        image={<span>foto</span>}
        amountMinor={450000}
        locale="es"
        rating={{ score: 4.5, value: "4,5 de 5", count: "(12 reseñas)" }}
      />,
    );
    // §5.7: decorative stars (hidden from assistive technology and under 900 px), the words written
    expect(rated).toMatch(/<svg viewBox="0 0 74 14"[^>]*aria-hidden="true"/);
    expect(rated).toContain('data-score="4.5"');
    expect(rated).toContain("hidden shrink-0");
    expect(rated).toContain("min-[900px]:inline-block");
    expect(rated).toContain('width="66.6"');
    expect(rated).toContain("4,5 de 5");
    expect(rated).toContain("(12 reseñas)");
    expect(out).toContain("Entregado por Yuntera");
    expectRoot(out);
  });

  it("QuantityStepper: two submit buttons with names; − disabled at 1", () => {
    const out = html(
      <QuantityStepper
        name="cantidad"
        value={1}
        max={5}
        decreaseLabel="Quitar uno"
        increaseLabel="Agregar uno"
        valueLabel="Cantidad"
        {...ROOT}
      />,
    );
    expect(out).toContain('aria-label="Quitar uno"');
    expect(out).toContain('value="0" aria-label="Quitar uno" disabled=""');
    expect(out).toContain('value="2" aria-label="Agregar uno"');
    expect(out).toContain("<output");
    expectRoot(out);
  });

  it("VariantChoice: links, the current one marked", () => {
    const out = html(
      <VariantChoice
        legend="Elija el color"
        options={[
          { key: "a", href: "?variante=a", name: "Negro", sentence: "₡19 500", current: true },
          { key: "b", href: "?variante=b", name: "Rojo", sentence: "₡19 500", current: false },
        ]}
        {...ROOT}
      />,
    );
    expect(out).toContain('aria-current="true"');
    expect(out).toContain('aria-label="Elija el color"');
  });
});

describe("Structure (§5.10, §5.11, §5.15–5.17, §5.20–5.22, §5.29, §11)", () => {
  it("PageHead: one h1 at the level's step", () => {
    const out = html(<PageHead title="Pedidos" level="tool" {...ROOT} />);
    expect(out).toContain("<h1");
    expectRoot(out);
  });

  it("Rows and Facts are definition lists", () => {
    const items = [{ key: "p", term: "Peso", value: "340 g" }];
    expect(html(<Rows items={items} {...ROOT} />).startsWith("<dl")).toBe(true);
    expect(html(<Facts items={items} />)).toContain("<dl");
  });

  it("TabsRow marks the current view with aria-current", () => {
    const out = html(
      <TabsRow
        label="Vistas"
        items={[
          { key: "a", href: "?v=a", label: "Por preparar", count: "(3)", current: true },
          { key: "b", href: "?v=b", label: "Todos", current: false },
        ]}
        {...ROOT}
      />,
    );
    expect(out).toContain('aria-current="page"');
    expect(out).toContain('aria-label="Vistas"');
  });

  it("Breadcrumbs: the last item is the current page, as text", () => {
    const out = html(
      <Breadcrumbs
        label="Está en"
        items={[
          { key: "a", label: "Inicio", href: "/" },
          { key: "b", label: "Café" },
        ]}
      />,
    );
    expect(out).toContain('aria-current="page"');
    expect(out.match(/<a /g)?.length).toBe(1);
  });

  it("Disclosure is a details with a summary", () => {
    const out = html(
      <Disclosure summary="Cambiar" {...ROOT}>
        x
      </Disclosure>,
    );
    expect(out.startsWith("<details")).toBe(true);
    expect(out).toContain("<summary");
  });

  it("Pager: Anterior disabled on page 1, Siguiente a link", () => {
    const out = html(
      <Pager
        label="Páginas"
        summary="Mostrando 1–7 de 214 pedidos. Página 1 de 31."
        previous={{ href: null, label: "Anterior" }}
        next={{ href: "?pagina=2", label: "Siguiente" }}
        {...ROOT}
      />,
    );
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('href="?pagina=2"');
    expect(out.startsWith("<nav")).toBe(true);
  });

  it("DetailLayout, DangerZone, HistoryList, QueueItem", () => {
    expect(html(<DetailLayout main="m" side="s" {...ROOT} />)).toContain("<aside");
    expect(
      html(
        <DangerZone title="Cancelar" sentence="No se puede deshacer.">
          b
        </DangerZone>,
      ),
    ).toContain("<h2");
    expect(
      html(
        <HistoryList
          title="Historial"
          items={[{ key: "1", sentence: "Algo pasó.", when: "hoy" }]}
        />,
      ),
    ).toContain("<ol");
    expect(
      html(
        <QueueItem thumbnail="t" kind="Devolución" reason="Llegó roto" context="c" actions="a" />,
      ),
    ).toContain("<article");
  });

  it("TaskRow: a zero count collapses to one line with no link", () => {
    const zero = html(
      <TaskRow
        name="Por preparar"
        count={0}
        link={{ href: "/pedidos", label: "Ver" }}
        zeroText="No hay nada que preparar."
        {...ROOT}
      />,
    );
    expect(zero).not.toContain("<a ");
    expect(zero).toContain("No hay nada que preparar.");
    expectRoot(zero);
    const some = html(
      <TaskRow
        name="Por preparar"
        count={4}
        link={{ href: "/pedidos", label: "Ver los pedidos" }}
        urgent="Urgente"
        zeroText="-"
      />,
    );
    expect(some).toContain('href="/pedidos"');
    expect(some).toContain('data-tone="warn"');
  });

  it("KeyValue, StateBlock, SkipLink, Lockup", () => {
    expectRoot(html(<KeyValue term="Ventas" value="₡1" {...ROOT} />));
    const error = html(<StateBlock picture="error" title="No encontramos la página" {...ROOT} />);
    expect(error).toContain("<h2");
    expect(error).not.toContain("data-wheel");
    expect(html(<StateBlock picture="delivery" title="Todavía no tiene pedidos." />)).toContain(
      'data-wheel="unpainted"',
    );
    expect(html(<SkipLink href="#contenido" label="Saltar al contenido" />)).toContain(
      'href="#contenido"',
    );
    const lockup = html(
      <Lockup wordmark="yuntera" descriptor="vende" href="/" label="yuntera vende, inicio" />,
    );
    expect(lockup).toContain('aria-label="yuntera vende, inicio"');
  });

  it("UploadSlot and RefusedScan", () => {
    const up = html(
      <UploadSlot state="uploading" title="Subiendo foto 2" percent={40} percentText="40 %" />,
    );
    expect(up).toContain('role="progressbar"');
    expect(up).toContain('aria-valuenow="40"');
    expect(html(<UploadSlot state="failed" title="No se pudo subir la foto 3." />)).toContain(
      'role="alert"',
    );
    expect(
      html(<RefusedScan title="No es de esta ruta." sentence="Revise." action="b" {...ROOT} />),
    ).toContain('role="alert"');
  });
});

describe("Icon (§12)", () => {
  it.each(ICON_NAMES)("%s is hidden from assistive technology", (name) => {
    const out = html(<Icon name={name} />);
    expect(out).toContain('aria-hidden="true"');
    expect(out).toContain('viewBox="0 0 24 24"');
  });

  it("draws the 39 icons of the reference pages", () => {
    expect(ICON_NAMES).toHaveLength(39);
  });
});

describe("What the step 2 checkers found (§3 rules 7 and 8, §5.4, §5.8, §5.34)", () => {
  it("keeps an order code whole inside a button and a stamp; the words are unchanged", () => {
    const button = html(<CarretaButton kind="outline">Cancelar el pedido YT-000008</CarretaButton>);
    expect(button).toContain(
      'Cancelar el pedido <span class="whitespace-nowrap" data-whole="">YT-000008</span>',
    );
    const tag = html(<Tag tone="half">Paquete PQ-0042 en camino</Tag>);
    expect(tag).toContain('<span class="whitespace-nowrap" data-whole="">PQ-0042</span> en camino');
    // Words without a code, and non-string children, are left as they are.
    expect(html(<CarretaButton kind="primary">Guardar</CarretaButton>)).toContain(
      "<span>Guardar</span>",
    );
  });

  it("writes a real space before the optional mark, so «)» never drops alone", () => {
    const out = html(<FieldInput id="f" label="Contraseña" optionalMark="(opcional)" />);
    expect(out).toMatch(
      /Contraseña <span class="[^"]*whitespace-nowrap[^"]*">\(opcional\)<\/span>/,
    );
  });

  it("lets an error summary line break inside a long address instead of widening the page", () => {
    const out = html(
      <ErrorSummary
        title="Revise 1 dato"
        errors={[{ fieldId: "c", message: "nombre@ejemplo.com" }]}
      />,
    );
    expect(out).toMatch(/<a href="#c" class="[^"]*\[overflow-wrap:anywhere\]/);
  });

  it("draws the seller's name at the body step, with the rule and padding when it stands alone", () => {
    const alone = html(<SellerBlock name="Taller" href="/t" trade="Madera" />);
    expect(alone).toContain('data-frame="alone"');
    expect(alone).toMatch(/class="flex items-start gap-3 border-b border-\(--yt-rule\) py-4"/);
    expect(alone).toMatch(/text-\[16px\]\/\[24px\][^"]*"[^>]*>Taller<\/a>/);
    expect(alone).toMatch(/<a href="\/t" class="[^"]*font-semibold/);
    const inList = html(<SellerBlock name="Taller" href="/t" trade="Madera" frame="inList" />);
    expect(inList).not.toContain("border-b");
  });

  it("draws the 6-digit code at the code-entry step (§5.34)", () => {
    const out = html(<FieldInput id="code" label="Código" step="codeEntry" />);
    expect(out).toContain("text-[32px]/[40px]");
    expect(out).toContain("tracking-[0.3em]");
    expect(out).toContain("font-bold");
    expect(html(<FieldInput id="n" label="Nombre" />)).not.toContain("text-[32px]/[40px]");
  });

  it("marks filled stamps, so next-kit base.css can draw them hollow inside a dimmed row", () => {
    for (const tone of ["done", "ok", "warn", "err", "discount"] as const) {
      expect(html(<Tag tone={tone}>Listo</Tag>)).toContain('data-stamp-fill=""');
    }
    expect(
      html(
        <Tag tone="half" solid>
          Preparando
        </Tag>,
      ),
    ).toContain('data-stamp-fill=""');
    for (const tone of ["notYet", "half", "ended", "plain", "brand"] as const) {
      expect(html(<Tag tone={tone}>Listo</Tag>)).not.toContain("data-stamp-fill");
    }
  });

  it("puts the card link's scroll margin past the photo, so a Tab never hides the ring (§2.3)", () => {
    const out = html(
      <ProductCard href="/p" name="Mesa" amountMinor={100} locale="es" image={<span />} />,
    );
    expect(out).toContain("@container/pcard");
    expect(out).toContain("scroll-mt-[calc(100cqw+1rem+2lh)]");
    expect(out).toContain("scroll-mb-[8lh]");
  });
});
