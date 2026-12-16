"use client";

import type { District } from "@yuntera/db";
import { SelectField } from "@yuntera/ui";
import { useMemo, useState } from "react";
import { type KitLocale, kitWords } from "../language";

/**
 * Provincia → cantón → distrito, the way every Costa Rican form asks for a
 * location. The chosen district's 5-digit postal code is submitted as
 * `postalCode`. Districts we do not deliver to yet are still listed (so people
 * can find theirs) and marked. The words follow `locale` (Spanish unless
 * "en"); the place names are Costa Rica's own and stay as they are.
 */
export function DistrictPicker({
  districts,
  defaultPostalCode,
  locale,
}: {
  districts: District[];
  defaultPostalCode?: string;
  locale?: KitLocale;
}) {
  const words = kitWords(locale).district;
  const initial = districts.find((d) => d.postal_code === defaultPostalCode);
  const [province, setProvince] = useState(initial ? String(initial.province_code) : "");
  const [canton, setCanton] = useState(initial?.canton_code ?? "");
  const [postalCode, setPostalCode] = useState(initial?.postal_code ?? "");

  const provinces = useMemo(
    () => [...new Map(districts.map((d) => [d.province_code, d.province])).entries()],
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
    <div className="grid gap-4 sm:grid-cols-3">
      <SelectField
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
      </SelectField>

      <SelectField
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
      </SelectField>

      <SelectField
        label={words.district}
        name="postalCode"
        value={postalCode}
        disabled={!canton}
        onChange={(event) => setPostalCode(event.target.value)}
        hint={
          selected
            ? selected.zone_active
              ? words.served(selected.postal_code)
              : words.notServedHint(selected.postal_code)
            : undefined
        }
      >
        <option value="">{words.choose}</option>
        {options.map((d) => (
          <option key={d.postal_code} value={d.postal_code}>
            {d.district}
            {d.zone_active ? "" : words.notServed}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
