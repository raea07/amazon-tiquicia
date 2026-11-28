/**
 * The client pieces whose look or behaviour depends on React state that a
 * plain render cannot reach without help: the form's own status (mocked
 * here), the current address (mocked), the drawer. What happens after a
 * click (the answer of a refused confirmation, focus kept and returned, the
 * notice that clears when a field changes) is driven in a browser by
 * tools/e2e/stories/run.cjs on the story pages.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToolShell } from "../shell";
import { BulkBar } from "./bulk-bar";
import { ConfirmDialog, type ConfirmDialogProps } from "./overlays";
import { SideNav } from "./side-nav";

const status = vi.hoisted(() => ({ pending: false }));
vi.mock("react-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-dom")>()),
  useFormStatus: () => ({ pending: status.pending, data: null, method: null, action: null }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/pedidos" }));
// ToolShell's module reaches the story page and its sign-in form, whose Server Actions refuse to load outside the server.
vi.mock("server-only", () => ({}));

afterEach(() => {
  status.pending = false;
});

const html = (node: React.ReactNode) => renderToStaticMarkup(node);
const tagWith = (out: string, attribute: string) =>
  out.match(/<[a-z]+\b[^>]*>/g)?.find((tag) => tag.includes(attribute)) ?? "";

const CONFIRM: ConfirmDialogProps = {
  trigger: { label: "Cancelar el pedido YT-000001", kind: "outline" },
  title: "¿Cancelar el pedido YT-000001?",
  sentence: "Le devolvemos ₡19 500.",
  keepLabel: "No, mantener el pedido",
  confirmLabel: "Cancelar el pedido YT-000001",
  confirmKind: "primary",
  pendingLabel: "Cancelando…",
  action: async () => ({ error: "No se pudo." }),
  closeLabel: "Cerrar",
};

describe("ConfirmDialog", () => {
  it("its final button is busy only while its form is being sent", () => {
    const idle = tagWith(html(<ConfirmDialog {...CONFIRM} />), 'type="submit"');
    expect(idle).not.toContain('disabled=""');
    expect(idle).not.toContain('aria-busy="true"');

    status.pending = true;
    const out = html(<ConfirmDialog {...CONFIRM} />);
    const sending = tagWith(out, 'type="submit"');
    expect(sending).toContain('disabled=""');
    expect(sending).toContain('aria-busy="true"');
    expect(out).toContain("<span>Cancelando…</span>");

    // The answer has come back (the form is no longer pending): ready again.
    status.pending = false;
    expect(tagWith(html(<ConfirmDialog {...CONFIRM} />), 'type="submit"')).not.toContain(
      'disabled=""',
    );
  });

  it("starts with no answer, inside one form with its hidden fields", () => {
    const out = html(
      <ConfirmDialog {...CONFIRM}>
        <input type="hidden" name="pedido" value="YT-000001" />
      </ConfirmDialog>,
    );
    expect(out).not.toContain('role="alert"');
    expect(out).toMatch(/<form[^>]*>[\s\S]*name="pedido"[\s\S]*type="submit"[\s\S]*<\/form>/);
  });

  it("the reason is required only when `required` says so", () => {
    const optional = html(
      <ConfirmDialog
        {...CONFIRM}
        reason={{ name: "motivo", label: "Motivo", required: false, optionalMark: "(opcional)" }}
      />,
    );
    expect(tagWith(optional, "<textarea")).not.toContain("required");
    expect(optional).toContain("(opcional)");

    const required = html(
      <ConfirmDialog {...CONFIRM} reason={{ name: "motivo", label: "Motivo", required: true }} />,
    );
    expect(tagWith(required, "<textarea")).toContain('required=""');
  });
});

describe("ToolShell", () => {
  const props = {
    app: "ops" as const,
    skipLabel: "Saltar al contenido",
    lockup: {
      wordmark: "yuntera",
      descriptor: "central",
      href: "/",
      label: "yuntera central, inicio",
    },
    nav: <p>secciones</p>,
    openLabel: "Secciones",
    closeLabel: "Cerrar",
  };

  it("on a page: the skip link, one main, and the drawer as a native dialog", () => {
    const out = html(
      <ToolShell {...props}>
        <p>página</p>
      </ToolShell>,
    );
    expect(out).toMatch(/^<a href="#contenido"/);
    expect(out).toContain('<main id="contenido"');
    expect(out).toMatch(/<dialog id="[^"]+" aria-label="Secciones"/);
    const opener = tagWith(out, 'aria-haspopup="dialog"');
    expect(opener).toContain('aria-expanded="false"');
    expect(out).toContain('id="yt-cabecera"');
  });

  it("as a story specimen: no second skip link, main or measured bar", () => {
    const out = html(
      <ToolShell {...props} specimen headerId="historia-marco-barra">
        <p>página</p>
      </ToolShell>,
    );
    expect(out).not.toContain('href="#contenido"');
    expect(out).not.toContain("<main");
    expect(out).not.toContain("yt-cabecera");
    expect(tagWith(out, 'id="historia-marco-barra"')).not.toContain("sticky");
  });
});

describe("SideNav (§7, central-resumen.html)", () => {
  it("rows 15/20 at 400, the current one bold; group titles 13/18 at 600; one weight per row", () => {
    const out = html(
      <SideNav
        label="Secciones"
        groups={[
          {
            key: "hoy",
            title: "Hoy",
            items: [
              { href: "/", label: "Resumen" },
              { href: "/pedidos", label: "Pedidos", count: 3, countLabel: "por empacar" },
            ],
          },
        ]}
      />,
    );
    const weights = (tag: string) => tag.match(/\bfont-(normal|medium|semibold|bold)\b/g) ?? [];
    const rest = tagWith(out, 'href="/"');
    const current = tagWith(out, 'aria-current="page"');
    expect(rest).toContain("text-[15px]/[20px]");
    expect(weights(rest)).toEqual(["font-normal"]);
    expect(weights(current)).toEqual(["font-bold"]);
    const title = out.match(/<h2[^>]*>/)?.[0] ?? "";
    expect(title).toContain("text-[13px]/[18px]");
    expect(weights(title)).toEqual(["font-semibold"]);
  });
});

describe("BulkBar", () => {
  it("its words are 15/20 (`.bulk`), and «Quitar la selección» has one weight", () => {
    const out = html(
      <BulkBar
        name="ids"
        chosen={{ one: "{n} pedido elegido", many: "{n} pedidos elegidos" }}
        clearLabel="Quitar la selección"
      >
        <button type="submit">Imprimir</button>
      </BulkBar>,
    );
    expect(out).toMatch(/^<div class="[^"]*text-\[15px\]\/\[20px\]/);
    const clear = tagWith(out, 'type="button"');
    expect(clear.match(/\bfont-(normal|medium|semibold|bold)\b/g)).toEqual(["font-medium"]);
  });
});
