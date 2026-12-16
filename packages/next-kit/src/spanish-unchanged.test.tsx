/**
 * The Spanish of every shared account form and page, drawn with no language
 * given (as the seller centre, the console and the field app draw them), is
 * the same HTML, character for character, as before these pieces took a
 * language. The fixture `spanish-unchanged.fixture.json` was written by this
 * test on the commit before that change (`UPDATE_SPANISH_FIXTURE=1`); it is
 * never rewritten to make a change pass.
 *
 * The one difference allowed is listed in ALLOWED: the account card's title
 * gained the rule that lets a word longer than the whole line break (§3
 * rule 6), which the shop used to add from outside.
 */

import { readFileSync, writeFileSync } from "node:fs";
import type { District } from "@yuntera/db";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./server/account-actions");
vi.mock("next/navigation", () => ({ usePathname: () => "/cuenta" }));

const {
  ChangePasswordForm,
  CodeField,
  ConfirmEmailPanel,
  ConfirmLinkForm,
  DeleteAccountForm,
  EnrolFactor,
  NewPasswordForm,
  PasswordRules,
  RecoveryForm,
  RemoveFactorForm,
  SecondFactorBadge,
  SecondFactorForm,
} = await import("./client/account-forms");
const { DistrictPicker } = await import("./client/district-picker");
const { PinPicker } = await import("./client/pin-picker");
const { AccountDeletedPage, DeletionTerms, RecoveryPage } = await import("./account/pages");

const FIXTURE = new URL("./spanish-unchanged.fixture.json", import.meta.url);

const DISTRICTS = [
  {
    postal_code: "11501",
    district: "San Pedro",
    canton_code: "115",
    canton: "Montes de Oca",
    province_code: 1,
    province: "San José",
    zone_active: true,
  },
  {
    postal_code: "11502",
    district: "Sabanilla",
    canton_code: "115",
    canton: "Montes de Oca",
    province_code: 1,
    province: "San José",
    zone_active: false,
  },
] as unknown as District[];

const PIECES: Record<string, () => React.ReactNode> = {
  CodeField: () => <CodeField />,
  PasswordRules: () => <PasswordRules password="abc" repeat="" />,
  RecoveryForm: () => <RecoveryForm />,
  ConfirmLinkForm: () => <ConfirmLinkForm tokenHash={"a".repeat(40)} type="recovery" button="Ir" />,
  NewPasswordForm: () => <NewPasswordForm needsCode home="/" />,
  ConfirmEmailPanel: () => <ConfirmEmailPanel email="ana@correo.cr" />,
  ChangePasswordForm: () => <ChangePasswordForm />,
  SecondFactorForm: () => <SecondFactorForm returnTo="/pedidos" />,
  EnrolFactor: () => <EnrolFactor />,
  RemoveFactorForm: () => <RemoveFactorForm />,
  SecondFactorBadgeOn: () => <SecondFactorBadge active />,
  SecondFactorBadgeOff: () => <SecondFactorBadge active={false} />,
  DeleteAccountForm: () => <DeleteAccountForm />,
  DistrictPicker: () => <DistrictPicker districts={DISTRICTS} defaultPostalCode="11502" />,
  PinPicker: () => <PinPicker explanation="Explicación." emptyHint="Sin marcar." />,
  RecoveryPage: () => <RecoveryPage />,
  DeletionTerms: () => <DeletionTerms />,
  AccountDeletedPage: () => <AccountDeletedPage />,
};

/** Known, reviewed differences: [piece, before, after]. */
const TITLE = '<h1 class="text-2xl font-bold">';
const TITLE_BREAKS = '<h1 class="text-2xl font-bold [overflow-wrap:anywhere]">';
const ALLOWED: [string, string, string][] = [
  ["RecoveryPage", TITLE, TITLE_BREAKS],
  ["AccountDeletedPage", TITLE, TITLE_BREAKS],
];

const render = () =>
  Object.fromEntries(
    Object.entries(PIECES).map(([name, piece]) => [name, renderToStaticMarkup(piece())]),
  );

describe("The shared account pieces in Spanish", () => {
  it("draw exactly what they drew before they took a language", () => {
    const now = render();
    if (process.env.UPDATE_SPANISH_FIXTURE === "1") {
      writeFileSync(FIXTURE, `${JSON.stringify(now, null, 2)}\n`);
    }
    const before = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(Object.keys(now).sort()).toEqual(Object.keys(before).sort());
    for (const [name, html] of Object.entries(now)) {
      let expected = before[name] ?? "";
      for (const [piece, from, to] of ALLOWED) {
        if (piece === name) expected = expected.replace(from, to);
      }
      expect(html, name).toBe(expected);
    }
  });
});
