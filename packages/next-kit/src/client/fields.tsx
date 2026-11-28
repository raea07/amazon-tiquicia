"use client";

/**
 * The form pieces of next-kit that need the client (SISTEMA.md §5.26, §5.30,
 * §5.34, §10): the result of a form with focus moved to it, the password
 * field with «Mostrar», and the typed date with «Calendario». Every word is a
 * required prop (§19.6).
 */

import {
  CarretaButton,
  cx,
  ErrorSummary,
  type ErrorSummaryItem,
  Field,
  FOCUS_RING,
  fieldDescribedBy,
  Notice,
  type RootProps,
  TYPE,
} from "@yuntera/ui";
import {
  type ChangeEventHandler,
  type InputHTMLAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { ActionState } from "../types";

/** The Carreta field box (§5.2), for the controls next-kit draws itself. */
export const FIELD_CONTROL = cx(
  "block w-full min-h-12 min-w-0 rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) px-3 text-(--yt-ink)",
  TYPE.body,
  FOCUS_RING,
  "hover:border-(--yt-ink)",
  "aria-invalid:border-3 aria-invalid:border-(--yt-danger)",
  "disabled:border-dashed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted)",
);

// ── The result of a form (§5.26) ────────────────────────────────────────────

export type FormResultProps = Omit<RootProps, "id"> & {
  /** What the Server Action answered. */
  state: ActionState;
  /**
   * §5.4, §10.3: when the answer names fields, the error summary instead of
   * the plain notice: «Revise 2 datos para continuar» and one link per field.
   */
  summary?: { title: string; errors: readonly ErrorSummaryItem[] };
};

/**
 * The result of a form, at its top (§5.26): `ok` with what was saved or
 * `err` with what to do, as one `Notice`. Focus moves to it when a new answer
 * arrives (`tabindex="-1"`, `role="status"` or `alert`); it stays until the
 * person changes a field of its form or leaves, never on a timer.
 */
export function FormResult({ state, summary, ...root }: FormResultProps) {
  const box = useRef<HTMLDivElement>(null);
  const answered = Boolean(state.error || state.ok);
  // The answer after which the person changed a field; a new answer shows again.
  const [editedAfter, setEditedAfter] = useState<ActionState | null>(null);
  // A new answer object, even with the same words, moves the focus again.
  useEffect(() => {
    if (!answered) return;
    const target = box.current?.querySelector<HTMLElement>("[tabindex='-1']");
    target?.focus({ preventScroll: false });
    const form = box.current?.closest("form") ?? null;
    if (!form) return;
    const onInput = () => setEditedAfter(state);
    form.addEventListener("input", onInput);
    return () => form.removeEventListener("input", onInput);
  }, [state, answered]);

  if (editedAfter === state) return null;
  if (summary && summary.errors.length > 0) {
    return (
      <div ref={box} className="contents">
        <ErrorSummary title={summary.title} errors={summary.errors} tabIndex={-1} {...root} />
      </div>
    );
  }
  if (state.error) {
    return (
      <div ref={box} className="contents">
        <Notice kind="err" tabIndex={-1} className="outline-offset-2" {...root}>
          {state.error}
        </Notice>
      </div>
    );
  }
  if (state.ok) {
    return (
      <div ref={box} className="contents">
        <Notice kind="ok" tabIndex={-1} className="outline-offset-2" {...root}>
          {state.ok}
        </Notice>
      </div>
    );
  }
  return null;
}

// ── Password field (§5.34) ──────────────────────────────────────────────────

export type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "id" | "children"
> & {
  id?: string;
  /** «Contraseña». */
  label: string;
  /** «Mostrar». */
  showLabel: string;
  /** «Ocultar». */
  hideLabel: string;
  hint?: string;
  error?: string | null;
  /** «(opcional)»; the field is required unless this is given. */
  optionalMark?: string;
  "data-testid"?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
};

/**
 * «Contraseña» with an outline 44 px «Mostrar» button in the field's row
 * («Ocultar» while shown; `aria-pressed`). The typed value stays when it is
 * shown or hidden.
 */
export function PasswordField({
  id: idProp,
  label,
  showLabel,
  hideLabel,
  hint,
  error,
  optionalMark,
  className,
  ...input
}: PasswordFieldProps) {
  const generated = useId();
  const id = idProp ?? generated;
  const [shown, setShown] = useState(false);
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      optionalMark={optionalMark}
      className={className}
    >
      <div className="flex items-stretch gap-2">
        <input
          id={id}
          type={shown ? "text" : "password"}
          required={!optionalMark}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, hint, error)}
          // A shown password is still not corrected or spoken by the keyboard.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={cx(FIELD_CONTROL, "flex-1")}
          {...input}
        />
        <CarretaButton
          kind="outline"
          size="sm"
          aria-pressed={shown}
          aria-controls={id}
          className="shrink-0 self-center"
          onClick={() => setShown((was) => !was)}
        >
          {shown ? hideLabel : showLabel}
        </CarretaButton>
      </div>
    </Field>
  );
}

// ── Dates typed (§5.30) ─────────────────────────────────────────────────────

export type DateFieldProps = {
  id?: string;
  name: string;
  /** The label with the format in it: «Desde (dd/mm/aaaa)». */
  label: string;
  /** «Calendario». */
  calendarLabel: string;
  hint?: string;
  /** In words, with an example: «Escriba la fecha como 25/12/2026.» */
  error?: string | null;
  optionalMark?: string;
  /** dd/mm/aaaa. */
  defaultValue?: string;
  "data-testid"?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** «2026-12-25» → «25/12/2026». */
export function isoToTyped(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** «25/12/2026» → «2026-12-25», or "" when it is not a real date. */
export function typedToIso(typed: string): string {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(typed.trim());
  if (!m) return "";
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return "";
  }
  return `${y}-${pad(mo)}-${pad(d)}`;
}

/**
 * A text field for a date (dd/mm/aaaa, numeric keyboard) and an outline
 * «Calendario» button beside it that opens the system's own picker (a hidden
 * `<input type="date">`, `showPicker()`). No calendar of our own.
 */
export function DateField({
  id: idProp,
  name,
  label,
  calendarLabel,
  hint,
  error,
  optionalMark,
  defaultValue,
  "data-testid": testId,
}: DateFieldProps) {
  const generated = useId();
  const id = idProp ?? generated;
  const text = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <Field id={id} label={label} hint={hint} error={error} optionalMark={optionalMark}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={text}
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{1,2}/\d{1,2}/\d{4}"
          required={!optionalMark}
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, hint, error)}
          data-testid={testId}
          className={cx(FIELD_CONTROL, "max-w-[12em] flex-1 tabular-nums")}
        />
        <CarretaButton
          kind="outline"
          size="sm"
          onClick={() => {
            const native = picker.current;
            if (!native) return;
            native.value = typedToIso(text.current?.value ?? "");
            try {
              native.showPicker();
            } catch {
              native.focus();
            }
          }}
        >
          {calendarLabel}
        </CarretaButton>
        <input
          ref={picker}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute size-px opacity-0"
          onChange={(event) => {
            if (text.current) text.current.value = isoToTyped(event.target.value);
            text.current?.focus();
          }}
        />
      </div>
    </Field>
  );
}
