"use client";

import type { WebMessages } from "@yuntera/i18n";
import { Check, cx, FieldInput, FieldSelect, KEEP, TYPE } from "@yuntera/ui";
import { useEffect, useState } from "react";

/** The words of the factura request, from the purchase messages, plus the shared «(opcional)». */
export type InvoiceWords = Omit<
  WebMessages["purchase"]["checkout"]["invoice"],
  "freeLegend" | "freeBody"
> & { optional: string };

/**
 * The optional request for a factura in the shopper's name, for the delivery
 * fee Yuntera charges. Starts unticked: without it the shopper gets a
 * tiquete, which needs no identification. Ticked, it asks for what Hacienda
 * requires of a factura's receiver. «Cédula física/jurídica», DIMEX, NITE
 * and Hacienda stay Spanish in English (§19.3).
 */
export function InvoiceRequestFields({
  words,
  values,
  errorField,
  error,
}: {
  words: InvoiceWords;
  values?: Record<string, string>;
  /** The field the last refusal named («facturaNumero»…), if any. */
  errorField?: string;
  /** That refusal's sentence, shown above the field (§5.2, §10.2). */
  error?: string;
}) {
  const errorAt = (name: string) => (errorField === name ? error : undefined);
  const [wanted, setWanted] = useState(values?.factura === "on");
  // After a refused try, the form comes back with what was typed.
  useEffect(() => {
    setWanted(values?.factura === "on");
  }, [values]);
  // A new box and new fields whenever the form comes back, so they show what
  // was chosen (the browser resets the form once its action finishes).
  const stamp = JSON.stringify(values ?? {});

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className={cx(TYPE.section, KEEP.breakWord, "mb-2 p-0")}>{words.legend}</legend>
      <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{words.body}</p>
      <Check
        key={`factura-${stamp}`}
        id="factura"
        name="factura"
        label={words.want}
        defaultChecked={values?.factura === "on"}
        onChange={(event) => setWanted(event.target.checked)}
      />
      {wanted ? (
        <div className="grid gap-4 desk:grid-cols-2" key={`campos-${stamp}`}>
          <FieldSelect
            id="facturaTipo"
            name="facturaTipo"
            error={errorAt("facturaTipo")}
            label={words.kind}
            defaultValue={values?.facturaTipo || "fisica"}
          >
            <option value="fisica">{words.kinds.fisica}</option>
            <option value="juridica">{words.kinds.juridica}</option>
            <option value="dimex">{words.kinds.dimex}</option>
            <option value="nite">{words.kinds.nite}</option>
          </FieldSelect>
          <FieldInput
            id="facturaNumero"
            name="facturaNumero"
            error={errorAt("facturaNumero")}
            label={words.number}
            hint={words.numberHint}
            inputMode="numeric"
            autoComplete="off"
            defaultValue={values?.facturaNumero}
          />
          <FieldInput
            id="facturaNombre"
            name="facturaNombre"
            error={errorAt("facturaNombre")}
            label={words.name}
            hint={words.nameHint}
            autoComplete="name"
            defaultValue={values?.facturaNombre}
            className="desk:col-span-2"
          />
          <FieldInput
            id="facturaCorreo"
            name="facturaCorreo"
            error={errorAt("facturaCorreo")}
            type="email"
            label={words.email}
            hint={words.emailHint}
            optionalMark={words.optional}
            inputMode="email"
            autoComplete="email"
            defaultValue={values?.facturaCorreo}
            className="desk:col-span-2"
          />
        </div>
      ) : null}
    </fieldset>
  );
}
