"use client";

import type { WebMessages } from "@yuntera/i18n";
import type { ActionState } from "@yuntera/next-kit/client";
import {
  Choice,
  carretaButtonClass,
  FieldInput,
  Fieldset,
  FieldTextArea,
  Notice,
} from "@yuntera/ui";
import type { Route } from "next";
import { useActionState } from "react";
import { reportContent } from "@/app/report-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import Link from "@/components/shell/link";

const initial: ActionState = {};

/** The reasons the database takes, in the order a person thinks of them. */
const REASONS = [
  "illegal_product",
  "counterfeit",
  "unsafe",
  "misleading",
  "intellectual_property",
  "abuse",
  "other",
] as const;

/**
 * The report form (T12, SISTEMA.md §8.1 «web reportar»): the reasons as
 * choice rows (none chosen), «Cuéntenos qué pasa» (needed only for «Otro
 * problema»), the e-mail, and one primary button. The result sits at the top
 * (§5.26); once sent, the page shows the ok notice and a way back instead of
 * the form. Every word comes from the server page (`words`).
 */
export function ReportForm({
  targetType,
  targetId,
  signedIn,
  words,
  optional,
}: {
  targetType: "product" | "review" | "seller";
  targetId: string;
  signedIn: boolean;
  words: WebMessages["catalogue"]["report"];
  /** «(opcional)», the shared words' mark of a field that may stay empty. */
  optional: string;
}) {
  const [state, action] = useActionState(reportContent, initial);
  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        <Notice kind="ok">{state.ok}</Notice>
        <div>
          <Link href={"/" as Route} className={carretaButtonClass({ kind: "outline" })}>
            {words.back}
          </Link>
        </div>
      </div>
    );
  }
  return (
    // Keyed by what was sent, so the fields come back with it after a refusal.
    <form key={JSON.stringify(state.values ?? {})} action={action} className="flex flex-col gap-6">
      <FormResult state={state} />
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <Fieldset legend={words.reasonLegend}>
        {REASONS.map((reason) => (
          <Choice
            key={reason}
            id={`motivo-${reason}`}
            name="reason"
            value={reason}
            required
            defaultChecked={state.values?.reason === reason}
            title={words.reasons[reason]}
            sentence={words.reasonSentences[reason]}
          />
        ))}
      </Fieldset>
      <FieldTextArea
        id="reporte-detalles"
        label={words.details}
        name="details"
        rows={4}
        maxLength={2000}
        optionalMark={optional}
        defaultValue={state.values?.details}
        hint={words.detailsHint}
      />
      <FieldInput
        id="reporte-correo"
        label={words.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={254}
        optionalMark={signedIn ? optional : undefined}
        defaultValue={state.values?.email}
        hint={signedIn ? words.emailHintSignedIn : words.emailHintVisitor}
      />
      <div>
        <ShopSubmit pendingLabel={words.sending}>{words.send}</ShopSubmit>
      </div>
    </form>
  );
}
