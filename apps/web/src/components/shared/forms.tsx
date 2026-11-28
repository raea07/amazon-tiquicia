"use client";

/**
 * The form pieces of the shop, on the Carreta components (SISTEMA.md §5.1,
 * §5.2, §5.26, §10). Every page group builds its forms from these and the
 * fields of packages/ui (`Field`, `FieldInput`, `FieldSelect`,
 * `FieldTextArea`, `Check`, `Choice`, `Fieldset`, `ErrorSummary`):
 *
 *   <form action={action}>
 *     <FormResult state={state} />           // §5.26: at the top of the form
 *     <Field id="x" label={words.…} error={…}><FieldInput id="x" name="x" … /></Field>
 *     <ShopSubmit kind="primary" pendingLabel={words.…}>{words.…}</ShopSubmit>
 *   </form>
 *
 * `FormMessage` and `SubmitButton` are today's names, kept so pages that have
 * not moved yet keep working; a rebuilt page uses `FormResult` (at the top)
 * and `ShopSubmit` (every word from the messages, no default).
 */

import { type ButtonKind, CarretaButton, type CarretaButtonSize } from "@yuntera/ui";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export { FormMessage, FormResult, SubmitButton } from "@yuntera/next-kit/client";

/**
 * The submit button of a shop form (§5.1): its words say what it does, and
 * while the form is sent it shows `pendingLabel` («Guardando…»), is busy and
 * cannot be pressed twice. One primary per form; «Guardar sin enviar» and
 * the like are `outline`.
 */
export function ShopSubmit({
  children,
  pendingLabel,
  kind = "primary",
  size,
  block,
  name,
  value,
  "data-testid": testId,
}: {
  children: ReactNode;
  pendingLabel: string;
  kind?: ButtonKind;
  size?: CarretaButtonSize;
  block?: boolean;
  name?: string;
  value?: string;
  "data-testid"?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <CarretaButton
      type="submit"
      kind={kind}
      size={size}
      block={block}
      name={name}
      value={value}
      disabled={pending}
      loading={pending ? pendingLabel : undefined}
      data-testid={testId}
    >
      {children}
    </CarretaButton>
  );
}
