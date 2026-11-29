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
import { useActionState, useState } from "react";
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
 * (§5.26); once sent, the page shows the ok notice and a way back (to the
 * reported product when the report came from its page) instead of the form. Every word comes from the server page (`words`).
 */
export function ReportForm({
  targetType,
  targetId,
  signedIn,
  words,
  optional,
  back,
}: {
  targetType: "product" | "review" | "seller";
  targetId: string;
  signedIn: boolean;
  words: WebMessages["catalogue"]["report"];
  /** «(opcional)», the shared words' mark of a field that may stay empty. */
  optional: string;
  /** Where the done state leads back to, in its Spanish form (the reported product's page, or the shop). */
  back: { href: string; label: string };
}) {
  const [state, action] = useActionState(reportContent, initial);
  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        <Notice kind="ok">{state.ok}</Notice>
        <div>
          <Link href={back.href as Route} className={carretaButtonClass({ kind: "outline" })}>
            {back.label}
          </Link>
        </div>
      </div>
    );
  }
  return (
    // Keyed by what was sent, so the fields come back with it after a refusal.
    <ReportFields
      key={JSON.stringify(state.values ?? {})}
      state={state}
      action={action}
      targetType={targetType}
      targetId={targetId}
      signedIn={signedIn}
      words={words}
      optional={optional}
    />
  );
}

/**
 * The form itself. «Cuéntenos qué pasa» is marked «(opcional)» and may stay
 * empty for every reason except «Otro problema»: once that row is chosen the
 * mark goes and the field is required (the action refuses it empty too, for
 * a browser without JavaScript).
 */
function ReportFields({
  state,
  action,
  targetType,
  targetId,
  signedIn,
  words,
  optional,
}: {
  state: ActionState;
  action: (formData: FormData) => void;
  targetType: "product" | "review" | "seller";
  targetId: string;
  signedIn: boolean;
  words: WebMessages["catalogue"]["report"];
  optional: string;
}) {
  const [reason, setReason] = useState(state.values?.reason ?? "");
  return (
    <form
      action={action}
      className="flex flex-col gap-6"
      onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name === "reason") {
          setReason(target.value);
        }
      }}
    >
      <FormResult state={state} />
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <Fieldset legend={words.reasonLegend}>
        {REASONS.map((value) => (
          <Choice
            key={value}
            id={`motivo-${value}`}
            name="reason"
            value={value}
            required
            defaultChecked={state.values?.reason === value}
            title={words.reasons[value]}
            sentence={words.reasonSentences[value]}
          />
        ))}
      </Fieldset>
      <FieldTextArea
        id="reporte-detalles"
        label={words.details}
        name="details"
        rows={4}
        maxLength={2000}
        optionalMark={reason === "other" ? undefined : optional}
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
