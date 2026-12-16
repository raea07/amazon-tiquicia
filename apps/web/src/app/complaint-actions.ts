"use server";

/**
 * The free complaint form (docs/06-operations/customer-service.md,
 * "Complaints"): linked from the footer of every page and from each order.
 * It calls file_complaint, which needs an account, checks that the order is
 * the shopper's own, counts the same open complaint once and caps open
 * complaints per account; these checks only give a good message first.
 * Once filed, the shopper reads the reference and the date by which the
 * written answer is promised (my_complaint_receipt), in the page's language.
 */

import { checkComplaint, complaintFiledText, formatDay } from "@yuntera/core";
import { type ActionState, isRedirect, typed } from "@yuntera/next-kit/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, signInUrl } from "@/lib/session";
import { sessionApi } from "@/lib/supabase";
import { actionLocale, actionMessage } from "@/lib/words";

export async function fileComplaint(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = await actionLocale();
  const values = typed(formData, "category", "description", "orderNumber");
  const checked = checkComplaint(
    {
      category: values.category,
      description: values.description ?? "",
      orderNumber: values.orderNumber,
    },
    locale,
  );
  if ("error" in checked) return { error: checked.error, values };
  if (!(await getViewer())) {
    redirect(
      signInUrl(
        checked.input.orderNumber ? `/reclamo?pedido=${checked.input.orderNumber}` : "/reclamo",
        locale,
      ),
    );
  }

  let ok: string;
  try {
    const api = await sessionApi();
    const complaintId = await api.fileComplaint(checked.input);
    const receipt = await api.myComplaintReceipt(complaintId);
    ok = complaintFiledText(
      {
        reference: receipt.reference,
        // A date in a sentence: the long form (§10.4).
        answerBy: formatDay(receipt.answer_by, { form: "long", locale }),
      },
      locale,
    );
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { error: actionMessage(locale, error), values };
  }
  // The order's page and the account list the new case.
  refresh();
  return { ok };
}
