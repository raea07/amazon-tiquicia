import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_DESCRIPTION_MAX,
  COMPLAINT_DESCRIPTION_MIN,
  checkComplaint,
  complaintCategories,
  complaintFiledText,
  MY_CASE_WITHDRAWN_NOTE,
  myCaseAnswers,
  myCaseDueText,
  myCaseKind,
  myCaseNoAnswerText,
  myCaseResponded,
  myCaseStatusWord,
  myCaseWithdrawn,
} from "./complaints";

const MIGRATIONS = fileURLToPath(new URL("../../../supabase/migrations/", import.meta.url));

/** The last definition of public.file_complaint across the migrations. */
function fileComplaintSql(): string {
  let body = "";
  for (const file of readdirSync(MIGRATIONS).sort()) {
    const sql = readFileSync(`${MIGRATIONS}${file}`, "utf8");
    const match = /create or replace function public\.file_complaint\([\s\S]*?\n\$\$;/.exec(sql);
    if (match) body = match[0];
  }
  return body;
}

describe("checkComplaint", () => {
  it("asks for a category, a description and a well-formed order number", () => {
    expect(checkComplaint({ category: "", description: "Algo pasó con mi pedido." })).toMatchObject(
      {
        field: "category",
      },
    );
    expect(checkComplaint({ category: "delivery", description: " corto " })).toMatchObject({
      field: "description",
    });
    expect(checkComplaint({ category: "delivery", description: "x".repeat(4001) })).toMatchObject({
      field: "description",
    });
    expect(
      checkComplaint({ category: "delivery", description: "Llegó tarde.", orderNumber: "123" }),
    ).toMatchObject({ field: "orderNumber" });
  });

  it("trims and normalises what it passes on", () => {
    expect(
      checkComplaint({
        category: "product",
        description: "  El producto llegó roto.  ",
        orderNumber: " yt-100123 ",
      }),
    ).toEqual({
      input: {
        category: "product",
        description: "El producto llegó roto.",
        orderNumber: "YT-100123",
      },
    });
    expect(checkComplaint({ category: "other", description: "Sin pedido de por medio." })).toEqual({
      input: { category: "other", description: "Sin pedido de por medio.", orderNumber: null },
    });
  });

  it("follows file_complaint's rules", () => {
    const sql = fileComplaintSql();
    const categories = /p_category not in \(([^)]*)\)/.exec(sql)?.[1] ?? "";
    expect(categories.split(",").map((value) => value.trim().replace(/'/g, ""))).toEqual(
      COMPLAINT_CATEGORIES.map(([value]) => value),
    );
    expect(sql).toContain(
      `char_length(v_description) not between ${COMPLAINT_DESCRIPTION_MIN} and ${COMPLAINT_DESCRIPTION_MAX}`,
    );
  });
});

describe("complaintFiledText", () => {
  it("is the acknowledgement: the reference and the date of the written answer", () => {
    const text = complaintFiledText({
      reference: "0D3DE240",
      answerBy: "lunes 7 de diciembre",
    });
    expect(text).toContain("0D3DE240");
    expect(text).toContain("Este mensaje es la confirmación");
    expect(text).toContain("a más tardar el lunes 7 de diciembre");
    // No second confirmation is promised.
    expect(text.match(/a más tardar/g)).toHaveLength(1);
  });
});

describe("myCaseDueText", () => {
  it("promises an answer by the due day only for a complaint", () => {
    expect(myCaseDueText("complaint", "2 de diciembre")).toBe(
      "le respondemos a más tardar el 2 de diciembre",
    );
    for (const kind of ["return", "contact", "report", "other"]) {
      expect(myCaseDueText(kind, "2 de diciembre")).not.toContain("respondemos");
    }
    expect(myCaseDueText("return", "2 de diciembre")).toBe(
      "lo resolvemos a más tardar el 2 de diciembre",
    );
    expect(myCaseDueText("report", "2 de diciembre")).toBe(
      "lo revisamos a más tardar el 2 de diciembre",
    );
  });
});

describe("complaintCategories, checkComplaint and complaintFiledText in English", () => {
  it("keeps the values and order and translates the words", () => {
    expect(complaintCategories().map(([v]) => v)).toEqual(
      complaintCategories("en").map(([v]) => v),
    );
    expect(complaintCategories()).toBe(COMPLAINT_CATEGORIES);
    expect(complaintCategories("en")[0]).toEqual(["delivery", "The delivery"]);
    expect(checkComplaint({ category: "", description: "x" }, "en")).toEqual({
      error: "Choose what your complaint is about.",
      field: "category",
    });
    const text = complaintFiledText({ reference: "0D3DE240", answerBy: "Monday 7 December" }, "en");
    expect(text).toContain("0D3DE240");
    expect(text).toContain("by Monday 7 December at the latest");
    expect(myCaseKind("return", "en")).toBe("Return");
    expect(myCaseKind("x")).toBe("Consulta");
    expect(myCaseDueText("complaint", "Wednesday 2 December", "en")).toBe(
      "we will answer by Wednesday 2 December at the latest",
    );
  });
});

describe("myCaseStatusWord", () => {
  it("says where a shopper's case stands in the shopper's case words of status-words.ts", () => {
    // Never «Por responder», which read as if the shopper had to answer.
    expect(myCaseStatusWord({ status: "open", answers: [] })).toBe("Esperando nuestra respuesta");
    expect(myCaseStatusWord({ status: "open", answers: [] }, "en")).toBe("Waiting for our answer");
    expect(myCaseStatusWord({ status: "open", answers: [{}] })).toBe("En revisión");
    expect(myCaseStatusWord({ status: "closed", answers: [{}] })).toBe("Respondido");
    // Closed without a written answer: not «Respondido».
    expect(myCaseStatusWord({ status: "closed", answers: [] })).toBe("Cerrado");
    expect(
      myCaseStatusWord({ status: "closed", answers: [], responded_at: "2026-11-28T04:15:00Z" }),
    ).toBe("Cerrado");
    // A value the module does not know is shown as it came.
    expect(myCaseStatusWord({ status: "archived", answers: [] })).toBe("archived");
  });

  it("reads a decision without a written answer as a response, as the console does", () => {
    const approved = {
      status: "open",
      kind: "return",
      answers: [],
      responded_at: "2026-11-28T04:15:00Z",
      decision: { status: "approved" },
    };
    expect(myCaseResponded(approved)).toBe(true);
    expect(myCaseStatusWord(approved)).toBe("En revisión");
    expect(myCaseResponded({ answers: [], responded_at: null })).toBe(false);
    // The old answer without the field still reads as before.
    expect(myCaseStatusWord({ status: "open", answers: [] })).toBe("Esperando nuestra respuesta");
  });
});

describe("myCaseNoAnswerText", () => {
  it("shows the decision of a return or a report, so the card agrees with the order's page", () => {
    const base = { answers: [], responded_at: "2026-11-28T04:15:00Z" };
    expect(
      myCaseNoAnswerText(
        { ...base, kind: "return", decision: { status: "approved" } },
        "27 de noviembre",
      ),
    ).toBe(
      "Aprobada: le contactaremos para recogerlo (desde el 27 de noviembre). Todavía no hay una respuesta escrita; le avisamos si la hay.",
    );
    // The warehouse's word is never the shopper's.
    expect(
      myCaseNoAnswerText(
        { ...base, kind: "return", decision: { status: "approved" } },
        "27 de noviembre",
      ),
    ).not.toContain("por recibir");
    expect(
      myCaseNoAnswerText(
        { ...base, kind: "return", decision: { status: "approved" } },
        "Friday 27 November",
        "en",
      ),
    ).toBe(
      "Approved: we will contact you to pick it up (since Friday 27 November). There is no written answer yet; we will let you know if there is one.",
    );
    expect(
      myCaseNoAnswerText(
        { ...base, kind: "report", decision: { status: "in_review" } },
        "2 de diciembre",
      ),
    ).toBe(
      "En revisión (desde el 2 de diciembre). Todavía no hay una respuesta escrita; le avisamos si la hay.",
    );
    // Responded with no decision the screen can name.
    expect(
      myCaseNoAnswerText({ ...base, kind: "return", decision: { status: "x" } }, "1 de diciembre"),
    ).toBe("Ya revisamos su caso. Todavía no hay una respuesta escrita; le avisamos si la hay.");
    // Nobody has responded yet.
    expect(myCaseNoAnswerText({ kind: "complaint", answers: [], responded_at: null }, null)).toBe(
      "Todavía no hay respuesta. Le avisamos cuando la haya.",
    );
  });

  it("never promises an answer on a closed case", () => {
    const closed = { status: "closed", answers: [], responded_at: "2026-11-28T04:15:00Z" };
    expect(
      myCaseNoAnswerText(
        { ...closed, kind: "return", decision: { status: "rejected" } },
        "1 de diciembre",
      ),
    ).toBe("Rechazada (desde el 1 de diciembre). Cerramos el caso sin una respuesta escrita.");
    expect(myCaseNoAnswerText({ ...closed, kind: "contact" }, null)).toBe(
      "Cerramos el caso sin una respuesta escrita.",
    );
    expect(myCaseNoAnswerText({ ...closed, kind: "complaint", responded_at: null }, null)).toBe(
      "Cerramos el caso sin una respuesta escrita.",
    );
    for (const text of [
      myCaseNoAnswerText({ ...closed, kind: "contact" }, null),
      myCaseNoAnswerText({ ...closed, kind: "contact" }, null, "en"),
    ]) {
      expect(text).not.toMatch(/le avisamos|let you know/);
    }
  });
});

describe("a return the shopper withdrew", () => {
  const withdrawn = {
    kind: "return",
    status: "closed",
    responded_at: "2026-11-28T04:15:00Z",
    decision: { status: "rejected" },
    answers: [
      { body: MY_CASE_WITHDRAWN_NOTE, author: "María", created_at: "2026-11-28T04:15:00Z" },
    ],
  };

  it("matches the note the database writes when the shopper withdraws", () => {
    let body = "";
    for (const file of readdirSync(MIGRATIONS).sort()) {
      const sql = readFileSync(`${MIGRATIONS}${file}`, "utf8");
      const match =
        /create or replace function public\.withdraw_return_request\([\s\S]*?\n\$\$;/.exec(sql);
      if (match) body = match[0];
    }
    expect(body).toContain(`resolution_note = '${MY_CASE_WITHDRAWN_NOTE}'`);
  });

  it("reads «Retirada», shows no answer of its own and says when", () => {
    expect(myCaseWithdrawn(withdrawn)).toBe(true);
    expect(myCaseStatusWord(withdrawn)).toBe("Retirada");
    expect(myCaseStatusWord(withdrawn, "en")).toBe("Withdrawn");
    expect(myCaseAnswers(withdrawn)).toEqual([]);
    expect(myCaseNoAnswerText(withdrawn, "28 de noviembre")).toBe(
      "Usted retiró esta solicitud el 28 de noviembre.",
    );
    expect(myCaseNoAnswerText(withdrawn, "Saturday 28 November", "en")).toBe(
      "You withdrew this request on Saturday 28 November.",
    );
  });

  it("keeps a written answer staff added, and reads a decided return as before", () => {
    const answered = {
      ...withdrawn,
      answers: [...withdrawn.answers, { body: "Le escribimos por correo.", author: "Ana" }],
    };
    expect(myCaseAnswers(answered)).toEqual([answered.answers[1]]);
    expect(myCaseStatusWord(answered)).toBe("Retirada");
    const rejected = { ...withdrawn, answers: [{ body: "No aplica la garantía." }] };
    expect(myCaseWithdrawn(rejected)).toBe(false);
    expect(myCaseStatusWord(rejected)).toBe("Respondido");
    // The note on another kind of case is not a withdrawal.
    expect(myCaseWithdrawn({ ...withdrawn, kind: "complaint" })).toBe(false);
  });
});
