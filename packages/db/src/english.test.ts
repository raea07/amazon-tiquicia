import { describe, expect, it } from "vitest";
import { authErrorMessage, authErrors } from "./areas/account";
import { ERROR_MESSAGES } from "./errors";

/**
 * British spellings and words the shop's English must not use (decision 84):
 * the shop's English is American. A copy of the BRITISH expression in
 * packages/i18n/src/web/web.test.ts, which guards the shop's own words; this
 * package does not depend on that one, so change both together.
 */
const BRITISH =
  /\b(?:cancell(?:ed|ing)|(?:un)?tick(?:s|ed|ing)?|e-mails?|licence|authoris\w*|organis\w*|recognis\w*|colour\w*|favourite\w*|centre|behaviour)\b/i;

/** Every English message the database's codes and Auth's codes can show. */
function englishMessages(): [string, string][] {
  return [
    ...Object.entries(ERROR_MESSAGES).map(([code, text]) => [code, text.en] as [string, string]),
    ...Object.entries(authErrors).map(
      ([code, text]) => [`auth.${code}`, text.en] as [string, string],
    ),
    // Built at run time: the wait after a burst of emails, and the fallback.
    [
      "auth.over_email_send_rate_limit (with the wait)",
      authErrorMessage(
        {
          code: "over_email_send_rate_limit",
          message: "For security purposes, you can only request this after 42 seconds.",
        },
        "en",
      ),
    ],
    ["auth.fallback", authErrorMessage({ code: "no_such_code" }, "en")],
  ];
}

describe("the database's messages in English", () => {
  it("spells the American way (decision 84)", () => {
    const messages = englishMessages();
    expect(messages.length).toBeGreaterThan(300);
    const found = messages
      .filter(([, text]) => BRITISH.test(text))
      .map(([code, text]) => `${code}: ${text}`);
    expect(found).toEqual([]);
  });

  it("guards itself", () => {
    for (const british of [
      "Untick the box",
      "It was cancelled",
      "by e-mail",
      "the licence",
      "Cancelling it",
    ]) {
      expect(BRITISH.test(british), british).toBe(true);
    }
    for (const american of [
      "Uncheck the box",
      "Canceled",
      "by email",
      "the license",
      "cancellation",
    ]) {
      expect(BRITISH.test(american), american).toBe(false);
    }
  });
});
