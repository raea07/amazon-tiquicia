"use client";

import { CarretaButton, FieldSelect } from "@yuntera/ui";
import { type FormEvent, useId, useState } from "react";

/** One sortable column as the «Ordenar por» field offers it. */
export interface SortChoiceItem {
  key: string;
  /** The column's name, with the order in words on the current one. */
  label: string;
  /** The address that sorts by this column (the page reads `?orden=`). */
  href: string;
}

/**
 * «Ordenar por» (§5.13, §9.1): the card layout draws no head, so its sortable
 * columns are offered in a select with a button that applies the choice
 * (choosing alone never moves the page, WCAG 3.2.2). The table draws it only
 * under 40em of frame, where the head is hidden.
 */
export function SortChoice({
  label,
  apply,
  choices,
  current,
}: {
  /** «Ordenar por». */
  label: string;
  /** The button's verb: «Ordenar». */
  apply: string;
  choices: readonly SortChoiceItem[];
  /** The key sorted by now. */
  current: string;
}) {
  const id = useId();
  const [chosen, setChosen] = useState(current);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = choices.find((choice) => choice.key === chosen);
    if (target) window.location.assign(target.href);
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2" data-sort-choice="">
      <FieldSelect
        id={id}
        label={label}
        value={chosen}
        onChange={(event) => setChosen(event.target.value)}
        className="min-w-0 flex-1 basis-48"
      >
        {choices.map((choice) => (
          <option key={choice.key} value={choice.key}>
            {choice.label}
          </option>
        ))}
      </FieldSelect>
      <CarretaButton kind="outline" type="submit">
        {apply}
      </CarretaButton>
    </form>
  );
}
