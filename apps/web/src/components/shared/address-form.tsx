"use client";

import type { District } from "@yuntera/db";
import type { WebMessages } from "@yuntera/i18n";
import { type ActionState, DistrictPicker, PinPicker } from "@yuntera/next-kit/client";
import { FieldInput, FieldTextArea } from "@yuntera/ui";
import { useActionState } from "react";
import { saveAddress } from "@/app/address-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import { useLocale } from "@/components/shell/locale";

const initial: ActionState = {};

/**
 * A delivery address the Costa Rican way, on the Carreta fields (SISTEMA.md
 * §5.2, §10). Shared by checkout and the account page.
 *
 * There is no street-and-number system to rely on, so the address has three
 * parts: the district, the "señas" a neighbour would give, and an exact point.
 * The point is what the driver navigates to. The result of the form sits at
 * its top (§5.26) and keeps what was typed. `words` are the shell's address
 * words, passed by the server page (lib/words.ts).
 */
export function AddressForm({
  districts,
  defaultName,
  defaultPostalCode,
  returnTo,
  words,
}: {
  districts: District[];
  defaultName?: string | null;
  defaultPostalCode?: string;
  returnTo: string;
  words: WebMessages["shell"]["address"];
}) {
  const [state, action] = useActionState(saveAddress, initial);
  const locale = useLocale();
  return (
    <form action={action} className="flex flex-col gap-6">
      <FormResult state={state} />
      <input type="hidden" name="siguiente" value={returnTo} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="direccion-nombre"
          label={words.recipient}
          name="recipientName"
          autoComplete="name"
          defaultValue={state.values?.recipientName ?? defaultName ?? ""}
        />
        <FieldInput
          id="direccion-telefono"
          label={words.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={words.phonePlaceholder}
          defaultValue={state.values?.phone}
          hint={words.phoneHint}
        />
      </div>

      <DistrictPicker districts={districts} defaultPostalCode={defaultPostalCode} locale={locale} />

      <FieldTextArea
        id="direccion-senas"
        label={words.senas}
        name="senas"
        rows={3}
        defaultValue={state.values?.senas}
        placeholder={words.senasPlaceholder}
        hint={words.senasHint}
      />

      <PinPicker
        legend={words.pinLegend}
        explanation={words.pinExplanation}
        emptyHint={words.pinEmptyHint}
        locale={locale}
      />

      <div>
        <ShopSubmit pendingLabel={words.saving}>{words.save}</ShopSubmit>
      </div>
    </form>
  );
}
