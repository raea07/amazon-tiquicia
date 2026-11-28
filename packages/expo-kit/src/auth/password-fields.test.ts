/**
 * §5.34 on the phones: every password the shared account screens ask for has
 * «Mostrar» / «Ocultar», and the 6-digit code uses the code-entry step. The
 * inputs keep the testIDs the phone journeys type into.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const source = (file: string) =>
  readFileSync(fileURLToPath(new URL(file, import.meta.url).href), "utf8");

/** The JSX element that carries `testID="<id>"`, from its opening tag. */
function elementOf(text: string, id: string): string {
  const at = text.indexOf(`testID="${id}"`);
  expect(at, id).toBeGreaterThan(-1);
  const opens = [...text.slice(0, at).matchAll(/<[A-Z]\w*/g)];
  const start = opens.at(-1)?.index ?? 0;
  return text.slice(start, at);
}

describe("phone passwords and codes (§5.34)", () => {
  it.each([
    ["./forms.tsx", "sign-in-password"],
    ["./forms.tsx", "sign-up-password"],
    ["../account/screens.tsx", "password-current"],
    ["../account/screens.tsx", "password-new"],
    ["../account/screens.tsx", "password-repeat"],
    ["../account/screens.tsx", "delete-password"],
  ])("%s %s is a PasswordField with «Mostrar» and «Ocultar»", (file, id) => {
    const element = elementOf(source(file), id);
    expect(element).toMatch(/^<PasswordField\b/);
    expect(element).toContain('showLabel="Mostrar"');
    expect(element).toContain('hideLabel="Ocultar"');
    expect(element).not.toContain("secureTextEntry");
  });

  it("the second step's code field uses the code-entry step and the one-time-code hints", () => {
    const element = elementOf(source("./forms.tsx"), "second-step-code");
    expect(element).toContain('step="codeEntry"');
    expect(element).toContain('textContentType="oneTimeCode"');
    expect(element).toContain('autoComplete="one-time-code"');
  });
});
