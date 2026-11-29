/**
 * How fast Yuntera answers and resolves, as the shopper is told it. The
 * targets themselves live in the database (private.case_targets,
 * 20261121084700_support_cases.sql), which counts every due date; this is the
 * same table in TypeScript only so the words on screen and in messages say
 * the same numbers. service-times.test.ts keeps the three equal: this table,
 * the migration's rows and the "Response targets" table of
 * docs/06-operations/customer-service.md. The desk's hours (SERVICE_HOURS)
 * are kept equal the same way: private.desk_week in the migration, which
 * counts the working hours and days of every target, and the "Service
 * hours" table of customer-service.md.
 */

import { type CoreLocaleInput, coreLocale, formatClock, weekdayName } from "./dates";
import { endSentence } from "./sentence";

export type ServiceUnit =
  | "minutes"
  | "working_hours"
  | "working_days"
  | "calendar_days"
  | "same_day";

export interface ServiceTime {
  amount: number;
  unit: ServiceUnit;
}

export interface ServiceTarget {
  kind: "complaint" | "return" | "report" | "contact";
  /** The complaint's category, the return's kind, a contact's topic, or "*". */
  topic: string;
  firstResponse: ServiceTime;
  resolution: ServiceTime;
  /** The row of customer-service.md it comes from, in that file's words. */
  situation: string;
}

const t = (amount: number, unit: ServiceUnit): ServiceTime => ({ amount, unit });

export const SERVICE_TARGETS: readonly ServiceTarget[] = [
  {
    kind: "complaint",
    topic: "*",
    firstResponse: t(1, "working_days"),
    resolution: t(5, "working_days"),
    situation: "Formal complaint",
  },
  {
    kind: "return",
    topic: "*",
    firstResponse: t(1, "working_days"),
    resolution: t(8, "calendar_days"),
    situation: "Withdrawal or return request",
  },
  {
    kind: "return",
    topic: "damaged",
    firstResponse: t(2, "working_hours"),
    resolution: t(2, "working_days"),
    situation: "Wrong, damaged or missing item",
  },
  {
    kind: "return",
    topic: "wrong_item",
    firstResponse: t(2, "working_hours"),
    resolution: t(2, "working_days"),
    situation: "Wrong, damaged or missing item",
  },
  {
    kind: "return",
    topic: "warranty",
    firstResponse: t(2, "working_hours"),
    resolution: t(2, "working_days"),
    situation: "Wrong, damaged or missing item",
  },
  {
    kind: "report",
    topic: "*",
    firstResponse: t(1, "working_days"),
    resolution: t(5, "working_days"),
    situation: "Formal complaint (reports use the same mechanism)",
  },
  {
    kind: "contact",
    topic: "delivery_today",
    firstResponse: t(15, "minutes"),
    resolution: t(1, "same_day"),
    situation: "Order out for delivery today",
  },
  {
    kind: "contact",
    topic: "delivery_problem",
    firstResponse: t(1, "same_day"),
    resolution: t(1, "same_day"),
    situation: "Delivery failed or late",
  },
  {
    kind: "contact",
    topic: "item_problem",
    firstResponse: t(2, "working_hours"),
    resolution: t(2, "working_days"),
    situation: "Wrong, damaged or missing item",
  },
  {
    kind: "contact",
    topic: "return",
    firstResponse: t(1, "working_days"),
    resolution: t(8, "calendar_days"),
    situation: "Withdrawal or return request",
  },
  {
    kind: "contact",
    topic: "payment",
    firstResponse: t(2, "working_hours"),
    resolution: t(1, "working_days"),
    situation: "Payment question",
  },
  {
    kind: "contact",
    topic: "seller",
    firstResponse: t(1, "working_days"),
    resolution: t(3, "working_days"),
    situation: "Seller question",
  },
  {
    kind: "contact",
    topic: "complaint",
    firstResponse: t(1, "working_days"),
    resolution: t(5, "working_days"),
    situation: "Formal complaint",
  },
  {
    kind: "contact",
    topic: "*",
    firstResponse: t(1, "working_days"),
    resolution: t(5, "working_days"),
    situation: "Any other question",
  },
];

/** The target of a kind of case and topic: its own row, or the kind's "*". */
export function serviceTarget(kind: ServiceTarget["kind"], topic: string): ServiceTarget {
  const own = SERVICE_TARGETS.find((x) => x.kind === kind && x.topic === topic);
  const any = SERVICE_TARGETS.find((x) => x.kind === kind && x.topic === "*");
  // Every kind has a "*" row (the test checks it).
  return (own ?? any) as ServiceTarget;
}

const WORDS: Record<"es" | "en", Record<Exclude<ServiceUnit, "same_day">, [string, string]>> = {
  es: {
    minutes: ["minuto", "minutos"],
    working_hours: ["hora hábil", "horas hábiles"],
    working_days: ["día hábil", "días hábiles"],
    calendar_days: ["día natural", "días naturales"],
  },
  en: {
    minutes: ["minute", "minutes"],
    working_hours: ["working hour", "working hours"],
    working_days: ["working day", "working days"],
    calendar_days: ["calendar day", "calendar days"],
  },
};

/** "1 día hábil", "2 horas hábiles", "8 días naturales", "el mismo día" / "1 working day", "the same day". */
export function serviceTimeWords(
  time: ServiceTime,
  opts: { locale?: CoreLocaleInput } = {},
): string {
  const locale = coreLocale(opts.locale);
  if (time.unit === "same_day") return locale === "en" ? "the same day" : "el mismo día";
  const [one, many] = WORDS[locale][time.unit];
  return `${time.amount} ${time.amount === 1 ? one : many}`;
}

const COMPLAINT = serviceTarget("complaint", "*");
const WITHDRAWAL = serviceTarget("return", "withdrawal");

/** What the help pages and the complaint form promise about a complaint. */
export const COMPLAINT_PROMISE = `Le confirmamos que lo recibimos en un máximo de ${serviceTimeWords(COMPLAINT.firstResponse)}, con un número de referencia, y le respondemos por escrito en un máximo de ${serviceTimeWords(COMPLAINT.resolution)}. Reclamar no tiene costo.`;

/** COMPLAINT_PROMISE in a language. */
export function complaintPromise(opts: { locale?: CoreLocaleInput } = {}): string {
  if (coreLocale(opts.locale) !== "en") return COMPLAINT_PROMISE;
  return `We confirm we received it within ${serviceTimeWords(COMPLAINT.firstResponse, opts)}, with a reference number, and answer in writing within ${serviceTimeWords(COMPLAINT.resolution, opts)}. Filing a complaint is free.`;
}

/** The written answer to a complaint, for the complaint's e-mail. */
export const COMPLAINT_ANSWER_TIME = serviceTimeWords(COMPLAINT.resolution);

/** The refund of a withdrawal ("8 días naturales"), for the help pages. */
export const REFUND_TIME = serviceTimeWords(WITHDRAWAL.resolution);

/** REFUND_TIME in a language ("8 calendar days"). */
export const refundTime = (opts: { locale?: CoreLocaleInput } = {}): string =>
  serviceTimeWords(WITHDRAWAL.resolution, opts);

/** When a return request still to be decided gets its answer. */
export function returnAnswerTime(kind: string): string {
  return serviceTimeWords(serviceTarget("return", kind).firstResponse);
}

/** What the shopper reads once a return request waits for staff. */
export function returnRequestedText(kind: string): string {
  return `Recibimos su solicitud. Le respondemos en un máximo de ${returnAnswerTime(kind)}.`;
}

/**
 * The desk's hours, Costa Rica time (owner decision D56, 27 November 2026):
 * the days it answers, 0 Sunday to 6 Saturday, each with its opening and
 * closing time. A day not listed is closed, and so is every public holiday.
 * Saturday is a working day for the targets above; the legal withdrawal and
 * warranty periods keep counting Monday to Friday.
 */
export interface ServiceDay {
  day: number;
  /** "08:00", 24-hour clock. */
  opens: string;
  closes: string;
}

export const SERVICE_HOURS: readonly ServiceDay[] = [
  { day: 1, opens: "08:00", closes: "17:00" },
  { day: 2, opens: "08:00", closes: "17:00" },
  { day: 3, opens: "08:00", closes: "17:00" },
  { day: 4, opens: "08:00", closes: "17:00" },
  { day: 5, opens: "08:00", closes: "17:00" },
  { day: 6, opens: "08:00", closes: "12:00" },
];

// «sábado» → «sábados»; «lunes» and «miércoles» stay as they are. English
// adds an «s» to every day: «Saturdays».
const plural = (day: string, locale: "es" | "en") =>
  locale === "en" || !day.endsWith("s") ? `${day}s` : day;

/**
 * «8 a. m.» / «8 am» for an "08:00" time, as formatClock writes it, with one
 * exception (owner decision D58): a closing time of noon is said in words,
 * «al mediodía» / «noon», because «12 p. m.» reads as midnight to many people.
 */
const clock = (time: string, locale: "es" | "en") => {
  const [hour, minute] = time.split(":").map(Number);
  return formatClock(hour as number, minute as number, { locale });
};

/** «de 8 a. m. al mediodía», «de 8 a. m. a 5 p. m.» / «from 8 am to noon». */
function span(opens: string, closes: string, locale: "es" | "en"): string {
  const noon = closes === "12:00";
  if (locale === "en")
    return `from ${clock(opens, locale)} to ${noon ? "noon" : clock(closes, locale)}`;
  return `de ${clock(opens, locale)} ${noon ? "al mediodía" : `a ${clock(closes, locale)}`}`;
}

/**
 * «Atendemos de lunes a viernes de 8 a. m. a 5 p. m. y los sábados de 8 a. m.
 * al mediodía», from SERVICE_HOURS: days in a row with the same hours are
 * one range, a day alone is said in the plural («los sábados»). In English:
 * «We answer Monday to Friday from 8 am to 5 pm and Saturdays from 8 am to
 * noon.» Noon as a closing time is said in words (D58); every other time
 * keeps the clock form, with U+00A0 inside it (§3 rule 8).
 */
export function serviceHoursText(
  hours: readonly ServiceDay[] = SERVICE_HOURS,
  opts: { locale?: CoreLocaleInput } = {},
): string {
  const locale = coreLocale(opts.locale);
  const groups: ServiceDay[][] = [];
  for (const day of [...hours].sort((a, b) => a.day - b.day)) {
    const last = groups.at(-1);
    const prev = last?.at(-1);
    if (
      last &&
      prev &&
      prev.day === day.day - 1 &&
      prev.opens === day.opens &&
      prev.closes === day.closes
    ) {
      last.push(day);
    } else {
      groups.push([day]);
    }
  }
  const name = (day: number) => weekdayName(day, { locale });
  const parts = groups.map((group) => {
    const first = group[0] as ServiceDay;
    const last = group.at(-1) as ServiceDay;
    const days =
      group.length === 1
        ? locale === "en"
          ? plural(name(first.day), locale)
          : `los ${plural(name(first.day), locale)}`
        : locale === "en"
          ? `${name(first.day)} to ${name(last.day)}`
          : `de ${name(first.day)} a ${name(last.day)}`;
    return `${days} ${span(first.opens, first.closes, locale)}`;
  });
  const and = locale === "en" ? "and" : "y";
  const list =
    parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} ${and} ${parts.at(-1)}`;
  return endSentence(`${locale === "en" ? "We answer" : "Atendemos"} ${list}`);
}

/** What the help pages say about the hours, the closed days and the periods. */
export const SERVICE_HOURS_TEXT = serviceHoursText();

/** The sentence after the hours on the help pages. */
export const SERVICE_DAYS_NOTE =
  "Los domingos y los feriados no atendemos. Para nuestros plazos de respuesta el sábado cuenta como día hábil; los plazos de la ley para devolver y para la garantía se cuentan de lunes a viernes.";

/** SERVICE_DAYS_NOTE in a language. */
export function serviceDaysNote(opts: { locale?: CoreLocaleInput } = {}): string {
  return coreLocale(opts.locale) === "en"
    ? "We are closed on Sundays and public holidays. For our response times Saturday counts as a working day; the legal periods for returns and for the warranty are counted Monday to Friday."
    : SERVICE_DAYS_NOTE;
}
