import {
  formatDay,
  myCaseAnswers,
  myCaseDueText,
  myCaseKind,
  myCaseNoAnswerText,
  myCaseResponded,
  myCaseStatusWord,
  myCaseWithdrawn,
} from "@yuntera/core";
import type { MyCase } from "@yuntera/db";
import type { Locale, WebMessages } from "@yuntera/i18n";
import { cx, stepWithWeight, Tag, TYPE } from "@yuntera/ui";
import type { Route } from "next";
import Link from "@/components/shell/link";

/** The stamp of a shopper's case: its sign follows the shopper's word (§4.3). */
function caseTone(item: MyCase): "notYet" | "half" | "ok" | "ended" {
  if (item.status === "closed") {
    return !myCaseWithdrawn(item) && myCaseAnswers(item).length > 0 ? "ok" : "ended";
  }
  return myCaseResponded(item) ? "half" : "notYet";
}

/**
 * The shopper's cases with the answers staff wrote to them (my_cases): in
 * «Sus consultas» and on an order's page. Each case is one row under a rule:
 * its kind and reference, its stamp, since when, the order (a 44 px link) and
 * when we answer, then the answers as text a person wrote (never markup). A
 * return the shopper withdrew shows its own sentence, not their fixed note as
 * an «answer» (myCaseAnswers).
 */
export function CaseAnswers({
  cases,
  showOrder,
  words,
  locale,
  now,
  label,
  heading = "h3",
}: {
  cases: MyCase[];
  showOrder: boolean;
  words: WebMessages["orders"];
  locale: Locale;
  now: Date;
  /** The list's accessible name. */
  label: string;
  /** The level of each case's title: h2 on «Sus consultas», h3 inside the order's section. */
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  const w = words.cases;
  // A date in a sentence: the long form; in a list's meta line, the short one (§10.4).
  const short = (at: string) => formatDay(at, { now, locale });
  const long = (at: string) => formatDay(at, { form: "long", locale });
  return (
    <ul
      aria-label={label}
      className="m-0 flex list-none flex-col border-t border-(--yt-rule) p-0"
      data-testid="case-answers"
    >
      {cases.map((item) => {
        const answers = myCaseAnswers(item);
        return (
          <li
            key={item.id}
            className="flex flex-col gap-2 border-b border-(--yt-rule) py-4"
            data-testid="case-answer"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Heading className={cx(TYPE.h3, "[overflow-wrap:anywhere]")}>
                {myCaseKind(item.kind, locale)} {item.reference}
              </Heading>
              <Tag tone={caseTone(item)}>{myCaseStatusWord(item, locale)}</Tag>
            </div>
            <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
              {w.since(long(item.created_at))}
              {item.status === "open"
                ? ` · ${myCaseDueText(item.kind, long(item.answer_due_on), locale)}`
                : ""}
            </p>
            {showOrder && item.order_number ? (
              <div>
                <Link
                  href={`/pedidos/${item.order_number}` as Route}
                  className={cx(
                    stepWithWeight("small", "font-semibold"),
                    "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline underline-offset-3",
                  )}
                >
                  {w.orderLink(item.order_number)}
                </Link>
              </div>
            ) : null}
            {answers.length === 0 ? (
              <p className={cx(TYPE.body, "text-(--yt-ink-muted)")} data-testid="case-no-answer">
                {myCaseNoAnswerText(item, item.decision ? long(item.decision.at) : null, locale)}
              </p>
            ) : (
              <ol className="m-0 flex list-none flex-col gap-3 p-0">
                {answers.map((answer) => (
                  <li key={answer.created_at} className="flex flex-col gap-1 bg-(--yt-band) p-4">
                    <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
                      {w.answerBy(answer.author, short(answer.created_at))}
                    </p>
                    <p className={cx(TYPE.body, "whitespace-pre-line [overflow-wrap:anywhere]")}>
                      {answer.body}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ul>
  );
}
