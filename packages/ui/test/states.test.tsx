/**
 * The look of every Carreta component, state by state (SISTEMA §5, §20.3 row
 * 2): for each state that the part has (rest, hover, focus-visible, pressed,
 * disabled, loading, error, chosen, current), the element, its role and
 * accessible name, the state attribute, and the class that carries the state.
 * Values are those of docs/brand/system/carreta.css.
 */

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WHEEL_PAINT } from "../src/carreta/delivery";
import {
  ArrivalDate,
  Breadcrumbs,
  BUTTON_KINDS,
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
  FOCUS_RING,
  FOCUS_RING_INSET,
  HistoryList,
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
  TabsRow,
  Tag,
  TaskRow,
  TYPE,
  UploadSlot,
  VariantChoice,
  Wheel,
} from "../src/index";

const html = (el: ReactElement) => renderToStaticMarkup(el);

/** The class list of the first element whose opening tag matches `tag` (and `where`, if given). */
function classesOf(markup: string, tag: string, where?: string): string[] {
  const re = new RegExp(`<${tag}\\b[^>]*>`, "g");
  for (const open of markup.match(re) ?? []) {
    if (where && !open.includes(where)) continue;
    return (open.match(/class="([^"]*)"/)?.[1] ?? "").replaceAll("&amp;", "&").split(" ");
  }
  throw new Error(`no <${tag}> ${where ?? ""} in ${markup}`);
}

const ring = FOCUS_RING.split(" ");
const inset = FOCUS_RING_INSET.split(" ");
const has = (classes: string[], wanted: string | string[]) => {
  for (const w of typeof wanted === "string" ? wanted.split(" ") : wanted) {
    expect(classes, w).toContain(w);
  }
};

describe("Button (§5.1, .btn)", () => {
  it.each(BUTTON_KINDS)(
    "%s: a <button type=button> with its kind, ring, hover and pressed",
    (kind) => {
      const out = html(<CarretaButton kind={kind}>Guardar avisos</CarretaButton>);
      expect(out).toMatch(/^<button type="button"/);
      expect(out).toContain(`data-kind="${kind}"`);
      expect(out).toContain(">Guardar avisos<");
      const c = classesOf(out, "button");
      has(c, ring);
      has(c, "hover:underline");
      if (kind !== "linkButton")
        has(c, "active:translate-y-px active:shadow-[inset_0_3px_0_rgba(0,0,0,.25)]");
      has(c, "rounded-(--yt-radius-control)");
    },
  );

  it("rest colours by kind (carreta.css .btn, .btn-outline, .btn-danger, .btn-on-band, .btn-ghost-band, .link-btn)", () => {
    const of = (kind: (typeof BUTTON_KINDS)[number]) => carretaButtonClass({ kind }).split(" ");
    has(of("primary"), "border-2 border-(--yt-primary) bg-(--yt-primary) text-(--yt-on-primary)");
    has(of("outline"), "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink) hover:border-(--yt-ink)");
    has(of("danger"), "border-(--yt-danger) bg-(--yt-danger) text-(--yt-on-danger)");
    has(of("onBand"), "bg-(--yt-on-app) text-(--yt-ink-fixed) [--yt-ring:var(--yt-on-app)]");
    has(of("ghostBand"), "bg-transparent border-(--yt-on-app) text-(--yt-on-app)");
    has(
      of("linkButton"),
      "border-0 text-(--yt-link) underline min-h-11 font-medium text-[15px]/[20px]",
    );
  });

  it("sizes: 48 default (16/20), 44 sm (15/20), 56 lg (17/22), 64 xl full width (20/24)", () => {
    has(carretaButtonClass({ kind: "primary" }).split(" "), [
      "min-h-12",
      ...TYPE.button.split(" "),
    ]);
    has(
      carretaButtonClass({ kind: "primary", size: "sm" }).split(" "),
      "min-h-11 text-[15px]/[20px]",
    );
    has(
      carretaButtonClass({ kind: "primary", size: "lg" }).split(" "),
      "min-h-14 text-[17px]/[22px]",
    );
    has(
      carretaButtonClass({ kind: "primary", size: "xl" }).split(" "),
      "min-h-16 w-full text-[20px]/[24px]",
    );
    has(carretaButtonClass({ kind: "outline", block: true }).split(" "), "w-full");
  });

  it("disabled: dashed edge, band fill, muted words, no move (both disabled and aria-disabled)", () => {
    const out = html(
      <CarretaButton kind="primary" disabled>
        Pagar
      </CarretaButton>,
    );
    expect(out).toContain('disabled=""');
    const c = classesOf(out, "button");
    for (const v of ["disabled:", "aria-disabled:"]) {
      has(
        c,
        `${v}border-dashed ${v}border-(--yt-edge) ${v}bg-(--yt-band) ${v}text-(--yt-ink-muted) ${v}translate-y-0 ${v}shadow-none`,
      );
    }
  });

  it("loading: the words of what happens, aria-busy, a 2 px bar under the label (still under reduced motion)", () => {
    const out = html(
      <CarretaButton kind="primary" loading="Agregando…">
        Agregar al carrito
      </CarretaButton>,
    );
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain(">Agregando…<");
    expect(classesOf(out, "span", "data-loading-bar")).toEqual(
      expect.arrayContaining(["h-0.5", "bottom-1.5", "inset-x-3", "motion-reduce:animate-none"]),
    );
    has(classesOf(out, "button"), "aria-busy:cursor-progress");
  });

  it("labels wrap between words only, never inside a word (§3 rule 7)", () => {
    has(
      carretaButtonClass({ kind: "primary" }).split(" "),
      "[overflow-wrap:normal] break-normal hyphens-manual",
    );
  });
});

describe("Fields (§5.2, .field, .input, .check, .choice)", () => {
  it("rest: label 600 15/20 above, 48 px input with a 2 px edge, 16 px words", () => {
    const out = html(<FieldInput id="correo" label="Correo" name="email" />);
    has(classesOf(out, "label"), TYPE.label);
    const c = classesOf(out, "input");
    has(
      c,
      "min-h-12 border-2 border-(--yt-edge) rounded-(--yt-radius-control) px-3 bg-(--yt-page)",
    );
    has(c, TYPE.body);
    expect(out).toContain('required=""');
  });

  it("hover: ink edge; focus: the ring; disabled: dashed band; read-only: band, no edge", () => {
    const c = classesOf(html(<FieldInput id="a" label="A" disabled />), "input");
    has(c, "hover:border-(--yt-ink)");
    has(c, ring);
    has(c, "disabled:border-dashed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted)");
    has(c, "[&[readonly]]:border-(--yt-band) [&[readonly]]:bg-(--yt-band)");
  });

  it("error: the message above the input with !, aria-invalid, a 3 px rojo edge, the typed value kept", () => {
    const out = html(
      <FieldInput
        id="tel"
        label="Teléfono"
        error="Escriba 8 números."
        defaultValue="8888"
        hint="Sin guiones."
      />,
    );
    expect(out.indexOf("Escriba 8 números.")).toBeLessThan(out.indexOf("<input"));
    expect(out.indexOf("Sin guiones.")).toBeLessThan(out.indexOf("Escriba 8 números."));
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="tel-error tel-hint"');
    expect(out).toContain('value="8888"');
    has(classesOf(out, "input"), "aria-invalid:border-3 aria-invalid:border-(--yt-danger)");
    has(classesOf(out, "p", 'id="tel-error"'), "text-(--yt-danger) gap-2");
    expect(out).toMatch(/id="tel-error"[^>]*><svg/);
  });

  it("an optional field says so after the label and is not required", () => {
    const out = html(<FieldInput id="n" label="Nota" optionalMark="(opcional)" />);
    expect(out).toContain(">(opcional)<");
    expect(out).not.toContain('required=""');
  });

  it("select: the same box with a drawn chevron and room for it; textarea: 112 px", () => {
    const sel = html(
      <FieldSelect id="s" label="Provincia">
        <option value="1">San José</option>
      </FieldSelect>,
    );
    has(classesOf(sel, "select"), "appearance-none pr-12 min-h-12");
    expect(sel).toMatch(/<\/select><svg[^>]*aria-hidden="true"/);
    has(
      classesOf(html(<FieldTextArea id="t" label="Señas" />), "textarea"),
      "min-h-28 resize-y py-3",
    );
  });

  it("check: a drawn 24 px box with a 2 px edge, on = primary fill with the mark in on-primary", () => {
    const out = html(<Check id="c" name="promos" label="Ofertas por correo" />);
    const c = classesOf(out, "input");
    has(c, "appearance-none size-6 border-2 border-(--yt-edge) rounded-(--yt-radius-tag)");
    has(c, "checked:bg-(--yt-primary) checked:border-(--yt-primary)");
    has(c, ring);
    has(classesOf(out, "svg"), "peer-checked:block hidden text-(--yt-on-primary)");
    has(classesOf(out, "div"), "min-h-11");
    const disabled = html(<Check id="d" label="No disponible" disabled />);
    has(classesOf(disabled, "input"), "disabled:border-dashed disabled:bg-(--yt-band)");
    has(classesOf(disabled, "div"), "has-disabled:text-(--yt-ink-muted)");
  });

  it("check: the label is the 44 px target of the row, the box lines up with it under a sentence", () => {
    has(
      classesOf(html(<Check id="c" label="Ofertas por correo" />), "label"),
      "flex min-h-11 items-center",
    );
    const withSentence = html(
      <Check id="s" label="Avisos" description="Le escribimos al salir." />,
    );
    has(classesOf(withSentence, "label"), "min-h-11");
    has(classesOf(withSentence, "span", "size-6"), "mt-2.5");
    has(classesOf(withSentence, "div"), "items-start");
  });

  it("disabled check: the label's own words turn muted, with no pointer (.check.is-disabled)", () => {
    const disabled = html(<Check id="d" label="No disponible" disabled />);
    // The label sets its own ink, so the row's muted colour alone does not reach it:
    // the row is the group and the label mutes itself when the row holds a disabled input.
    has(classesOf(disabled, "div"), "group");
    const label = classesOf(disabled, "label");
    has(label, "group-has-disabled:text-(--yt-ink-muted) group-has-disabled:cursor-not-allowed");
    // a bare has-disabled: on the label can never match (the input is its sibling)
    expect(label.filter((c) => c.startsWith("has-disabled:"))).toEqual([]);
  });

  it("radio row: a round box and a dot", () => {
    const out = html(<Check id="r" type="radio" name="orden" value="precio" label="Precio" />);
    has(classesOf(out, "input"), "rounded-(--yt-radius-round)");
    expect(out).toContain("<circle");
  });

  it("choice: 2 px edge at rest; chosen = 3 px primary edge with the padding given back", () => {
    const out = html(
      <Choice id="p" name="pago" value="sinpe" title="SINPE Móvil" sentence="Paga ahora." />,
    );
    const c = classesOf(out, "label");
    has(c, "border-2 border-(--yt-edge) p-4 min-h-14");
    has(c, "has-checked:border-3 has-checked:border-(--yt-primary) has-checked:p-[13px_15px]");
    has(c, "has-disabled:border-dashed");
    expect(out).toContain("font-bold");
  });

  it("fieldset: legend at section in checkout, label elsewhere; its error with !", () => {
    const out = html(
      <Fieldset legend="Entrega" size="section" error="Elija una dirección.">
        x
      </Fieldset>,
    );
    has(classesOf(out, "legend"), TYPE.section);
    expect(out).toContain('aria-invalid="true"');
    has(classesOf(html(<Fieldset legend="Pago">x</Fieldset>), "legend"), TYPE.label);
  });

  it("scan field: a 56 px input with an ink edge and 18 px words, a «Buscar» submit", () => {
    const out = html(
      <ScanField inputId="codigo" name="code" label="Escanee" buttonLabel="Buscar" />,
    );
    has(classesOf(out, "input"), "min-h-14 border-(--yt-ink) text-[18px]/[24px]");
    expect(out).toContain('enterKeyHint="search"');
    has(classesOf(out, "button"), "min-h-14 bg-(--yt-primary)");
    expect(out).toMatch(/<button type="submit"[^>]*>Buscar<\/button>/);
  });

  it("scan field: the joined input draws the inset ring and each control rises only while focused", () => {
    const out = html(
      <ScanField inputId="codigo" name="code" label="Escanee" buttonLabel="Buscar" />,
    );
    const input = classesOf(out, "input");
    has(input, [...inset, "focus-visible:relative", "focus-visible:z-10"]);
    // a plain `relative` input would sit over the button's ring at every moment
    expect(input).not.toContain("relative");
    expect(input).not.toContain("focus-visible:outline-offset-2");
    has(classesOf(out, "button"), [...ring, "focus-visible:relative", "focus-visible:z-10"]);
  });
});

describe("Stamps and counts (§4.3, §5.3, .tag, .count-badge)", () => {
  it("each sign is a drawn shape, never a character, so the text is the word alone", () => {
    for (const [tone, sign] of [
      ["notYet", "disc"],
      ["half", "half"],
      ["done", "check"],
      ["ok", "check"],
      ["warn", "bang"],
      ["err", "bang"],
      ["ended", "bar"],
    ] as const) {
      const out = html(<Tag tone={tone}>Palabra</Tag>);
      expect(out).toContain(`data-sign="${sign}"`);
      expect(out.replace(/<[^>]+>/g, "")).toBe("Palabra");
    }
    for (const tone of ["plain", "brand", "discount"] as const) {
      expect(html(<Tag tone={tone}>Palabra</Tag>)).not.toContain("data-sign");
    }
  });

  it("colours by tone: edge on page, primary, success, maíz with noche words, rojo", () => {
    has(
      classesOf(html(<Tag tone="notYet">a</Tag>), "span"),
      "border-(--yt-edge) bg-(--yt-page) text-(--yt-ink)",
    );
    has(
      classesOf(html(<Tag tone="done">a</Tag>), "span"),
      "bg-(--yt-primary) text-(--yt-on-primary)",
    );
    has(
      classesOf(html(<Tag tone="ok">a</Tag>), "span"),
      "bg-(--yt-success) text-(--yt-on-success)",
    );
    has(
      classesOf(html(<Tag tone="warn">a</Tag>), "span"),
      "bg-(--yt-warning) text-(--yt-on-warning)",
    );
    has(classesOf(html(<Tag tone="err">a</Tag>), "span"), "bg-(--yt-danger) text-(--yt-on-danger)");
    has(
      classesOf(html(<Tag tone="brand">a</Tag>), "span"),
      "border-(--yt-brand) text-(--yt-brand)",
    );
  });

  it("solid: the headline state on primary", () => {
    const out = html(
      <Tag tone="half" solid>
        En camino
      </Tag>,
    );
    expect(out).toContain('data-solid=""');
    has(classesOf(out, "span"), "bg-(--yt-primary) text-(--yt-on-primary)");
  });

  it("2 px radius, 1.5 px edge, 2 px × 8 px padding, wraps between words only", () => {
    has(
      classesOf(html(<Tag tone="ok">Listo</Tag>), "span"),
      "rounded-(--yt-radius-tag) border-[1.5px] px-2 py-0.5 gap-1.5 [overflow-wrap:normal] break-normal",
    );
  });

  it("StatusTag: an err state draws the bang and the core word", () => {
    const out = html(<StatusTag kind="payment_status" value="failed" viewer="staff" locale="es" />);
    expect(out).toContain('data-tone="err"');
    expect(out).toContain('data-sign="bang"');
  });

  it("count badge: noche square 24 px, 700 14/20", () => {
    has(
      classesOf(html(<CountBadge count={3} label="3 productos" />), "span"),
      "h-6 min-w-6 bg-(--yt-primary) text-(--yt-on-primary) font-bold text-[14px]/[20px]",
    );
  });
});

describe("Notice and error summary (§5.4)", () => {
  const CLASS: Record<string, string> = {
    ok: "border-t-3 border-(--yt-success) py-4",
    info: "border-t-3 border-(--yt-ink) py-4",
    warn: "bg-(--yt-warning) text-(--yt-on-warning) p-4 [--yt-ring:var(--yt-on-warning)]",
    err: "border-3 border-(--yt-danger) p-4 rounded-(--yt-radius-control)",
    offline: "bg-(--yt-band) border-t-3 border-(--yt-ink-muted) p-4",
  };
  it.each(NOTICE_KINDS)(
    "%s: its rule or fill, a 24 px icon, the first line bold, 15/20",
    (kind) => {
      const out = html(
        <Notice kind={kind} title="Lo que pasó">
          Lo que puede hacer.
        </Notice>,
      );
      const c = classesOf(out, "div");
      has(c, CLASS[kind] as string);
      has(c, "text-[15px]/[20px] font-normal");
      expect(out).toMatch(/<svg[^>]*width="24"/);
      has(classesOf(out, "p"), "font-bold");
      if (kind === "err") has(classesOf(out, "p"), "text-(--yt-danger)");
    },
  );

  it("an undo action sits under the words (§5.28)", () => {
    const out = html(
      <Notice
        kind="ok"
        title="Quitamos el café."
        action={<CarretaButton kind="linkButton">Deshacer</CarretaButton>}
      />,
    );
    expect(out.indexOf("Quitamos")).toBeLessThan(out.indexOf("Deshacer"));
  });

  it("error summary: rojo 3 px box, h2 700 18/24, each link 44 px with the ring", () => {
    const out = html(
      <ErrorSummary
        title="Revise 1 dato"
        errors={[{ fieldId: "c", message: "Escriba su correo." }]}
      />,
    );
    has(classesOf(out, "div"), "border-3 border-(--yt-danger) p-4");
    has(classesOf(out, "h2"), "font-bold text-[18px]/[24px] text-(--yt-danger)");
    has(classesOf(out, "a"), ["min-h-11", "text-(--yt-danger)", ...ring]);
  });
});

describe("Our own delivery (§4.1, §4.2, §5.5, §5.6)", () => {
  it("wheel: the reference drawing; fixed paint that never meets the strip's achiote; unpainted ink outline", () => {
    const painted = html(<Wheel size={24} painted label={null} />);
    expect(painted).toContain('viewBox="0 0 100 100"');
    expect(painted).toContain('aria-hidden="true"');
    // rim disc r 48 in the wheel-rim token (noche in light, texto-claro in dark)
    expect(painted).toContain('<circle cx="50" cy="50" r="48" fill="var(--yt-wheel-rim)"');
    // maíz ground r 43, eight achiote petals, white hub r 18, eight studs and a noche centre
    expect(painted).toContain(`<circle cx="50" cy="50" r="43" fill="${WHEEL_PAINT.ground}"`);
    expect(painted.match(/<ellipse /g)).toHaveLength(8);
    expect(
      painted.match(new RegExp(`<ellipse [^>]*fill="${WHEEL_PAINT.petal}"`, "g")),
    ).toHaveLength(8);
    expect(painted).toContain(
      'cx="71.21" cy="28.79" rx="6.5" ry="11" transform="rotate(45 71.21 28.79)"',
    );
    expect(painted).toContain(`<circle cx="50" cy="50" r="18" fill="${WHEEL_PAINT.hub}"`);
    expect(painted.match(/ r="2.2" /g)).toHaveLength(8);
    expect(painted).toContain('cx="54.78" cy="38.45" r="2.2"');
    expect(painted).toContain(`<circle cx="50" cy="50" r="6" fill="${WHEEL_PAINT.stud}"`);
    expect(WHEEL_PAINT).toEqual({
      ground: "#F2B705",
      petal: "#B8420F",
      hub: "#FFFFFF",
      stud: "#1E1A16",
    });
    // §4.1 "the paint does not change": no token may move it. The ground under the
    // petals is maíz, so the wheel keeps its paint on the achiote strip in light.
    for (const token of ["--yt-brand", "--yt-app-shop", "--yt-warning", "--yt-primary"]) {
      expect(painted, token).not.toContain(token);
    }
    const strip = html(
      <DeliveryStrip
        order="Pida hoy."
        arrival="Le llega mañana."
        ownDrivers="Con nuestros propios repartidores."
        zoneLink={{ href: "/zona", label: "Cambiar zona" }}
        wheelLabel={null}
      />,
    );
    expect(strip).toContain(`fill="${WHEEL_PAINT.ground}"`);

    const unpainted = html(<Wheel size={48} painted={false} label="Nada todavía" />);
    has(classesOf(unpainted, "svg"), "text-(--yt-ink)");
    expect(unpainted).toContain('r="46" fill="none" stroke="currentColor" stroke-width="4"');
    expect(unpainted).toContain('r="18" fill="none" stroke="currentColor" stroke-width="3"');
    expect(unpainted).not.toContain("<ellipse");
    expect(unpainted).not.toContain("var(--yt-brand)");
  });

  it("strip: achiote band, on-brand words, the zone link 44 px with the inset ring and the band's ring", () => {
    const out = html(
      <DeliveryStrip
        order="Pida hoy antes de las 2 p. m."
        arrival="y le llega mañana."
        ownDrivers="Con nuestros propios repartidores."
        zoneLink={{ href: "/zona", label: "Cambiar zona" }}
        wheelLabel={null}
      />,
    );
    has(
      classesOf(out, "section"),
      "bg-(--yt-brand) text-(--yt-on-brand) [--yt-ring:var(--yt-on-brand)]",
    );
    has(classesOf(out, "a"), ["min-h-11", ...inset]);
    has(classesOf(out, "p"), "font-medium text-[14px]/[20px] min-[900px]:text-[15px]");
  });

  it("arrival date: 600 14/20 in achiote; the stamp form a brand stamp", () => {
    has(
      classesOf(html(<ArrivalDate form="line">viernes 27</ArrivalDate>), "span"),
      "text-(--yt-brand) font-semibold text-[14px]/[20px]",
    );
    has(
      classesOf(html(<ArrivalDate form="stamp">Llega antes</ArrivalDate>), "span"),
      "border-(--yt-brand) rounded-(--yt-radius-tag)",
    );
  });

  it("code block: achiote band, the code at the code step, may break only inside a long code", () => {
    const out = html(<CodeBlock code="3 7 7 2" title="Su código" sentence="Dígaselo." />);
    has(classesOf(out, "section"), "bg-(--yt-brand) text-(--yt-on-brand)");
    has(classesOf(out, "p", 'translate="no"'), [
      ...TYPE.code.split(" "),
      "[overflow-wrap:anywhere]",
    ]);
  });

  it("route line: done = ink disc with a check and a 4 px ink stretch; now = 4 px ring; to do = dashed", () => {
    const out = html(
      <RouteLine
        form="stops"
        label="Paradas"
        wheelLabel={null}
        stations={[
          { key: "a", label: "A", position: "done", stepLabel: "Parada 1 de 3: " },
          {
            key: "b",
            label: "B",
            position: "now",
            stepLabel: "Parada 2 de 3: ",
            positionWord: "Ahora",
          },
          { key: "c", label: "C", position: "todo", stepLabel: "Parada 3 de 3: " },
        ]}
      />,
    );
    const done = classesOf(out, "li", 'data-position="done"');
    has(done, "before:border-l-4 before:border-(--yt-ink) pl-12");
    const now = classesOf(out, "li", 'data-position="now"');
    has(now, "before:border-dashed");
    const todo = classesOf(out, "li", 'data-position="todo"');
    has(todo, "before:border-l-2 before:border-dashed before:border-(--yt-edge) before:hidden");
    expect(out).toContain("border-4 border-(--yt-ink)");
    expect(out).toContain("bg-(--yt-ink) text-(--yt-page)");
  });

  it("route line: the steps form is across at every width and numbers its stations; no wheel", () => {
    const out = html(
      <RouteLine
        form="steps"
        label="Pasos"
        wheelLabel="no"
        stations={[
          { key: "1", label: "Entrega", position: "now", stepLabel: "Paso 1 de 2: " },
          { key: "2", label: "Pago", position: "todo", stepLabel: "Paso 2 de 2: " },
        ]}
      />,
    );
    has(classesOf(out, "ol"), "grid-cols-[repeat(var(--n),minmax(0,1fr))]");
    expect(out).toContain("--n:2");
    expect(out).not.toContain("data-wheel");
    expect(out).toMatch(/>2<\/span>/);
  });
});

describe("Shop pieces (§5.7–5.9, §5.12, §5.33)", () => {
  const card = (
    <ProductCard
      href="/p/cafe"
      name="Café molido"
      brand="Doña Marta"
      image={<span />}
      amountMinor={450000}
      locale="es"
      regular={{ amountMinor: 520000, label: "Precio regular:" }}
      discount="−13 %"
      madeHere="Hecho en Costa Rica"
      rating={{ score: 4.5, value: "4,5 de 5", count: "(12 reseñas)" }}
      soldBy="Vendido por Doña Marta"
      delivery={{ form: "delivered", text: "Entregado por Yuntera" }}
    />
  );

  it("card: photo ground 1:1, name 500 16/24 as the one link covering the card, card price may break", () => {
    const out = html(card);
    expect(out.match(/<a /g)).toHaveLength(1);
    has(classesOf(out, "div", "aspect-square"), "bg-(--yt-photo) mb-2");
    has(classesOf(out, "h3"), "font-medium text-[16px]/[24px] [overflow-wrap:anywhere]");
    has(classesOf(out, "a"), ["after:absolute", "after:inset-0", "hover:underline"]);
    expect(out).toContain("[overflow-wrap:anywhere]");
    expect(out).toContain('data-tone="discount"');
  });

  it("card: the whole card is the target, so the one ring goes round the card while its link has focus", () => {
    const out = html(card);
    const link = classesOf(out, "a");
    // the link draws no ring of its own: a ring round one line of the name would be cut
    // by the card's edge (stories run: bottom side 1.00:1) and mark less than the target
    has(link, "focus-visible:outline-none focus-visible:underline");
    expect(out).toContain("data-card-link");
    has(
      classesOf(out, "article"),
      ring.map((c) => c.replace("focus-visible:", "has-[a[data-card-link]:focus-visible]:")),
    );
  });

  it("price: Epilogue at the price step, tabular, never splits (outside a card)", () => {
    const out = html(<CarretaPrice amountMinor={1950000} locale="es" />);
    has(classesOf(out, "span", "font-(family-name"), [
      ...TYPE.price.split(" "),
      "whitespace-nowrap",
    ]);
    has(
      classesOf(
        html(<CarretaPrice amountMinor={1} locale="es" size="xl" />),
        "span",
        "font-(family",
      ),
      TYPE.priceXl,
    );
  });

  it("price: an xl price never breaks; in a box under 14em it steps down to the price size (§3 rule 8)", () => {
    const xl = html(<CarretaPrice amountMinor={1725664} locale="es" size="xl" />);
    const amount = classesOf(xl, "span", "font-(family");
    has(amount, ["whitespace-nowrap", "@max-[14em]/price:[zoom:0.625]"]);
    expect(amount).not.toContain("[overflow-wrap:anywhere]");
    expect(xl).not.toContain("data-may-break");
    has(classesOf(xl, "span", "@container/price"), ["flex", "basis-[14em]"]);
    // Only a card price may break inside the number (§5.7), and says so for the measurements.
    const card = html(<CarretaPrice amountMinor={1950000} locale="es" mayBreak />);
    has(classesOf(card, "span", "font-(family"), "[overflow-wrap:anywhere]");
    expect(card).toContain("data-may-break");
  });

  it("stepper: one bordered group, 48 px buttons (44 in a cart line), − disabled at the minimum", () => {
    const out = html(
      <QuantityStepper
        name="q"
        value={1}
        max={5}
        decreaseLabel="Quitar uno"
        increaseLabel="Agregar uno"
        valueLabel="Cantidad"
      />,
    );
    has(classesOf(out, "div"), "border-2 border-(--yt-edge) rounded-(--yt-radius-control)");
    const minus = classesOf(out, "button", "Quitar uno");
    has(minus, ["size-12", ...inset, "disabled:text-(--yt-ink-muted)"]);
    expect(out).toMatch(/aria-label="Quitar uno"[^>]*disabled=""/);
    const line = html(
      <QuantityStepper
        name="q"
        value={2}
        max={5}
        size="line"
        decreaseLabel="−"
        increaseLabel="+"
        valueLabel="Cantidad"
      />,
    );
    has(classesOf(line, "button"), "size-11");
    has(classesOf(out, "output"), TYPE.h3);
  });

  it("seller block: monogram 48 on band with a 1.5 px edge; the name a 44 px link", () => {
    const out = html(
      <SellerBlock name="Doña Marta" href="/tienda/m" trade="Café" lead="Vendido por" />,
    );
    has(
      classesOf(out, "span", 'aria-hidden="true"'),
      "size-12 bg-(--yt-band) border-[1.5px] border-(--yt-edge)",
    );
    has(classesOf(out, "a"), ["min-h-11", ...ring]);
    expect(html(<Monogram name="ana" />)).toContain(">A<");
    expect(html(<ShopFace name="Doña Marta" trade="Café" />)).toContain("<h1");
  });

  it("variant choice: current = 3 px primary edge and aria-current; out of stock = dashed, not a link", () => {
    const out = html(
      <VariantChoice
        legend="Elija el color"
        options={[
          { key: "a", href: "?variante=a", name: "Negro", sentence: "₡1", current: true },
          {
            key: "b",
            href: "?variante=b",
            name: "Rojo",
            sentence: "₡1",
            current: false,
            unavailable: true,
          },
        ]}
      />,
    );
    has(classesOf(out, "a", 'aria-current="true"'), "border-3 border-(--yt-primary)");
    has(classesOf(out, "span", 'aria-disabled="true"'), "border-dashed");
    expect(out.match(/<a /g)).toHaveLength(1);
  });
});

describe("Structure (§5.10, §5.11, §5.15–5.22, §5.29, §11)", () => {
  it("page head: title step on shop pages, section on tool pages", () => {
    has(classesOf(html(<PageHead title="Pedidos" level="tool" />), "h1"), TYPE.section);
    has(classesOf(html(<PageHead title="Café" level="shop" />), "h1"), TYPE.title);
  });

  it("rows: a rule above and under each row; the term 600 and the value wrap under it", () => {
    const out = html(<Rows items={[{ key: "p", term: "Peso", value: "340 g" }]} />);
    has(classesOf(out, "dl"), "border-t border-(--yt-rule)");
    has(classesOf(out, "div"), "flex-wrap border-b py-3");
    has(classesOf(out, "dt"), "font-semibold flex-[0_1_8em]");
  });

  it("facts: term and value side by side from a 420 px frame, stacked under it", () => {
    const out = html(<Facts items={[{ key: "d", term: "Distrito", value: "San Pedro" }]} />);
    has(classesOf(out, "div"), "@container");
    has(classesOf(out, "dl"), "grid-cols-1 @[420px]:grid-cols-[minmax(0,9em)_minmax(0,1fr)]");
  });

  it("tabs row: 44 px items, the current bold with a 3 px ink underline, the inset ring", () => {
    const out = html(
      <TabsRow
        label="Vistas"
        items={[
          { key: "a", href: "?v=a", label: "Por preparar", count: "(3)", current: true },
          { key: "b", href: "?v=b", label: "Todos", current: false },
        ]}
      />,
    );
    const current = classesOf(out, "a", 'aria-current="page"');
    has(current, ["min-h-11", "border-b-3", "border-(--yt-ink)", "font-bold", ...inset]);
    const other = classesOf(out, "a", 'href="?v=b"');
    has(other, "border-transparent font-normal hover:underline");
    has(classesOf(out, "ul"), "flex-wrap");
  });

  it("breadcrumbs: links 44 × 44, muted, with the inset ring", () => {
    const out = html(
      <Breadcrumbs
        label="Ruta"
        items={[
          { key: "a", label: "Pedidos", href: "/" },
          { key: "b", label: "YT-1" },
        ]}
      />,
    );
    has(classesOf(out, "a"), ["min-h-11", "min-w-11", "text-(--yt-ink-muted)", ...inset]);
  });

  it("disclosure: 44 px summary underlined like a link, 600, with a turning chevron (none under reduced motion)", () => {
    const out = html(<Disclosure summary="Cambiar">x</Disclosure>);
    has(classesOf(out, "summary"), [
      "min-h-11",
      "underline",
      "font-semibold",
      "text-(--yt-link)",
      ...ring,
    ]);
    has(classesOf(out, "svg"), "group-open:rotate-180 motion-reduce:transition-none");
  });

  it("pager: outline 44 px buttons; Anterior dashed on page 1; the jump field labelled", () => {
    const out = html(
      <Pager
        label="Páginas"
        summary="Página 1 de 31."
        previous={{ href: null, label: "Anterior" }}
        next={{ href: "?p=2", label: "Siguiente" }}
        jump={{
          label: "Ir a la página",
          buttonLabel: "Ir",
          name: "pagina",
          max: 31,
          action: "/pedidos",
        }}
      />,
    );
    has(
      classesOf(out, "span", 'aria-disabled="true"'),
      "aria-disabled:border-dashed min-h-11 border-(--yt-edge)",
    );
    has(classesOf(out, "a"), "min-h-11 bg-(--yt-page)");
    expect(out).toContain('<label for="pagina-pager"');
    expect(out).toContain('id="pagina-pager"');
  });

  it("detail: side column 300 px from 1200 px; danger zone under a 2 px ink rule; history 11em + sentence", () => {
    has(
      classesOf(html(<DetailLayout main="m" side="s" />), "div"),
      "min-[1200px]:grid-cols-[minmax(0,1fr)_300px]",
    );
    has(
      classesOf(
        html(
          <DangerZone title="t" sentence="s">
            b
          </DangerZone>,
        ),
        "section",
      ),
      "border-t-2 border-(--yt-ink)",
    );
    has(
      classesOf(
        html(
          <HistoryList title="Historial" items={[{ key: "1", sentence: "Pasó.", when: "hoy" }]} />,
        ),
        "li",
      ),
      "min-[600px]:grid-cols-[minmax(0,11em)_minmax(0,1fr)] border-b",
    );
    has(
      classesOf(
        html(<QueueItem thumbnail="t" kind="k" reason="r" context="c" actions="a" />),
        "article",
      ),
      "min-[900px]:grid-cols-[120px_minmax(0,1fr)_300px]",
    );
  });

  it("task: count in the count step at the end; zero collapses to one muted 15/20 line", () => {
    const some = html(
      <TaskRow
        name="Por preparar"
        count={4}
        link={{ href: "/p", label: "Empezar" }}
        zeroText="-"
      />,
    );
    has(classesOf(some, "span"), TYPE.count);
    has(classesOf(some, "a"), ["min-h-11", ...ring]);
    has(
      classesOf(
        html(<TaskRow name="x" count={0} link={{ href: "/", label: "x" }} zeroText="Nada." />),
        "p",
      ),
      "text-(--yt-ink-muted) text-[15px]/[20px]",
    );
  });

  it("key value: the words and the figure in the price step, a rule under", () => {
    const out = html(<KeyValue term="Ventas" value="₡63 300" hint="Precio pagado" />);
    has(classesOf(out, "div"), "border-b border-(--yt-rule) justify-between flex-wrap");
    expect(out).toContain(TYPE.price);
  });

  it("states: the unpainted wheel for a delivery, the drawn ! disc for an error, nothing for none", () => {
    expect(html(<StateBlock picture="delivery" title="Todavía no tiene pedidos." />)).toContain(
      'data-wheel="unpainted"',
    );
    const err = html(<StateBlock picture="error" title="No encontramos la página" />);
    expect(err).not.toContain("data-wheel");
    expect(err).toContain('stroke-width="5"');
    has(classesOf(err, "h2"), TYPE.section);
    has(classesOf(html(<StateBlock picture="none" title="x" />), "div"), "grid-cols-1");
  });

  it("skip link: hidden until focused, then a 44 px box with the ring", () => {
    has(classesOf(html(<SkipLink href="#c" label="Saltar al contenido" />), "a"), [
      "sr-only",
      "focus:not-sr-only",
      "focus:min-h-11",
      ...ring,
    ]);
  });

  it("lockup: 44 px link with the inset ring; on a band the ring takes the band's words", () => {
    const out = html(
      <Lockup
        wordmark="yuntera"
        descriptor="vende"
        href="/"
        label="yuntera vende, inicio"
        onBand
      />,
    );
    has(classesOf(out, "a"), ["min-h-11", "[--yt-ring:var(--yt-on-app)]", ...inset]);
  });

  it("lockup: the visible words are the start of the link's name (a real space before the descriptor)", () => {
    const out = html(
      <Lockup wordmark="yuntera" descriptor="ruta" href="/" label="yuntera ruta, inicio" />,
    );
    const visible = out.replace(/<[^>]+>/g, "");
    expect(visible).toBe("yuntera ruta");
    expect("yuntera ruta, inicio".startsWith(visible)).toBe(true);
  });

  it("upload: an 8 px bar with an edge while uploading; failed in rojo with !", () => {
    const up = html(
      <UploadSlot state="uploading" title="Subiendo foto 2" percent={40} percentText="40 %" />,
    );
    has(classesOf(up, "div", 'role="progressbar"'), "h-2 border border-(--yt-edge)");
    const failed = html(
      <UploadSlot state="failed" title="No se pudo subir la foto 3." retry="r" />,
    );
    has(classesOf(failed, "p"), "text-(--yt-danger)");
  });

  it("refused scan: rojo band, the band's ring, its button turned cal with danger words", () => {
    const out = html(
      <RefusedScan
        title="No es de esta ruta."
        sentence="Revise."
        action={<CarretaButton kind="primary">Entendido, vuelvo a leer</CarretaButton>}
      />,
    );
    has(
      classesOf(out, "div"),
      "bg-(--yt-danger) [--yt-ring:var(--yt-on-danger)] [&_[data-kind]]:bg-(--yt-on-danger) [&_[data-kind]]:text-(--yt-danger)",
    );
  });
});
