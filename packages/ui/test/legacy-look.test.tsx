/**
 * Today's TextField, SelectField, TextAreaField, EmptyState, Skeleton, Stars,
 * Spinner and Card keep their props and take the Carreta look in place (§5.2,
 * §11, §5.7): the same ids, roles and attributes, Carreta custom properties
 * only, and in fields the hint under the label and the error above the input.
 */

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Card,
  EmptyState,
  SelectField,
  Skeleton,
  Spinner,
  Stars,
  TextAreaField,
  TextField,
  touchLinkClass,
} from "../src/index";

const html = (el: ReactElement) => renderToStaticMarkup(el);
const LEGACY_NAME =
  /\b(bg|text|border|ring|outline|fill)-(ink|ink-muted|link|focus|brand|surface|surface-muted|border|border-strong|danger|celeste-\d+|anil-\d+|arena-\d+|achiote-\d+)\b|var\(--color-/;

describe("today's fields in the Carreta look (§5.2)", () => {
  it("TextField: label, hint, error above the input with !, the same ids and roles", () => {
    const out = html(
      <TextField id="tel" label="Teléfono" error="Escriba 8 números." defaultValue="88" optional />,
    );
    expect(out.indexOf("Escriba 8 números.")).toBeLessThan(out.indexOf("<input"));
    expect(out).toContain('id="tel-error" role="alert"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="tel-error"');
    expect(out).toContain(">(opcional)<");
    expect(out).toContain("min-h-12");
    expect(out).toContain("aria-invalid:border-(--yt-danger)");
    expect(out).not.toMatch(LEGACY_NAME);
  });

  it("the hint sits under the label, before the input", () => {
    const out = html(<TextField id="c" label="Correo" hint="Le escribimos aquí." />);
    expect(out.indexOf("Le escribimos aquí.")).toBeLessThan(out.indexOf("<input"));
    expect(out).toContain('aria-describedby="c-hint"');
  });

  it("SelectField and TextAreaField take the same box", () => {
    for (const out of [
      html(
        <SelectField id="s" label="Provincia">
          <option>San José</option>
        </SelectField>,
      ),
      html(<TextAreaField id="t" label="Señas" />),
    ]) {
      expect(out).toContain("border-2 border-(--yt-edge)");
      expect(out).not.toMatch(LEGACY_NAME);
    }
  });
});

describe("today's other pieces in the Carreta look", () => {
  it("EmptyState, Skeleton, Stars, Spinner, Card and touchLinkClass name no legacy colour", () => {
    for (const out of [
      html(
        <EmptyState title="Todavía no tiene pedidos." action={<a href="/">Ver productos</a>}>
          Aquí verá sus pedidos.
        </EmptyState>,
      ),
      html(<Skeleton className="h-4" />),
      html(<Stars ratingSum={9} ratingCount={2} />),
      html(<Stars ratingSum={0} ratingCount={0} />),
      html(<Spinner />),
      html(<Card>x</Card>),
      touchLinkClass(),
    ]) {
      expect(out).not.toMatch(LEGACY_NAME);
      expect(out).not.toContain("shadow");
    }
  });

  it("Stars keeps its words; the stars stay decorative", () => {
    const out = html(<Stars ratingSum={9} ratingCount={2} />);
    expect(out).toContain("4,5 de 5");
    expect(out).toContain("(2 reseñas)");
    expect(out).toContain('aria-hidden="true"');
  });
});
