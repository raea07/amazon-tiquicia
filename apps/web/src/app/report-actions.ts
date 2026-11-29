"use server";

/**
 * Reporting a listing, a review or a shop (notice and action). Anyone can,
 * signed in or not. A visitor leaves an e-mail address as a contact detail:
 * staff may write to it about this report by hand, and nothing is ever sent
 * to it automatically, because anyone can type anyone's address.
 *
 * The database refuses reports about things that are not in the shop and
 * counts a repeat once; these checks only give a good message first.
 */

import { type ActionState, typed } from "@yuntera/next-kit/server";
import { z } from "zod";
import { getViewer } from "@/lib/session";
import { publicApi, sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage, wordsFor } from "@/lib/words";

const reportReason = z.enum([
  "illegal_product",
  "counterfeit",
  "unsafe",
  "misleading",
  "intellectual_property",
  "abuse",
  "other",
]);

const report = z.object({
  targetType: z.enum(["product", "review", "seller"]),
  targetId: z.uuid(),
  reason: reportReason,
  details: z.string().trim().max(2000),
  email: z.string().trim().max(254),
});

export async function reportContent(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const words = wordsFor(locale).catalogue.report;
  const values = typed(formData, "targetType", "targetId", "reason", "details", "email");
  const parsed = report.safeParse(values);
  if (!parsed.success) {
    // Each field gets its own sentence; zod's own messages are never shown.
    const field = parsed.error.issues[0]?.path[0];
    if (field === "reason") return { error: words.chooseReason, values };
    if (field === "details") return { error: words.detailsTooLong, values };
    if (field === "email") return { error: words.emailInvalid, values };
    return { error: words.unknownTarget, values };
  }
  if (parsed.data.reason === "other" && !parsed.data.details) {
    return { error: words.detailsRequired, values };
  }
  const viewer = await getViewer();
  const email = parsed.data.email.toLowerCase();
  if (!viewer && !email) return { error: words.emailRequired, values };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: words.emailInvalid, values };
  }

  try {
    const api = viewer ? await sessionApi() : publicApi();
    await api.reportContent({
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
      email: email || null,
    });
    return { ok: words.sent };
  } catch (error) {
    return { error: actionMessage(locale, error), values };
  }
}
