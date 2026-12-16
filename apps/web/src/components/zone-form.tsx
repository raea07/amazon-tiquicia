"use client";

import type { District } from "@yuntera/db";
import type { WebMessages } from "@yuntera/i18n";
import type { ActionState } from "@yuntera/next-kit/client";
import { FieldSelect } from "@yuntera/ui";
import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { setLocation } from "@/app/catalogue-actions";
import { FormResult, ShopSubmit } from "@/components/shared/forms";
import { markZonePending, ZoneUpdating } from "./zone-freshness";

const initial: ActionState = {};

/**
 * While the new zone is saved and the page behind is drawn again for it (which
 * on a slow connection takes seconds), say what is happening, not only on the
 * button.
 */
function Updating({ words }: { words: string }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return <ZoneUpdating>{words}</ZoneUpdating>;
}

type ZoneWords = WebMessages["catalogue"]["zone"];

/**
 * Provincia → cantón → distrito, the way every Costa Rican form asks for a
 * location, in the page's language (the shop's own picker: next-kit's
 * DistrictPicker writes its labels in Spanish only). The chosen district's
 * 5-digit postal code is sent as `postalCode`. Districts not served yet are
 * still listed, so people can find theirs, and marked in words.
 */
function DistrictChoice({
  districts,
  defaultPostalCode,
  words,
}: {
  districts: District[];
  defaultPostalCode?: string;
  words: ZoneWords;
}) {
  const initial = districts.find((d) => d.postal_code === defaultPostalCode);
  const [province, setProvince] = useState(initial ? String(initial.province_code) : "");
  const [canton, setCanton] = useState(initial?.canton_code ?? "");
  const [postalCode, setPostalCode] = useState(initial?.postal_code ?? "");

  const provinces = useMemo(
    () => [...new Map(districts.map((d) => [String(d.province_code), d.province])).entries()],
    [districts],
  );
  const cantons = useMemo(
    () => [
      ...new Map(
        districts
          .filter((d) => String(d.province_code) === province)
          .map((d) => [d.canton_code, d.canton]),
      ).entries(),
    ],
    [districts, province],
  );
  const options = useMemo(
    () => districts.filter((d) => d.canton_code === canton),
    [districts, canton],
  );
  const selected = districts.find((d) => d.postal_code === postalCode);

  return (
    <div className="grid gap-4 desk:grid-cols-3">
      <FieldSelect
        id="zona-provincia"
        label={words.province}
        value={province}
        onChange={(event) => {
          setProvince(event.target.value);
          setCanton("");
          setPostalCode("");
        }}
      >
        <option value="">{words.choose}</option>
        {provinces.map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </FieldSelect>

      <FieldSelect
        id="zona-canton"
        label={words.canton}
        value={canton}
        disabled={!province}
        onChange={(event) => {
          setCanton(event.target.value);
          setPostalCode("");
        }}
      >
        <option value="">{words.choose}</option>
        {cantons.map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </FieldSelect>

      <FieldSelect
        id="zona-distrito"
        label={words.district}
        name="postalCode"
        value={postalCode}
        disabled={!canton}
        onChange={(event) => setPostalCode(event.target.value)}
        hint={
          selected
            ? `${words.postalCode} ${selected.postal_code}. ${
                selected.zone_active ? words.served : words.notServed
              }`
            : undefined
        }
      >
        <option value="">{words.choose}</option>
        {options.map((d) => (
          <option key={d.postal_code} value={d.postal_code}>
            {d.zone_active ? d.district : `${d.district}${words.notServedMark}`}
          </option>
        ))}
      </FieldSelect>
    </div>
  );
}

/**
 * The one question of /zona (T12): the district, then one primary button.
 * The result of the form sits at its top (§5.26). `words` come from the
 * server page.
 */
export function ZoneForm({
  districts,
  current,
  returnTo,
  words,
}: {
  districts: District[];
  current?: string;
  returnTo: string;
  words: ZoneWords;
}) {
  const [state, action] = useActionState(setLocation, initial);
  return (
    <form
      action={action}
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        const code = new FormData(event.currentTarget).get("postalCode");
        if (typeof code === "string" && /^[1-7]\d{4}$/.test(code)) markZonePending(code);
      }}
    >
      <FormResult state={state} />
      <input type="hidden" name="siguiente" value={returnTo} />
      <DistrictChoice districts={districts} defaultPostalCode={current} words={words} />
      <Updating words={words.updating} />
      <div>
        <ShopSubmit block pendingLabel={words.saving}>
          {words.save}
        </ShopSubmit>
      </div>
    </form>
  );
}
