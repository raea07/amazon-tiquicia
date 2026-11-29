import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  COMPLAINT_PROMISE,
  complaintPromise,
  REFUND_TIME,
  refundTime,
  returnRequestedText,
  SERVICE_DAYS_NOTE,
  SERVICE_HOURS,
  SERVICE_HOURS_TEXT,
  SERVICE_TARGETS,
  type ServiceTime,
  serviceDaysNote,
  serviceHoursText,
  serviceTarget,
  serviceTimeWords,
} from "./service-times";

const ROOT = new URL("../../../", import.meta.url);
const read = (path: string) => readFileSync(fileURLToPath(new URL(path, ROOT)), "utf8");

/** The rows the support desk's migration inserts into private.case_targets. */
function migrationTargets() {
  const sql = read("supabase/migrations/20261121084700_support_cases.sql");
  const block = /insert into private\.case_targets[\s\S]*?values([\s\S]*?);\n/.exec(sql)?.[1] ?? "";
  const rows = [
    ...block.matchAll(/\('(\w+)', '([\w*]+)', (\d+), '(\w+)', (\d+), '(\w+)', '([^']+)'\)/g),
  ];
  return rows.map((m) => ({
    kind: m[1],
    topic: m[2],
    firstResponse: { amount: Number(m[3]), unit: m[4] },
    resolution: { amount: Number(m[5]), unit: m[6] },
    situation: m[7],
  }));
}

/** The desk's week in the migration (private.desk_week): one row per day it answers. */
function migrationHours() {
  const sql = read("supabase/migrations/20261121084700_support_cases.sql");
  const body =
    /create or replace function private\.desk_week\(\)[\s\S]*?as \$\$([\s\S]*?)\$\$;/.exec(
      sql,
    )?.[1] ?? "";
  return [...body.matchAll(/\((\d), time '(\d\d:\d\d)', time '(\d\d:\d\d)'\)/g)].map((m) => ({
    day: Number(m[1]),
    opens: m[2],
    closes: m[3],
  }));
}

const DAY_NUMBER: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

/** The "Service hours" table of customer-service.md: the days with hours, and the closed ones. */
function documentHours() {
  const md = read("docs/06-operations/customer-service.md");
  const section = md.split("## Service hours")[1]?.split("\n## ")[0] ?? "";
  const open: { day: number; opens: string; closes: string }[] = [];
  const closed: number[] = [];
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    const day = DAY_NUMBER[cells[1] ?? ""];
    if (cells.length < 5 || day === undefined) continue;
    if (cells[2] === "Closed") closed.push(day);
    else open.push({ day, opens: cells[2] as string, closes: cells[3] as string });
  }
  return { open, closed, holidaysClosed: /public holidays[^|\n]*closed/i.test(section) };
}

/** The "Response targets" table of customer-service.md: situation → [first, resolution]. */
function documentTargets(): Map<string, [string, string]> {
  const md = read("docs/06-operations/customer-service.md");
  const section = md.split("## Response targets")[1]?.split("\n## ")[0] ?? "";
  const out = new Map<string, [string, string]>();
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 5 || cells[1] === "Situation" || /^-+$/.test(cells[1] ?? "")) continue;
    out.set(cells[1] as string, [cells[2] as string, cells[3] as string]);
  }
  return out;
}

/** How customer-service.md writes a time ("2 working hours", "Same day"). */
function inEnglish(time: ServiceTime): RegExp {
  const one = {
    minutes: "minute",
    working_hours: "working hour",
    working_days: "working day",
    calendar_days: "calendar day",
  };
  if (time.unit === "same_day") return /same day/i;
  const word = one[time.unit];
  return new RegExp(`\\b${time.amount} ${word}${time.amount === 1 ? "" : "s"}\\b`, "i");
}

describe("service targets", () => {
  it("are the rows of private.case_targets, one for one", () => {
    expect(migrationTargets()).toEqual(
      SERVICE_TARGETS.map((x) => ({
        kind: x.kind,
        topic: x.topic,
        firstResponse: x.firstResponse,
        resolution: x.resolution,
        situation: x.situation,
      })),
    );
  });

  it("say what customer-service.md says, for every situation it names", () => {
    const doc = documentTargets();
    expect(doc.size).toBeGreaterThanOrEqual(7);
    for (const target of SERVICE_TARGETS) {
      const situation = target.situation.replace(/ \(.*\)$/, "");
      const row = [...doc.entries()].find(([name]) => name.startsWith(situation));
      expect(row, `customer-service.md has a row for ${situation}`).toBeDefined();
      const [first, resolution] = (row as [string, [string, string]])[1];
      expect(first, `${target.kind}/${target.topic} first response`).toMatch(
        inEnglish(target.firstResponse),
      );
      expect(resolution, `${target.kind}/${target.topic} resolution`).toMatch(
        inEnglish(target.resolution),
      );
    }
  });

  it("give every kind a row for any other topic", () => {
    for (const kind of ["complaint", "return", "report", "contact"] as const) {
      expect(serviceTarget(kind, "nada").topic).toBe("*");
    }
    expect(serviceTarget("return", "damaged").firstResponse).toEqual({
      amount: 2,
      unit: "working_hours",
    });
  });
});

describe("service hours", () => {
  it("are the desk's week in the migration, day for day", () => {
    expect(migrationHours()).toEqual(SERVICE_HOURS.map((x) => ({ ...x })));
  });

  it("are the Service hours table of customer-service.md, with Sunday and holidays closed", () => {
    const doc = documentHours();
    expect(doc.open).toEqual(SERVICE_HOURS.map((x) => ({ ...x })));
    const openDays = new Set(SERVICE_HOURS.map((x) => x.day));
    expect(doc.closed).toEqual([0, 1, 2, 3, 4, 5, 6].filter((d) => !openDays.has(d)));
    expect(doc.holidaysClosed, "the table says public holidays are closed").toBe(true);
  });

  it("are Monday to Friday 08:00 to 17:00 and Saturday 08:00 to 12:00 (owner decision D56)", () => {
    expect(SERVICE_HOURS).toEqual([
      { day: 1, opens: "08:00", closes: "17:00" },
      { day: 2, opens: "08:00", closes: "17:00" },
      { day: 3, opens: "08:00", closes: "17:00" },
      { day: 4, opens: "08:00", closes: "17:00" },
      { day: 5, opens: "08:00", closes: "17:00" },
      { day: 6, opens: "08:00", closes: "12:00" },
    ]);
  });

  it("are said in plain Spanish from the constant", () => {
    const plain = (text: string) => text.replace(/\u00a0/g, " ");
    expect(plain(SERVICE_HOURS_TEXT)).toBe(
      "Atendemos de lunes a viernes de 8 a. m. a 5 p. m. y los sábados de 8 a. m. al mediodía.",
    );
    expect(
      plain(
        serviceHoursText([
          { day: 1, opens: "09:00", closes: "18:30" },
          { day: 3, opens: "09:00", closes: "18:30" },
          { day: 6, opens: "08:00", closes: "12:00" },
        ]),
      ),
    ).toBe(
      "Atendemos los lunes de 9 a. m. a 6:30 p. m., los miércoles de 9 a. m. a 6:30 p. m. y los sábados de 8 a. m. al mediodía.",
    );
    expect(SERVICE_DAYS_NOTE).toMatch(/domingos y los feriados no atendemos/);
  });

  it("say noon in words and keep every other time on the clock (owner decision D58)", () => {
    const plain = (text: string) => text.replace(/\u00a0/g, " ");
    // Only a closing time of noon is said in words; noon as an opening time and
    // 12:30 keep the clock form.
    expect(
      plain(
        serviceHoursText([
          { day: 2, opens: "12:00", closes: "18:00" },
          { day: 4, opens: "08:00", closes: "12:30" },
        ]),
      ),
    ).toBe("Atendemos los martes de 12 p. m. a 6 p. m. y los jueves de 8 a. m. a 12:30 p. m.");
    // The clock keeps its no-break spaces (§3 rule 8); the words have none.
    expect(SERVICE_HOURS_TEXT).toContain("8\u00a0a.\u00a0m. al mediodía");
  });

  it("are said in plain English, noon in words", () => {
    const plain = (text: string) => text.replace(/\u00a0/g, " ");
    expect(plain(serviceHoursText(undefined, { locale: "en" }))).toBe(
      "We answer Monday to Friday from 8 am to 5 pm and Saturdays from 8 am to noon.",
    );
    expect(serviceDaysNote({ locale: "en" })).toMatch(/closed on Sundays and public holidays/);
    expect(serviceDaysNote()).toBe(SERVICE_DAYS_NOTE);
    expect(complaintPromise({ locale: "en" })).toContain("1 working day");
    expect(complaintPromise()).toBe(COMPLAINT_PROMISE);
    expect(refundTime({ locale: "en" })).toBe("8 calendar days");
    expect(SERVICE_DAYS_NOTE).toMatch(/lunes a viernes/);
  });
});

describe("the words shoppers read", () => {
  it("name each time plainly", () => {
    expect(serviceTimeWords({ amount: 1, unit: "working_days" })).toBe("1 día hábil");
    expect(serviceTimeWords({ amount: 5, unit: "working_days" })).toBe("5 días hábiles");
    expect(serviceTimeWords({ amount: 2, unit: "working_hours" })).toBe("2 horas hábiles");
    expect(serviceTimeWords({ amount: 8, unit: "calendar_days" })).toBe("8 días naturales");
    expect(serviceTimeWords({ amount: 1, unit: "same_day" })).toBe("el mismo día");
  });

  it("promise a complaint's acknowledgement and answer, and a return's answer and refund", () => {
    expect(COMPLAINT_PROMISE).toBe(
      "Le confirmamos que lo recibimos en un máximo de 1 día hábil, con un número de referencia, y le respondemos por escrito en un máximo de 5 días hábiles. Reclamar no tiene costo.",
    );
    expect(REFUND_TIME).toBe("8 días naturales");
    expect(returnRequestedText("damaged")).toBe(
      "Recibimos su solicitud. Le respondemos en un máximo de 2 horas hábiles.",
    );
    expect(returnRequestedText("withdrawal")).toBe(
      "Recibimos su solicitud. Le respondemos en un máximo de 1 día hábil.",
    );
  });
});

describe("the frozen store build (3f251c3)", () => {
  // Its return screens say "Le respondemos en un máximo de 2 días hábiles"
  // for a request staff must decide (damaged, wrong item, warranty). It cannot
  // be changed, so it must never promise less time than the target in force.
  it("never promises an answer sooner than the target", () => {
    for (const kind of ["damaged", "wrong_item", "warranty"]) {
      const target = serviceTarget("return", kind).firstResponse;
      // 2 working hours is less than 2 working days: the old words promise more time.
      expect(
        target.unit === "working_hours" || (target.unit === "working_days" && target.amount <= 2),
      ).toBe(true);
    }
  });
});
