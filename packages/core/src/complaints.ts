/**
 * The shopper's complaint form and their cases, in words both shopper apps
 * use (the website's /reclamo and the phone app's "Presentar un reclamo").
 * The rules mirror public.file_complaint (20261121083000_limits.sql): one of
 * six categories, a description of 10 to 4000 characters, and an optional
 * order number of the shopper's own (up to 40 characters). The database is
 * the lock; these checks only give a good message first.
 *
 * The promised times are those of docs/06-operations/customer-service.md
 * ("Formal complaint"), in service-times.ts (COMPLAINT_PROMISE). The exact
 * dates come from the database (my_complaint_receipt), which counts working
 * days on the operations calendar.
 *
 * Every function that writes words takes an optional locale ("es" by
 * default, so the phone app's calls keep their Spanish); the English is the
 * shop's (SISTEMA.md §19, American spelling).
 */

import { type CoreLocaleInput, coreLocale } from "./dates";
import { statusWordOf } from "./status-words";

export const COMPLAINT_CATEGORIES = [
  ["delivery", "La entrega"],
  ["product", "El producto"],
  ["payment", "Un cobro o un reembolso"],
  ["seller", "Un vendedor"],
  ["privacy", "Sus datos personales"],
  ["other", "Otra cosa"],
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number][0];

const CATEGORY_EN: Readonly<Record<ComplaintCategory, string>> = {
  delivery: "The delivery",
  product: "The product",
  payment: "A charge or a refund",
  seller: "A seller",
  privacy: "Your personal data",
  other: "Something else",
};

/** The six categories with their words in a language, in the order of the form. */
export function complaintCategories(
  locale?: CoreLocaleInput,
): readonly (readonly [ComplaintCategory, string])[] {
  if (coreLocale(locale) === "es") return COMPLAINT_CATEGORIES;
  return COMPLAINT_CATEGORIES.map(([value]) => [value, CATEGORY_EN[value]] as const);
}

export const COMPLAINT_DESCRIPTION_MIN = 10;
export const COMPLAINT_DESCRIPTION_MAX = 4000;

export interface ComplaintInput {
  category: ComplaintCategory;
  description: string;
  orderNumber: string | null;
}

const CATEGORY_VALUES = new Set<string>(COMPLAINT_CATEGORIES.map(([value]) => value));

const CHECK_WORDS = {
  es: {
    category: "Elija de qué trata su reclamo.",
    short: "Cuéntenos qué pasó en al menos 10 caracteres.",
    long: "El reclamo puede tener hasta 4000 caracteres.",
    orderNumber: "Revise el número de pedido: tiene la forma YT-100123.",
  },
  en: {
    category: "Choose what your complaint is about.",
    short: "Tell us what happened in at least 10 characters.",
    long: "A complaint can have up to 4000 characters.",
    orderNumber: "Check the order number: it looks like YT-100123.",
  },
} as const;

/** The checks the apps make before calling file_complaint, with their words. */
export function checkComplaint(
  form: {
    category: string | null | undefined;
    description: string;
    orderNumber?: string | null;
  },
  locale?: CoreLocaleInput,
):
  | { error: string; field: "category" | "description" | "orderNumber" }
  | { input: ComplaintInput } {
  const words = CHECK_WORDS[coreLocale(locale)];
  if (!form.category || !CATEGORY_VALUES.has(form.category)) {
    return { error: words.category, field: "category" };
  }
  const description = form.description.trim();
  if (description.length < COMPLAINT_DESCRIPTION_MIN) {
    return { error: words.short, field: "description" };
  }
  if (description.length > COMPLAINT_DESCRIPTION_MAX) {
    return { error: words.long, field: "description" };
  }
  const orderNumber = (form.orderNumber ?? "").trim().toUpperCase();
  if (orderNumber && !/^YT-\d{4,12}$/.test(orderNumber)) {
    return { error: words.orderNumber, field: "orderNumber" };
  }
  return {
    input: {
      category: form.category as ComplaintCategory,
      description,
      orderNumber: orderNumber || null,
    },
  };
}

/**
 * What the form says once the complaint is filed, the date formatted. This
 * message, with its reference, is the acknowledgement the promise speaks of
 * (no second one follows), so it gives only the date of the written answer.
 */
export function complaintFiledText(
  receipt: { reference: string; answerBy: string },
  locale?: CoreLocaleInput,
): string {
  if (coreLocale(locale) === "en") {
    return `We received your complaint ${receipt.reference}. This message is the confirmation; keep the reference number. We will answer you in writing by ${receipt.answerBy} at the latest, and the answer stays in your account, under “Your questions”.`;
  }
  return `Recibimos su reclamo ${receipt.reference}. Este mensaje es la confirmación; guarde el número de referencia. Le respondemos por escrito a más tardar el ${receipt.answerBy}, y la respuesta queda en su cuenta, en «Sus consultas».`;
}

/** A case as the shopper names it. */
export const MY_CASE_KIND: Record<string, string> = {
  complaint: "Reclamo",
  return: "Devolución",
  report: "Reporte",
  contact: "Consulta",
};

const MY_CASE_KIND_EN: Record<string, string> = {
  complaint: "Complaint",
  return: "Return",
  report: "Report",
  contact: "Question",
};

/** A case's kind in a language («Reclamo» / «Complaint»); «Consulta» for one not known. */
export function myCaseKind(kind: string, locale?: CoreLocaleInput): string {
  return coreLocale(locale) === "en"
    ? (MY_CASE_KIND_EN[kind] ?? "Question")
    : (MY_CASE_KIND[kind] ?? "Consulta");
}

/**
 * What the shopper's case card promises by its due day (answer_due_on, the
 * case's resolution day), the day already formatted. Only a complaint's due
 * day is the day of an answer (the written answer); a return or a contact is
 * resolved by then and a report reviewed, while their first answer comes
 * sooner (a return's in 2 working hours, as the order's page says), so they
 * never say «le respondemos» for that later day.
 */
export function myCaseDueText(kind: string, day: string, locale?: CoreLocaleInput): string {
  if (coreLocale(locale) === "en") {
    if (kind === "complaint") return `we will answer by ${day} at the latest`;
    if (kind === "report") return `we will review it by ${day} at the latest`;
    return `we will resolve it by ${day} at the latest`;
  }
  if (kind === "complaint") return `le respondemos a más tardar el ${day}`;
  if (kind === "report") return `lo revisamos a más tardar el ${day}`;
  return `lo resolvemos a más tardar el ${day}`;
}

/**
 * Whether someone at Yuntera has responded to a shopper's case: a written
 * answer, or a decision without one (a return approved in Atención without a
 * note sets responded_at, the case's first_response_at, as the console reads
 * it). Without this the shopper read «Por responder» while the same order
 * page said «Aprobada».
 */
export function myCaseResponded(item: {
  answers: readonly unknown[];
  responded_at?: string | null;
}): boolean {
  return item.answers.length > 0 || (item.responded_at ?? null) !== null;
}

/**
 * The fixed note withdraw_return_request writes on the return (20261121083200_followups.sql),
 * which reaches the shopper's case as an «answer» although nobody at Yuntera
 * wrote it: the shopper withdrew the request themselves.
 */
export const MY_CASE_WITHDRAWN_NOTE = "Usted retiró esta solicitud.";

function bodyOf(answer: unknown): string | null {
  if (typeof answer !== "object" || answer === null || !("body" in answer)) return null;
  const body = (answer as { body: unknown }).body;
  return typeof body === "string" ? body.trim() : null;
}

/** Whether the case is a return the shopper withdrew (its fixed note is among the answers). */
export function myCaseWithdrawn(item: { kind?: string; answers: readonly unknown[] }): boolean {
  return (
    item.kind === "return" &&
    item.answers.some((answer) => bodyOf(answer) === MY_CASE_WITHDRAWN_NOTE)
  );
}

/**
 * The answers someone at Yuntera wrote: a withdrawn return's own fixed note is
 * left out, so the card never says «Respuesta de …» for the shopper's own act.
 */
export function myCaseAnswers<T>(item: { kind?: string; answers: readonly T[] }): readonly T[] {
  if (!myCaseWithdrawn(item)) return item.answers;
  return item.answers.filter((answer) => bodyOf(answer) !== MY_CASE_WITHDRAWN_NOTE);
}

/**
 * Where a shopper's case stands, in words (never colour alone): the «cases»
 * words of status-words.ts for the shopper (decision 59): «Esperando nuestra
 * respuesta» while it waits for us, «En revisión» once someone has responded
 * (myCaseResponded), «Respondido» once closed with a written answer,
 * «Cerrado» when closed without one and «Retirada» for a return the shopper
 * withdrew (myCaseWithdrawn).
 */
export function myCaseStatusWord(
  item: {
    kind?: string;
    status: string;
    answers: readonly unknown[];
    responded_at?: string | null;
  },
  locale?: CoreLocaleInput,
): string {
  const withdrawn = myCaseWithdrawn(item);
  const answered =
    item.status === "closed" ? myCaseAnswers(item).length > 0 : myCaseResponded(item);
  return (
    statusWordOf("cases", item.status, {
      viewer: "shopper",
      answered,
      withdrawn,
      locale: coreLocale(locale),
    })?.word ?? item.status
  );
}

const NO_ANSWER = {
  es: {
    since: (word: string, day: string) => `${word} (desde el ${day}).`,
    noneYet: "Todavía no hay una respuesta escrita; le avisamos si la hay.",
    noneClosed: "Cerramos el caso sin una respuesta escrita.",
    reviewed: "Ya revisamos su caso.",
    nothing: "Todavía no hay respuesta. Le avisamos cuando la haya.",
    withdrawn: (day: string | null) =>
      day ? `Usted retiró esta solicitud el ${day}.` : "Usted retiró esta solicitud.",
  },
  en: {
    since: (word: string, day: string) => `${word} (since ${day}).`,
    noneYet: "There is no written answer yet; we will let you know if there is one.",
    noneClosed: "We closed the case without a written answer.",
    reviewed: "We have already looked at your case.",
    nothing: "No answer yet. We will let you know when there is one.",
    withdrawn: (day: string | null) =>
      day ? `You withdrew this request on ${day}.` : "You withdrew this request.",
  },
} as const;

/**
 * What a shopper's case card says when it has no written answer, the day of
 * the decision already formatted. A return or a report decided without a note
 * shows the decision in the shopper's words of status-words.ts («Aprobada: le
 * contactaremos para recogerlo (desde el 27 de noviembre).»), so the card
 * agrees with the order's page. A closed case never promises an answer that
 * will not come («le avisamos si la hay» is left out). A return the shopper
 * withdrew says so, on the day of the withdrawal, and nothing more.
 */
export function myCaseNoAnswerText(
  item: {
    kind: string;
    status?: string;
    answers: readonly unknown[];
    responded_at?: string | null;
    decision?: { status: string } | null;
  },
  decisionDay: string | null,
  locale?: CoreLocaleInput,
): string {
  const lang = coreLocale(locale);
  const words = NO_ANSWER[lang];
  const closed = item.status === "closed";
  if (myCaseWithdrawn(item)) return words.withdrawn(decisionDay);
  const source =
    item.kind === "return" ? "return_requests" : item.kind === "report" ? "content_reports" : null;
  const word =
    source && item.decision
      ? statusWordOf(source, item.decision.status, { viewer: "shopper", locale: lang })?.word
      : undefined;
  const after = closed ? words.noneClosed : words.noneYet;
  if (word && decisionDay) return `${words.since(word, decisionDay)} ${after}`;
  if (closed) return words.noneClosed;
  if (myCaseResponded(item)) return `${words.reviewed} ${after}`;
  return words.nothing;
}
