"use client";

import type { District } from "@yuntera/db";
import type { WebMessages } from "@yuntera/i18n";
import { type ActionState, DistrictPicker } from "@yuntera/next-kit/client";
import { useActionState } from "react";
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
  words: WebMessages["catalogue"]["zone"];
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
      <DistrictPicker districts={districts} defaultPostalCode={current} />
      <Updating words={words.updating} />
      <div>
        <ShopSubmit block pendingLabel={words.saving}>
          {words.save}
        </ShopSubmit>
      </div>
    </form>
  );
}
