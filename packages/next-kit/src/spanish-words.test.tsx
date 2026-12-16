/**
 * Two promises of the shared pieces' languages (decision 86):
 *
 * 1. Every Spanish sentence the pieces held as a literal before they took a
 *    language is still said, character for character, by the Spanish words
 *    (packages/i18n/src/shared/kit/es.ts). The literals were read from the
 *    files on the commit before that change into
 *    `spanish-literals.fixture.json`; a `${…}` part of a template matches
 *    whatever the words put there.
 * 2. Drawn in English, the shop's forms hold no Spanish interface word.
 */

import { readFileSync } from "node:fs";
import type { District } from "@yuntera/db";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { en } from "../../i18n/src/shared/kit/en";
import { es } from "../../i18n/src/shared/kit/es";

vi.mock("server-only", () => ({}));
vi.mock("./server/account-actions");
vi.mock("next/navigation", () => ({ usePathname: () => "/en/cuenta" }));

/** Every string the words can produce, functions called with sample arguments. */
function said(words: unknown): string[] {
  if (typeof words === "string") return [words];
  if (typeof words === "function") {
    const samples = [[1], [8], [45], ["ARG", "ARG", "ARG"]] as const;
    return samples.flatMap((args) => {
      try {
        const out = (words as (...a: unknown[]) => unknown)(...args);
        return typeof out === "string" ? [out] : [];
      } catch {
        return [];
      }
    });
  }
  if (Array.isArray(words)) return words.flatMap(said);
  if (words && typeof words === "object") return Object.values(words).flatMap(said);
  return [];
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A literal from the fixture as a pattern: `${…}` parts (braces nest) match anything. */
function pattern(literal: string): RegExp {
  const parts: string[] = [];
  let text = "";
  for (let at = 0; at < literal.length; at += 1) {
    if (literal.startsWith("${", at)) {
      parts.push(text);
      text = "";
      let depth = 0;
      for (at += 1; at < literal.length; at += 1) {
        if (literal[at] === "{") depth += 1;
        if (literal[at] === "}" && --depth === 0) break;
      }
    } else {
      text += literal[at];
    }
  }
  parts.push(text);
  return new RegExp(parts.map(escapeRegExp).join("[\\s\\S]*"));
}

describe("The Spanish words keep every literal the shared pieces had", () => {
  const literals = JSON.parse(
    readFileSync(new URL("./spanish-literals.fixture.json", import.meta.url), "utf8"),
  ) as Record<string, string[]>;
  const spanish = said(es);

  for (const [file, list] of Object.entries(literals)) {
    it(`${file}: each of its ${list.length} sentences is still said`, () => {
      const missing = list.filter((literal) => {
        const match = pattern(literal.trim());
        return !spanish.some((text) => match.test(text));
      });
      expect(missing).toEqual([]);
    });
  }
});

/** Words of the Spanish interface that must not appear on an English page. */
const SPANISH_WORDS = [
  "Ingresar",
  "Contraseña",
  "contraseña",
  "Correo",
  "correo",
  "Enviar",
  "Enviarme",
  "Código",
  "código",
  "Elija",
  "Provincia",
  "Cantón",
  "Distrito",
  "Verificar",
  "Eliminar",
  "Escríbala",
  "Requisitos",
  "Cumple",
  "cumple",
  "Revise",
  "Confirmar",
  "opcional",
  "Usar",
  "ubicación",
  "Ubicación",
  "Empezar",
  "Quitar",
  "Activada",
  "Desactivada",
  "Volver",
  "Entiendo",
  "Su ",
  "su ",
  "¿",
];

const { ChangePasswordForm, ConfirmEmailPanel, DeleteAccountForm, RecoveryForm } = await import(
  "./client/account-forms"
);
const { SecondFactorForm, NewPasswordForm, ConfirmLinkForm, EnrolFactor, RemoveFactorForm } =
  await import("./client/account-forms");
const { DistrictPicker } = await import("./client/district-picker");
const { PinPicker } = await import("./client/pin-picker");
const { AccountDeletedPage, DeletionTerms, RecoveryPage } = await import("./account/pages");

const DISTRICTS = [
  {
    postal_code: "10101",
    district: "Carmen",
    canton: "San José",
    canton_code: "101",
    province: "San José",
    province_code: 1,
    zone_active: true,
  },
] as unknown as District[];

const ENGLISH = {
  RecoveryForm: () => <RecoveryForm locale="en" />,
  RecoveryPage: () => <RecoveryPage locale="en" />,
  NewPasswordForm: () => <NewPasswordForm needsCode home="/en" locale="en" />,
  ConfirmLinkForm: () => (
    <ConfirmLinkForm tokenHash={"a".repeat(40)} type="recovery" button="Continue" locale="en" />
  ),
  ConfirmEmailPanel: () => <ConfirmEmailPanel email="ana@example.com" locale="en" />,
  ChangePasswordForm: () => <ChangePasswordForm locale="en" />,
  SecondFactorForm: () => <SecondFactorForm returnTo="/en/pedidos" locale="en" />,
  EnrolFactor: () => <EnrolFactor locale="en" />,
  RemoveFactorForm: () => <RemoveFactorForm locale="en" />,
  DeleteAccountForm: () => <DeleteAccountForm locale="en" />,
  DeletionTerms: () => <DeletionTerms locale="en" />,
  AccountDeletedPage: () => <AccountDeletedPage locale="en" />,
  DistrictPicker: () => <DistrictPicker districts={DISTRICTS} locale="en" />,
  PinPicker: () => <PinPicker explanation="Where to deliver." emptyHint="None yet." locale="en" />,
};

/** The text a person reads or hears: element text and the attributes read aloud. */
function readable(html: string): string {
  const attributes = [...html.matchAll(/(?:aria-label|alt|title|placeholder)="([^"]*)"/g)].map(
    (match) => match[1],
  );
  const text = html.replace(/<[^>]*>/g, " ");
  return `${text} ${attributes.join(" ")}`;
}

describe("The shared pieces drawn in English", () => {
  for (const [name, piece] of Object.entries(ENGLISH)) {
    it(`${name} holds no Spanish interface word`, () => {
      const html = renderToStaticMarkup(piece());
      const text = readable(html);
      const found = SPANISH_WORDS.filter((word) => text.includes(word));
      expect(found, text).toEqual([]);
    });
  }

  it("links to the English addresses", () => {
    expect(renderToStaticMarkup(<RecoveryPage locale="en" />)).toContain('href="/en/ingresar"');
    expect(renderToStaticMarkup(<ConfirmEmailPanel email="a@b.cr" locale="en" />)).toContain(
      'href="/en/ingresar"',
    );
    expect(renderToStaticMarkup(<AccountDeletedPage locale="en" />)).toContain('href="/en"');
  });

  it("has the same shape in both languages", () => {
    const keys = (value: unknown): string[] =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.entries(value).flatMap(([key, inner]) => [
            key,
            ...keys(inner).map((k) => `${key}.${k}`),
          ])
        : [];
    expect(keys(en)).toEqual(keys(es));
  });
});
