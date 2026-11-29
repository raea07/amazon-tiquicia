"use client";

import { COMPLAINT_DESCRIPTION_MAX } from "@yuntera/core";
import type { ActionState } from "@yuntera/next-kit/client";
import { carretaButtonClass, FieldInput, FieldSelect, FieldTextArea } from "@yuntera/ui";
import type { Route } from "next";
import { useActionState } from "react";
import { fileComplaint } from "@/app/complaint-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import Link from "@/components/shell/link";

const initial: ActionState = {};

/** The form's words, from the page's messages (a client component never imports them). */
export interface ComplaintFormWords {
  category: string;
  chooseCategory: string;
  categories: readonly (readonly [string, string])[];
  orderNumber: string;
  orderNumberHint: string;
  description: string;
  descriptionHint: string;
  optional: string;
  submit: string;
  pending: string;
  myCases: string;
}

/** The free complaint form (T10 short form); `orderNumber` comes from the order page's link. */
export function ComplaintForm({
  orderNumber,
  words,
}: {
  orderNumber: string | null;
  words: ComplaintFormWords;
}) {
  const [state, action] = useActionState(fileComplaint, initial);
  if (state.ok) {
    return (
      <div className="flex flex-col gap-4" data-testid="complaint-filed">
        <FormResult state={state} />
        <div>
          <Link href={"/cuenta/casos" as Route} className={carretaButtonClass({ kind: "outline" })}>
            {words.myCases}
          </Link>
        </div>
      </div>
    );
  }
  return (
    // Keyed by what was sent, so the fields come back with it after a refusal.
    <form
      key={JSON.stringify(state.values ?? {})}
      action={action}
      className="flex flex-col gap-6"
      noValidate
    >
      <FormResult state={state} />
      <FieldSelect
        id="complaint-category"
        label={words.category}
        name="category"
        defaultValue={state.values?.category ?? ""}
      >
        <option value="" disabled>
          {words.chooseCategory}
        </option>
        {words.categories.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </FieldSelect>
      <FieldInput
        id="complaint-order"
        label={words.orderNumber}
        name="orderNumber"
        optionalMark={words.optional}
        autoCapitalize="characters"
        maxLength={20}
        defaultValue={state.values?.orderNumber ?? orderNumber ?? ""}
        hint={words.orderNumberHint}
      />
      <FieldTextArea
        id="complaint-description"
        label={words.description}
        name="description"
        rows={6}
        maxLength={COMPLAINT_DESCRIPTION_MAX}
        defaultValue={state.values?.description}
        hint={words.descriptionHint}
      />
      <div>
        <ShopSubmit pendingLabel={words.pending}>{words.submit}</ShopSubmit>
      </div>
    </form>
  );
}
