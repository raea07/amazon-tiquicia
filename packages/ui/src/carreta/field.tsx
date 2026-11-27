/**
 * §5.2, §5.24, §5.27, §10: fields and choices. A visible label above every
 * field, the hint under the label, the error message ABOVE the input in the
 * same words as the error summary, and the typed value kept by the caller
 * (`defaultValue` from `ActionState.values`).
 *
 * Where the pass-through attributes go: in `FieldInput`, `FieldSelect`,
 * `FieldTextArea`, `Check` and `Choice`, `id`, `data-testid`, `name` and any
 * `aria-*` or other input attribute go to the CONTROL (the element a journey
 * fills or a label names), and `className` goes to the outer element. `Field`,
 * `Fieldset` and `ScanField` put `data-testid` and `aria-*` on their outer
 * element; `ScanField` takes `inputId` and `inputTestId` for its input and
 * has no root `id`.
 */

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Icon } from "./icon";
import { type RootProps, rootAttrs } from "./root";
import { cx, FOCUS_RING, TYPE } from "./style";

/** The `aria-describedby` of a control: its error first, then its hint. */
export function fieldDescribedBy(id: string, hint?: ReactNode, error?: string | null) {
  const ids = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export interface FieldShellProps {
  /** §5.2: the control's id; the label, hint, error and the error summary link point at it. */
  id: string;
  /** §5.2: the visible label above the field («Correo»). For a typed date, with its format (§5.30). */
  label: string;
  /** §5.2: one line under the label (14, muted). */
  hint?: ReactNode;
  /** §5.2: the error, above the input, in the summary's words. Sets aria-invalid. */
  error?: string | null;
  /** §10.1: shown after the label when the field may stay empty, e.g. «(opcional)». Its presence makes the field optional. */
  optionalMark?: string;
}

export type FieldProps = RootProps &
  FieldShellProps & {
    /** The control, with `id` and `aria-describedby={fieldDescribedBy(id, hint, error)}`. */
    children: ReactNode;
  };

/** Label, hint, error and one control (§5.2). The control is passed in as children. */
export function Field({
  id,
  label,
  hint,
  error,
  optionalMark,
  children,
  className,
  ...root
}: FieldProps) {
  return (
    <div className={cx("flex flex-col gap-1", className)} {...rootAttrs(root)}>
      <label htmlFor={id} className={cx(TYPE.label, "text-(--yt-ink)")}>
        {label}
        {optionalMark ? (
          <span className="ml-1 font-normal text-(--yt-ink-muted)">{optionalMark}</span>
        ) : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          className={cx(TYPE.label, "flex items-start gap-1 text-(--yt-danger)")}
        >
          <Icon name="alerta" size={20} />
          {error}
        </p>
      ) : null}
      {children}
    </div>
  );
}

const CONTROL = cx(
  "block w-full min-h-12 rounded-(--yt-radius-control) border-2 border-(--yt-edge) bg-(--yt-page) px-3 text-(--yt-ink)",
  TYPE.body,
  FOCUS_RING,
  "hover:border-(--yt-ink)",
  "aria-invalid:border-3 aria-invalid:border-(--yt-danger)",
  "disabled:border-dashed disabled:bg-(--yt-band) disabled:text-(--yt-ink-muted)",
  // `[readonly]`, not `:read-only`: the pseudo-class also matches every <select>
  // and every disabled input, which would lose their edge (§5.2).
  "[&[readonly]]:border-(--yt-band) [&[readonly]]:bg-(--yt-band)",
);

type InputOwn = FieldShellProps & {
  /** A stable hook for the journeys (§20.5), on the control. */
  "data-testid"?: string;
  /** Places the field in a layout. */
  className?: string;
};

export type FieldInputProps = InputOwn & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

/** A labelled text input (§5.2): 48 px, 2 px edge, error 3 px rojo, aria-invalid. */
export function FieldInput({
  id,
  label,
  hint,
  error,
  optionalMark,
  className,
  ...input
}: FieldInputProps) {
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      optionalMark={optionalMark}
      className={className}
    >
      <input
        id={id}
        className={CONTROL}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        required={optionalMark ? undefined : true}
        {...input}
      />
    </Field>
  );
}

export type FieldSelectProps = InputOwn &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    /** The `<option>` elements; their words come from the caller. */
    children: ReactNode;
  };

/** A labelled select with the drawn chevron (§5.2). */
export function FieldSelect({
  id,
  label,
  hint,
  error,
  optionalMark,
  className,
  children,
  ...select
}: FieldSelectProps) {
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      optionalMark={optionalMark}
      className={className}
    >
      <div className="relative">
        <select
          id={id}
          className={cx(CONTROL, "appearance-none pr-10")}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, hint, error)}
          required={optionalMark ? undefined : true}
          {...select}
        >
          {children}
        </select>
        <Icon
          name="abajo"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-(--yt-ink)"
        />
      </div>
    </Field>
  );
}

export type FieldTextAreaProps = InputOwn & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

/** A labelled textarea, 112 px at least (§5.2). */
export function FieldTextArea({
  id,
  label,
  hint,
  error,
  optionalMark,
  className,
  ...textarea
}: FieldTextAreaProps) {
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      optionalMark={optionalMark}
      className={className}
    >
      <textarea
        id={id}
        className={cx(CONTROL, "min-h-28 py-3")}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(id, hint, error)}
        required={optionalMark ? undefined : true}
        {...textarea}
      />
    </Field>
  );
}

type CheckOwn = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "id" | "children" | "name" | "value"
> & {
  /** The control's id (its label points at it). */
  id: string;
  /** §5.2 `.check`: the words of the choice. */
  label: ReactNode;
  /** One sentence under the label (what happens when ticked). */
  description?: ReactNode;
  /** §5.2 `.check .count`: a muted number at the end of the row (a filter's matches, «12»). */
  count?: ReactNode;
  /** A stable hook for the journeys (§20.5), on the control. */
  "data-testid"?: string;
  className?: string;
};

export type CheckProps = CheckOwn &
  (
    | {
        /** §5.2 `.check`: a square box (default). */
        type?: "checkbox";
        name?: string;
        value?: string;
      }
    | {
        /** §5.2 `.check.radio`: a round box, one of a group (a sort list, a payment row without a sentence). */
        type: "radio";
        /** The group's field name. */
        name: string;
        /** The value sent. */
        value: string;
      }
  );

/**
 * A checkbox or plain radio row (§5.2, §5.27): 24 px box (round for a radio),
 * the whole row ≥ 44 px. Starts unticked unless the caller says otherwise.
 * For a radio with a bold title and a sentence, use `Choice`.
 */
export function Check({
  id,
  label,
  description,
  count,
  className,
  type = "checkbox",
  ...input
}: CheckProps) {
  return (
    <div
      className={cx(
        "flex min-h-11 items-start gap-3 py-2.5 has-disabled:text-(--yt-ink-muted)",
        className,
      )}
      data-type={type}
    >
      <input
        type={type}
        id={id}
        className={cx(
          "mt-0 size-6 shrink-0 accent-(--yt-primary)",
          type === "radio" ? "rounded-(--yt-radius-round)" : "rounded-(--yt-radius-tag)",
          FOCUS_RING,
        )}
        aria-describedby={description ? `${id}-description` : undefined}
        {...input}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <label htmlFor={id} className={cx(TYPE.body, "text-(--yt-ink)")}>
          {label}
        </label>
        {description ? (
          <p id={`${id}-description`} className={cx(TYPE.small, "text-(--yt-ink-muted)")}>
            {description}
          </p>
        ) : null}
      </div>
      {count !== undefined ? (
        <span className={cx(TYPE.small, "ml-auto text-(--yt-ink-muted) tabular-nums")}>
          {count}
        </span>
      ) : null}
    </div>
  );
}

export type ChoiceProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "id" | "children"
> & {
  /** The radio's id. */
  id: string;
  /** The group's field name. */
  name: string;
  /** The value sent. */
  value: string;
  /** §5.2 `.choice`: the bold title. */
  title: ReactNode;
  /** §5.2: one sentence of what happens next. */
  sentence?: ReactNode;
  /** A stable hook for the journeys (§20.5), on the radio. */
  "data-testid"?: string;
  className?: string;
};

/** A choice row (§5.2): radio + bold title + one sentence; chosen = 3 px ink edge. Nothing pre-selected at checkout. */
export function Choice({ id, title, sentence, className, ...input }: ChoiceProps) {
  return (
    <label
      htmlFor={id}
      className={cx(
        "flex min-h-11 cursor-pointer items-start gap-3 rounded-(--yt-radius-control) border-2 border-(--yt-edge) p-4 has-checked:border-3 has-checked:border-(--yt-ink)",
        className,
      )}
    >
      <input
        type="radio"
        id={id}
        className={cx("size-6 shrink-0 accent-(--yt-primary)", FOCUS_RING)}
        {...input}
      />
      <span className="flex flex-col">
        <span className={cx(TYPE.body, "font-semibold text-(--yt-ink)")}>{title}</span>
        {sentence ? (
          <span className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{sentence}</span>
        ) : null}
      </span>
    </label>
  );
}

export type FieldsetProps = RootProps & {
  /** §3 rule 1: the legend; at `section` in checkout (`size="section"`), `label` elsewhere. */
  legend: string;
  /** §3 rule 1: checkout fieldsets use the Epilogue `section` step. */
  size?: "label" | "section";
  /** One line under the legend. */
  hint?: ReactNode;
  /** The group's error (a choice not made), above the choices. */
  error?: string | null;
  children: ReactNode;
};

/** A group of checks or choices with its legend (§5.2). */
export function Fieldset({
  legend,
  size = "label",
  hint,
  error,
  children,
  className,
  ...root
}: FieldsetProps) {
  return (
    <fieldset
      className={cx("flex flex-col gap-2", className)}
      aria-invalid={error ? true : undefined}
      {...rootAttrs(root)}
    >
      <legend className={cx(size === "section" ? TYPE.section : TYPE.label, "text-(--yt-ink)")}>
        {legend}
      </legend>
      {hint ? <p className={cx(TYPE.small, "text-(--yt-ink-muted)")}>{hint}</p> : null}
      {error ? (
        <p className={cx(TYPE.label, "flex items-start gap-1 text-(--yt-danger)")}>
          <Icon name="alerta" />
          {error}
        </p>
      ) : null}
      {children}
    </fieldset>
  );
}

export type ScanFieldProps = Omit<RootProps, "id"> & {
  /** The input's id; the label, hint and error point at it (there is no separate root id). */
  inputId: string;
  /** §5.24: the field's name in the form. */
  name: string;
  /** §8 T17: «Escanee o escriba cualquier código». */
  label: string;
  /** §5.24: the submit's word, «Buscar» (hand scanners press Enter). */
  buttonLabel: string;
  hint?: ReactNode;
  error?: string | null;
  defaultValue?: string;
  /** A stable hook for the journeys (§20.5), on the input. */
  inputTestId?: string;
  /** A stable hook for the journeys (§20.5), on the button. */
  buttonTestId?: string;
};

/**
 * The scan field of the web field app (§5.24): typed or hand-scanned, then
 * Enter. Put it inside the `<form>` whose action reads `name`.
 */
export function ScanField({
  inputId,
  name,
  label,
  buttonLabel,
  hint,
  error,
  defaultValue,
  inputTestId,
  buttonTestId,
  className,
  ...rest
}: ScanFieldProps) {
  // Field's `id` is the input's: a root `id` passed at run time must not replace it.
  const { id: _ignored, ...root } = rest as typeof rest & { id?: string };
  return (
    <Field {...root} id={inputId} label={label} hint={hint} error={error} className={className}>
      <div className="flex">
        <input
          id={inputId}
          name={name}
          defaultValue={defaultValue}
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(inputId, hint, error)}
          data-testid={inputTestId}
          className={cx(CONTROL, "relative rounded-r-none focus-visible:z-10")}
        />
        <button
          type="submit"
          data-testid={buttonTestId}
          className={cx(
            "min-h-12 rounded-r-(--yt-radius-control) border-2 border-(--yt-primary) bg-(--yt-primary) px-4 text-(--yt-on-primary)",
            TYPE.button,
            FOCUS_RING,
          )}
        >
          {buttonLabel}
        </button>
      </div>
    </Field>
  );
}
