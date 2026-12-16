"use server";

import { storyWords } from "@yuntera/i18n";
import type { ActionState } from "@yuntera/next-kit/client";

/**
 * The one Server Action of the story page (`/sistema-interno`). It changes
 * nothing anywhere: it answers every form of the page with a refusal, so the
 * page shows how a refused answer looks (inside the confirmation dialog, at
 * the top of the sign-in form). A Server Action can be called from any page,
 * so it answers nothing at all unless YUNTERA_STORIES is 1, like the page.
 * It never echoes a password; only the e-mail goes back to its field.
 */
export async function refuseStory(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (process.env.YUNTERA_STORIES !== "1") return {};
  const english =
    formData.get("idioma") === "en" ||
    String(formData.get("siguiente") ?? "").endsWith("idioma=en");
  const words = storyWords(english ? "en" : "es");
  if (formData.has("password")) {
    const email = String(formData.get("email") ?? "").slice(0, 120);
    return { error: words.signIn.refused, values: { email } };
  }
  const reason = String(formData.get("motivo") ?? "").slice(0, 500);
  return { error: words.overlays.confirmRefused, values: { motivo: reason } };
}
