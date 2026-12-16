/**
 * Render tests of next-kit's shared components (SISTEMA.md §20.3): one test
 * per adapter of §2.5.6 that today's props render the Carreta component, and
 * the states of the new pieces. Plain react-dom/server, no DOM: what needs a
 * browser (focus moved, trapped and returned; Escape; the drawer) is measured
 * by tools/e2e/stories/run.cjs on the story pages.
 */

import type { InvoiceDetail } from "@yuntera/db";
import {
  ErrorSummary,
  invoiceStatusTagProps,
  KeyValue,
  Notice,
  PageHead,
  StatusTag,
  SWITCHES,
} from "@yuntera/ui";
import { Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BulkBar } from "./client/bulk-bar";
import { DateField, FormResult, isoToTyped, PasswordField, typedToIso } from "./client/fields";
import { FormMessage, SubmitButton } from "./client/forms";
import { ConfirmDialog, Menu, Overlay } from "./client/overlays";
import { fitPadding } from "./client/slide-frame";
import {
  FiscalDocumentView,
  formatInvoiceAmount,
  InvoiceStatusBadge,
  invoiceCentimos,
} from "./fiscal-document";
import { AppBar, PageHeader, Stat } from "./heads";
import { AppShell } from "./shell";
import { DataTable, type DataTableColumn, sortChoices } from "./table";

// forms.tsx reaches the account Server Actions, which refuse to load outside the server.
vi.mock("server-only", () => ({}));

const html = (node: React.ReactNode) => renderToStaticMarkup(node);

/** The first opening tag that contains `attribute`, whatever the order of its attributes. */
const tagWith = (out: string, attribute: string) =>
  out.match(/<[a-z]+\b[^>]*>/g)?.find((tag) => tag.includes(attribute)) ?? "";

// The switches as packages/ui ships them (all on since step 2a); a test that
// flips one gets them back afterwards.
const SHIPPED = { ...SWITCHES };
afterEach(() => {
  Object.assign(SWITCHES, SHIPPED);
});

describe("adapters of §2.5.6", () => {
  it("PageHeader renders PageHead at the work-tool level, with the same props", () => {
    const actions = <button type="button">Nuevo</button>;
    expect(
      html(
        <PageHeader title="Pedidos" actions={actions}>
          Los pedidos de hoy.
        </PageHeader>,
      ),
    ).toBe(
      html(
        <PageHead level="tool" title="Pedidos" actions={actions}>
          Los pedidos de hoy.
        </PageHead>,
      ),
    );
  });

  it("Stat renders a KeyValue row and passes data-testid through", () => {
    const out = html(
      <Stat label="Pedidos de hoy" value={12} hint="Desde las 6" data-testid="hoy" />,
    );
    expect(out).toBe(
      html(<KeyValue term="Pedidos de hoy" value={12} hint="Desde las 6" data-testid="hoy" />),
    );
    expect(out).toContain('data-testid="hoy"');
  });

  it("Stat's warning and danger tones become a stamp with the ! sign, not a coloured border", () => {
    const warn = html(<Stat label="Entregas fallidas" value={2} tone="warning" />);
    const err = html(<Stat label="Paquetes atrasados" value={1} tone="danger" />);
    expect(warn).toContain('data-tone="warn"');
    expect(err).toContain('data-tone="err"');
    // ui draws the ! as a shape, so the stamp's text stays the figure alone.
    expect(warn).toContain('data-sign="bang"');
    expect(err).toContain('data-sign="bang"');
    expect(warn + err).not.toMatch(/border-warning|border-danger/);
  });

  it("DataTable({caption, head, children}) renders the card table with the head as labels", () => {
    const out = html(
      <DataTable caption="Pedidos" head={["Pedido", "Recibe", "Total"]}>
        <tr>
          <td>YT-000001</td>
          <td>Ana</td>
          <td className="tabular-nums">₡19 500</td>
        </tr>
      </DataTable>,
    );
    expect(out).toContain('data-layout="cards"');
    expect(out).toContain('<caption class="sr-only">Pedidos</caption>');
    // The title cell has no label; the others carry their column's name.
    expect(out).not.toMatch(/<td[^>]*data-label="Pedido"/);
    expect(out).toMatch(/<td[^>]*data-label="Recibe"/);
    // The caller's own classes are kept on the cell.
    expect(tagWith(out, 'data-label="Total"')).toContain("tabular-nums");
    // §9.4: the forced minimum width is gone; the card layout is a container query.
    expect(out).not.toContain("min-w-[40rem]");
    expect(out).toContain("@container/cards");
    expect(out).toContain("@max-[40em]/cards:hidden");
  });

  it("DataTable({caption, head, children}) opens fragments: a wrapped row is a card like the others", () => {
    const out = html(
      <DataTable caption="Pedidos" head={["Pedido", "Recibe"]}>
        <>
          <tr>
            <td>YT-000001</td>
            <td>Ana</td>
          </tr>
        </>
        <Fragment key="b">
          <>
            <tr>
              <td>YT-000002</td>
              <>
                <td>Luis</td>
              </>
            </tr>
          </>
        </Fragment>
      </DataTable>,
    );
    const rows = out.match(/<tr class="[^"]*@max-\[40em\]\/cards:grid/g) ?? [];
    expect(rows).toHaveLength(2);
    expect(out).toMatch(/<td data-label="Recibe"[^>]*>Ana<\/td>/);
    expect(out).toMatch(/<td data-label="Recibe"[^>]*>Luis<\/td>/);
  });

  it("FormMessage renders the Notice of FormResult: err as alert, ok as status, focusable", () => {
    const err = html(<FormMessage state={{ error: "No pudimos guardar." }} />);
    const ok = html(<FormMessage state={{ ok: "Guardamos sus avisos." }} />);
    expect(err).toContain(
      html(
        <Notice kind="err" tabIndex={-1} className="outline-offset-2">
          No pudimos guardar.
        </Notice>,
      ),
    );
    expect(err).toContain('role="alert"');
    expect(err).toContain('tabindex="-1"');
    expect(ok).toContain('role="status"');
    expect(ok).toContain('data-kind="ok"');
    expect(html(<FormMessage state={{}} />)).toBe("");
  });

  it("SubmitButton keeps today's button until ui switches Button, then renders the Carreta one", () => {
    SWITCHES.button = false;
    const before = html(<SubmitButton variant="secondary">Guardar</SubmitButton>);
    expect(before).not.toContain("data-kind");
    SWITCHES.button = true;
    const after = html(
      <SubmitButton variant="secondary" size="sm">
        Guardar
      </SubmitButton>,
    );
    expect(after).toContain('data-kind="outline"');
    expect(after).toContain('data-size="sm"');
    expect(after).toContain('type="submit"');
  });

  it("InvoiceStatusBadge follows the ui status-badge switch to StatusTag", () => {
    // Off, it draws today's Badge (itself switched by `badge`).
    SWITCHES.statusBadges = false;
    SWITCHES.badge = false;
    expect(html(<InvoiceStatusBadge status="accepted" />)).not.toContain("data-tone");
    SWITCHES.statusBadges = true;
    expect(html(<InvoiceStatusBadge status="accepted" />)).toBe(
      html(<StatusTag {...invoiceStatusTagProps({ status: "accepted" })} />),
    );
  });

  it("as packages/ui ships them, InvoiceStatusBadge and SubmitButton draw the Carreta pieces", () => {
    expect(SHIPPED.statusBadges).toBe(true);
    expect(SHIPPED.button).toBe(true);
    expect(html(<InvoiceStatusBadge status="rejected" />)).toBe(
      html(<StatusTag {...invoiceStatusTagProps({ status: "rejected" })} />),
    );
    expect(html(<SubmitButton>Guardar</SubmitButton>)).toContain('data-kind="primary"');
  });
});

describe("AppShell keeps its layout and takes the Carreta skip link", () => {
  it("has the skip link, a banner with the measured id, the sections nav and main", () => {
    const out = html(
      <AppShell app="ops" nav={<span>enlaces</span>}>
        <p>página</p>
      </AppShell>,
    );
    expect(out).toMatch(/<a href="#contenido"[^>]*>Saltar al contenido<\/a>/);
    expect(out).toContain('<header id="yt-cabecera"');
    expect(out).toContain('aria-label="Secciones"');
    expect(out).toContain('<main id="contenido"');
    // §5.22: the interface lockup, named as the app; its descriptor after a real space.
    expect(out).toMatch(/<a href="\/" aria-label="Yuntera Central"[^>]*>/);
    expect(out).toContain("yuntera <span");
    expect(out).toContain(">central</span>");
  });

  it("takes its two words as props (§19.6)", () => {
    const out = html(
      <AppShell app="ops" nav={<span />} skipLabel="Skip to content" navLabel="Sections">
        <p />
      </AppShell>,
    );
    expect(out).toContain(">Skip to content</a>");
    expect(out).toContain('aria-label="Sections"');
  });
});

interface Row {
  id: string;
  name: string;
  total: number;
}
const ROWS: Row[] = [
  { id: "a", name: "Ana", total: 1950000 },
  { id: "b", name: "Luis", total: 875000 },
];
const COLUMNS: DataTableColumn<Row>[] = [
  { key: "nombre", label: "Recibe", frozen: true, sort: true, render: (r) => r.name },
  { key: "total", label: "Total", align: "end", under: "nombre", render: (r) => `₡${r.total}` },
  { key: "acciones", label: "Acciones", actions: true, render: () => "Abrir" },
];
const SORT = {
  key: "nombre",
  dir: "asc" as const,
  href: (key: string) => `?orden=${key}`,
  words: {
    ascending: "orden ascendente",
    descending: "orden descendente",
    sortBy: "Ordenar por",
    apply: "Ordenar",
  },
};

/** A row drawn by a component of the caller: the legacy adapter cannot reach its cells. */
function Mine() {
  return (
    <tr>
      <td>a</td>
    </tr>
  );
}

describe("DataTable of §5.13", () => {
  it("cards: a labelled cell per column, money top right, sort as a link with aria-sort", () => {
    const out = html(
      <DataTable
        caption="Pedidos"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        sort={SORT}
        empty={<p>Nada</p>}
      />,
    );
    expect(out).toContain('data-layout="cards"');
    expect(out).toContain('aria-sort="ascending"');
    expect(out).toMatch(
      /<a href="\?orden=nombre"[^>]*>Recibe<span class="sr-only">, orden ascendente<\/span>/,
    );
    expect(out).toMatch(/<td[^>]*class="[^"]*@max-\[40em\]\/cards:col-start-2/);
    // The actions cell carries no label and spans the card.
    expect(out).not.toMatch(/data-label="Acciones"/);
    expect(out).toContain("@max-[40em]/cards:col-span-full");
  });

  it("cards: «Ordenar por» offers the sortable columns, shown only where the head is hidden", () => {
    expect(sortChoices(COLUMNS, SORT)).toEqual([
      { key: "nombre", label: "Recibe, orden ascendente", href: "?orden=nombre" },
    ]);
    const out = html(
      <DataTable
        caption="Pedidos"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        sort={SORT}
        empty={<p>Nada</p>}
      />,
    );
    // §9.1: the head is display:none under 40em, so the field stands there.
    expect(out).toMatch(
      /<div class="hidden @max-\[40em\]\/cards:block"><form[^>]*data-sort-choice/,
    );
    expect(out).toMatch(/<label[^>]*>Ordenar por<\/label>/);
    expect(out).toContain('<option value="nombre" selected="">Recibe, orden ascendente</option>');
    expect(out).toMatch(/<button type="submit"[^>]*>.*Ordenar<\/span><\/button>/);
    // Not sorted, or the compare layout (its head stays): no field.
    const plain = html(
      <DataTable caption="P" columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} empty={null} />,
    );
    expect(plain).not.toContain("data-sort-choice");
    const compare = html(
      <DataTable
        caption="P"
        layout="compare"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        sort={SORT}
        empty={null}
      />,
    );
    expect(compare).not.toContain("data-sort-choice");
  });

  it("legacy: a row drawn by a component is left alone, with a warning in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = html(
      <DataTable caption="P" head={["Uno"]}>
        <Mine />
        <tr>
          <td>b</td>
        </tr>
      </DataTable>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("write <tr> inline");
    // The inline row still gets the card row's classes.
    expect(out).toContain("@max-[40em]/cards:grid");
    warn.mockRestore();
  });

  it("compare: the frozen name carries the total under it, and the hint is drawn", () => {
    const out = html(
      <DataTable
        caption="Pedidos"
        layout="compare"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        slideHint="Deslice la tabla"
        empty={<p>Nada</p>}
      />,
    );
    expect(out).toContain('data-layout="compare"');
    expect(out).toContain("@max-[36em]/cmp:sticky");
    // The sliding frame brings a focused cell fully into view (§2.3).
    expect(out).toMatch(/<div class="relative [^"]*overflow-x-auto[^"]*" data-slide-frame="">/);
    expect(out).toContain("Deslice la tabla");
    // The total rides under the name and its own column hides on a narrow frame.
    expect(out).toMatch(
      /Ana<span class="hidden @max-\[36em\]\/cmp:mt-1 @max-\[36em\]\/cmp:block whitespace-nowrap tabular-nums">₡1950000/,
    );
  });

  it("compare: the frozen part is at most 60 % of the frame and the scroll padding follows it (§2.3, §9.2)", () => {
    const plain = html(
      <DataTable
        caption="Pedidos"
        layout="compare"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        empty={null}
      />,
    );
    // The fixed calc(52px + 9em + 8px) was 348 px at 200 % text: wider than a 288 px frame.
    expect(plain).not.toContain("9em+8px");
    // Without a box the name is held at the left edge, with the ink edge, at most 60 % of the frame.
    const name = plain.match(/<td class="([^"]*)" data-frozen="">Ana/)?.[1] ?? "";
    expect(name).toContain("@max-[36em]/cmp:left-0");
    expect(name).toContain("@max-[36em]/cmp:shadow-[inset_-2px_0_0_var(--yt-ink)]");
    expect(name).toContain("@max-[36em]/cmp:max-w-[min(9em,60cqi)]");
    expect(name).toContain("@max-[22em]/cmp:max-w-[min(6.5em,60cqi)]");
    expect(plain).toContain("@max-[36em]/cmp:[scroll-padding-left:calc(min(9em,60cqi)+8px)]");
    // With a box: 52 px, then the name, the two together at most 60 %.
    const chosen = html(
      <DataTable
        caption="Pedidos"
        layout="compare"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        selectable={{ name: "pedidos", value: (r) => r.id, label: (r) => `Elegir ${r.name}` }}
        empty={null}
      />,
    );
    expect(chosen).toContain("@max-[36em]/cmp:left-[52px]");
    expect(chosen).toContain("@max-[36em]/cmp:max-w-[min(9em,calc(60cqi-52px))]");
    expect(chosen).toContain(
      "@max-[36em]/cmp:[scroll-padding-left:calc(52px+min(9em,calc(60cqi-52px))+8px)]",
    );
  });

  it("compare: on focus the frame's padding is the frozen cells' real width, leaving room for a cell", () => {
    const styleOf = new Map<object, Record<string, string>>();
    vi.stubGlobal("getComputedStyle", (el: object) => styleOf.get(el) ?? {});
    const cell = (right: number, sticky = true) => {
      const c = { getBoundingClientRect: () => ({ right }) };
      styleOf.set(c, { position: sticky ? "sticky" : "static" });
      return c;
    };
    const frame = (width: number, cells: object[]) => {
      const props: Record<string, string> = {};
      const f = {
        clientWidth: width,
        getBoundingClientRect: () => ({ left: 16 }),
        querySelectorAll: () => cells,
        style: {
          removeProperty: (name: string) => {
            delete props[name];
          },
          set scrollPaddingLeft(value: string) {
            props["scroll-padding-left"] = value;
          },
        },
      };
      styleOf.set(f, { scrollPaddingRight: "24px" });
      return { f, props };
    };
    // 200 % text at 320 px: a 288 px frame, the name column 179 px wide → 187 px.
    const fits = frame(288, [cell(16 + 179)]);
    fitPadding(fits.f as unknown as HTMLElement);
    expect(fits.props["scroll-padding-left"]).toBe("187px");
    // A frozen part wider than the frame leaves at least one 44 px cell: 288 − 24 − 44.
    const wide = frame(288, [cell(16 + 52), cell(16 + 52 + 300)]);
    fitPadding(wide.f as unknown as HTMLElement);
    expect(wide.props["scroll-padding-left"]).toBe("220px");
    // A wide frame (nothing sticky): the stylesheet's padding is kept.
    const none = frame(800, [cell(200, false)]);
    fitPadding(none.f as unknown as HTMLElement);
    expect(none.props["scroll-padding-left"]).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it("selection: plain checkboxes with the row's name, ticked from the page", () => {
    const out = html(
      <DataTable
        caption="Pedidos"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        selectable={{
          name: "ids",
          value: (r) => r.id,
          label: (r) => `Elegir ${r.name}`,
          checked: ["b"],
        }}
        empty={<p>Nada</p>}
      />,
    );
    const ana = tagWith(out, 'value="a"');
    const luis = tagWith(out, 'value="b"');
    // The 44 px cell is the box's label, and it names the row.
    expect(tagWith(out, "<label")).toContain("min-h-11 min-w-11");
    expect(out).toContain('<span class="sr-only">Elegir Ana</span></label>');
    for (const attribute of ['<input type="checkbox"', 'name="ids"', 'value="a"']) {
      expect(ana).toContain(attribute);
    }
    expect(ana).not.toContain("checked");
    expect(luis).toContain('checked=""');
    // `tr.sel`: a row whose box is ticked (now or from the page) is banded with a 4 px ink edge.
    expect(tagWith(out, "<tr class").replace(/&amp;/g, "&").replace(/&gt;/g, ">")).toContain(
      "[&:has(>td>label>input:checked)>td:first-child]:shadow-[inset_4px_0_0_var(--yt-ink)]",
    );
    // Without `allLabel` the head's box cell names the table for screen readers.
    expect(out).toMatch(/<th scope="col"[^>]*><span class="sr-only">Pedidos<\/span><\/th>/);
  });

  it("selection: the head's «Elegir todos» box when its words are given, posting nothing", () => {
    const out = html(
      <DataTable
        caption="Pedidos"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(r) => r.id}
        selectable={{
          name: "ids",
          value: (r) => r.id,
          label: (r) => `Elegir ${r.name}`,
          allLabel: "Elegir todas las filas",
        }}
        empty={<p>Nada</p>}
      />,
    );
    const head = out.slice(out.indexOf("<thead"), out.indexOf("</thead>"));
    expect(head).toContain('<span class="sr-only">Elegir todas las filas</span>');
    const box = tagWith(head, 'type="checkbox"');
    expect(box).not.toContain("name=");
    expect(tagWith(head, "<label")).toContain("min-h-11 min-w-11");
    // The card layout has no head: there the box stands above the cards, its words visible.
    const above = out.slice(0, out.indexOf("<table"));
    expect(above).toContain("hidden @max-[40em]/cards:flex");
    expect(above).toMatch(
      /<input type="checkbox"[^>]*><span>Elegir todas las filas<\/span><\/label>/,
    );
  });

  it("matches `table.t` of the reference: head 0 12 px, card labels 14/20, a visible caption across the cards", () => {
    const out = html(
      <DataTable
        caption="Pedidos de muestra"
        captionVisible
        columns={[
          COLUMNS[0] as DataTableColumn<Row>,
          { key: "estado", label: "Estado", render: () => "Listo" },
        ]}
        rows={ROWS}
        rowKey={(r) => r.id}
        empty={<p>Nada</p>}
      />,
    );
    const th = tagWith(out, '<th scope="col"');
    expect(th).toContain("px-3 py-0");
    expect(th).not.toContain("py-2");
    expect(tagWith(out, 'data-label="Estado"')).toContain(
      "@max-[40em]/cards:before:text-[14px]/[20px]",
    );
    expect(tagWith(out, "<caption")).toContain("@max-[40em]/cards:block @max-[40em]/cards:w-full");
  });

  it("no rows: only the empty state", () => {
    const out = html(
      <DataTable
        caption="Pedidos"
        columns={COLUMNS}
        rows={[]}
        rowKey={(r: Row) => r.id}
        empty={<p>Nada</p>}
      />,
    );
    expect(out).toBe("<div><p>Nada</p></div>");
  });
});

describe("form pieces", () => {
  it("FormResult: the error summary when fields are named, with a link per field", () => {
    const out = html(
      <FormResult
        state={{ error: "Revise" }}
        summary={{
          title: "Revise 1 dato para continuar",
          errors: [{ fieldId: "correo", message: "Falta el correo." }],
        }}
      />,
    );
    expect(out).toContain(
      html(
        <ErrorSummary
          title="Revise 1 dato para continuar"
          errors={[{ fieldId: "correo", message: "Falta el correo." }]}
          tabIndex={-1}
        />,
      ),
    );
    expect(out).toContain('href="#correo"');
  });

  it("PasswordField: hidden by default, «Mostrar» with aria-pressed false, the label visible", () => {
    const out = html(
      <PasswordField
        id="clave"
        name="password"
        label="Contraseña"
        showLabel="Mostrar"
        hideLabel="Ocultar"
      />,
    );
    expect(out).toMatch(/<label for="clave"[^>]*>Contraseña/);
    expect(out).toMatch(/<input id="clave" type="password" required=""/);
    expect(out).toMatch(/<button type="button"[^>]*aria-pressed="false"[^>]*aria-controls="clave"/);
    expect(out).toContain("<span>Mostrar</span>");
    expect(out).not.toContain("Ocultar");
  });

  it("PasswordField: an error is above the input and named by aria-describedby", () => {
    const out = html(
      <PasswordField
        id="clave"
        name="password"
        label="Contraseña"
        showLabel="Mostrar"
        hideLabel="Ocultar"
        error="Escriba su contraseña."
      />,
    );
    expect(out.indexOf("Escriba su contraseña.")).toBeLessThan(out.indexOf("<input"));
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="clave-error"');
  });

  it("DateField: the format in the label, a numeric keyboard and «Calendario»", () => {
    const out = html(
      <DateField id="desde" name="desde" label="Desde (dd/mm/aaaa)" calendarLabel="Calendario" />,
    );
    expect(out).toContain(">Desde (dd/mm/aaaa)");
    expect(out).toContain('inputMode="numeric"');
    expect(out).toContain("<span>Calendario</span>");
    expect(out).toMatch(/type="date" tabindex="-1" aria-hidden="true"/);
  });

  it("typed dates go both ways and refuse a day that does not exist", () => {
    expect(typedToIso("25/12/2026")).toBe("2026-12-25");
    expect(typedToIso("5/1/2027")).toBe("2027-01-05");
    expect(typedToIso("31/02/2026")).toBe("");
    expect(typedToIso("2026-12-25")).toBe("");
    expect(isoToTyped("2026-12-25")).toBe("25/12/2026");
    expect(isoToTyped("")).toBe("");
  });

  it("SignIn's words stay today's Spanish defaults (PasswordField takes them as props)", async () => {
    const { SignInForm } = await import("./client/forms");
    const out = html(<SignInForm action={async () => ({})} returnTo="/" />);
    expect(out).toContain("Correo electrónico");
    expect(out).toContain("Contraseña");
    expect(out).toContain("<span>Mostrar</span>");
    expect(out).toMatch(/name="email"/);
    expect(out).toMatch(/name="password"/);
  });
});

describe("overlays and bars", () => {
  it("Overlay is a native dialog named by its title, with «Cerrar» as a word", () => {
    const out = html(
      <Overlay
        open={false}
        onClose={() => {}}
        form="sheet"
        title="Elija su zona"
        closeLabel="Cerrar"
      >
        <p>contenido</p>
      </Overlay>,
    );
    expect(out).toMatch(/^<dialog aria-labelledby="([^"]+)" data-form="sheet"/);
    const id = /aria-labelledby="([^"]+)"/.exec(out)?.[1];
    expect(out).toContain(`<h2 id="${id}"`);
    expect(out).toContain("<span>Cerrar</span>");
    expect(out).toContain("backdrop:bg-[rgba(30,26,22,.55)]");
  });

  it("ConfirmDialog: the trigger repeats the action and says it opens a dialog", () => {
    const out = html(
      <ConfirmDialog
        trigger={{ label: "Cancelar el pedido YT-000001", kind: "danger" }}
        title="¿Cancelar el pedido YT-000001?"
        sentence="Le devolvemos el dinero."
        keepLabel="No, mantener el pedido"
        confirmLabel="Cancelar el pedido YT-000001"
        confirmKind="danger"
        pendingLabel="Cancelando…"
        action="/cancelar"
        closeLabel="Cerrar"
      />,
    );
    expect(tagWith(out, 'aria-haspopup="dialog"')).toContain('data-kind="danger"');
    expect(out).toContain("No, mantener el pedido");
    expect(out).toMatch(/<button type="submit"[^>]*data-kind="danger"/);
  });

  it("Menu starts closed: aria-expanded false and the list hidden", () => {
    const out = html(
      <Menu
        label="Más acciones"
        closeLabel="Cerrar"
        items={[{ key: "a", label: "Editar", href: "#a" }]}
      />,
    );
    expect(out).toContain('aria-expanded="false"');
    expect(out).toMatch(/<ul id="[^"]+" hidden=""/);
    // §5.19: «Cerrar» with its word, the list's last row.
    expect(out).toMatch(/<button type="button"[^>]*>Cerrar<\/button><\/li><\/ul>/);
  });

  it("BulkBar is shown before the script counts, with its actions and «Quitar la selección»", () => {
    const out = html(
      <BulkBar
        name="ids"
        chosen={{ one: "{n} pedido elegido", many: "{n} pedidos elegidos" }}
        clearLabel="Quitar la selección"
      >
        <button type="submit">Imprimir</button>
      </BulkBar>,
    );
    expect(out).not.toContain("hidden");
    expect(out).toContain('role="status"');
    expect(out).toContain("Quitar la selección");
  });

  it("AppBar holds the page's H1 in the h3 step, on the ruta or bodega bar", () => {
    const ruta = html(<AppBar app="driver" title="Ruta 3" />);
    const bodega = html(<AppBar app="warehouse" title="Bodega" measured={false} />);
    expect(ruta).toContain('<header id="yt-cabecera"');
    expect(ruta).toContain("bg-(--yt-app-driver)");
    expect(ruta).toMatch(/<h1 class="[^"]*text-\[18px\]\/\[24px\]/);
    expect(bodega).not.toContain("yt-cabecera");
    expect(bodega).toContain("border-b-3 border-(--yt-ink)");
  });
});

describe("Fiscal document amounts (§3 rules 5 and 8, §19.1)", () => {
  it.each([
    ["17256.63717", "₡17\u202f256,64"],
    ["2243.36283", "₡2\u202f243,36"],
    ["2243.5", "₡2\u202f243,50"],
    ["19500.00000", "₡19\u202f500"],
    ["19499.99500", "₡19\u202f500"],
    ["19499.99499", "₡19\u202f499,99"],
    ["950", "₡950"],
    ["0.005", "₡0,01"],
    ["0.00499", "₡0"],
    ["1234567.1", "₡1\u202f234\u202f567,10"],
  ])("%s → %s: rounded to the céntimo, no ,00, U+202F between thousands", (value, shown) => {
    expect(formatInvoiceAmount(value)).toBe(shown);
  });

  it("rounds half away from zero from the exact digits, never through a float", () => {
    expect(invoiceCentimos("1.005")).toBe(101);
    expect(invoiceCentimos("1.00499")).toBe(100);
    expect(invoiceCentimos("-2.345")).toBe(-235);
    expect(invoiceCentimos("-0.004")).toBe(0);
    expect(invoiceCentimos("8.115")).toBe(812);
    expect(invoiceCentimos("12")).toBe(1200);
    expect(invoiceCentimos(".5")).toBe(50);
    expect(() => invoiceCentimos("1e5")).toThrow(RangeError);
    expect(() => invoiceCentimos("")).toThrow(RangeError);
  });

  // Decision 86: each amount is rounded on its own and no line is adjusted;
  // the totals show what the document says. An invented document with two
  // tax rates whose five-decimal lines round up one céntimo each.
  it("shows each line and each total rounded on its own, with two tax rates (decision 86)", () => {
    const line = (number: number, tarifa: "08" | "04", rate: string, tax: string) => ({
      number,
      cabys: "0000000000000",
      quantity: "1.000",
      unit: "Unid",
      description: `Línea ${number}`,
      unit_price: "1.00500",
      total: "1.00500",
      subtotal: "1.00500",
      base: "1.00500",
      tax: { code: "01", tarifa_code: tarifa, rate, amount: tax },
      net_tax: tax,
      line_total: (1.005 + Number(tax)).toFixed(5),
    });
    const doc = {
      id: "00000000-0000-4000-8000-000000000002",
      kind: "delivery",
      document_type: "04",
      clave: "50601012700310100000000100001040000000002100000002",
      consecutivo: "00100001040000000002",
      issued_at: "2027-01-01T09:00:00-06:00",
      status: "accepted",
      receiver: null,
      issuer: {
        name: "Emisor de prueba",
        commercial_name: null,
        id_type: "02",
        id_number: "3101000000",
      },
      sale_condition: "01",
      payments: [{ code: "01", other: null, amount: "2.18085" }],
      lines: [line(1, "08", "13.00", "0.13065"), line(2, "04", "4.00", "0.04020")],
      summary: {
        total_sale: "2.01000",
        total_net: "2.01000",
        total_tax: "0.17085",
        total: "2.18085",
        breakdown: [
          { code: "01", tarifa_code: "08", amount: "0.13065" },
          { code: "01", tarifa_code: "04", amount: "0.04020" },
        ],
      },
      references: [],
      hacienda_message: null,
      rejection_source: null,
      replaces: null,
      replaced_by: null,
    } as unknown as InvoiceDetail;
    const text = html(<FiscalDocumentView doc={doc} filesBase="/comprobantes/x" />)
      .replace(/<[^>]+>/g, "|")
      .replace(/\|+/g, "|");
    // Each line on its own: ₡1,01 net (1.005 rounds up), its tax and its total.
    expect(text).toContain(
      "|Precio sin IVA|₡1,01|IVA tarifa general 13\u00a0%|₡0,13|Total de la línea|₡1,14|",
    );
    expect(text).toContain(
      "|Precio sin IVA|₡1,01|IVA tarifa reducida 4\u00a0%|₡0,04|Total de la línea|₡1,05|",
    );
    // The totals are the document's, not a sum of the rounded lines (₡2,02, ₡2,19).
    expect(text).toContain(
      "|Total de la venta neta|₡2,01|Total de impuestos|₡0,17|Total del comprobante|₡2,18|",
    );
    expect(text).not.toContain("₡2,02");
    expect(text).not.toContain("₡2,19");
  });
});
