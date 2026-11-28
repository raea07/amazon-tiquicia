import type { ReactNode } from "react";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import { View } from "react-native";
import { CarretaTextField, Check, Choice as ChoiceRow } from "../carreta/field";

/*
 * Today's fields, drawn as the Carreta field, tick box and choice rows of
 * §5.2 with the same props: the label above, the hint under it, the error
 * ABOVE the input (§10.2), 52 pt inputs with a 2 pt edge.
 */

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  /** Always visible above the field; never only a placeholder. */
  label: string;
  hint?: string;
  error?: string | null;
  /** Shown as "(opcional)" next to the label. Required is the default and unmarked. */
  optional?: boolean;
  style?: StyleProp<ViewStyle>;
  /** `codeEntry`: the 6-digit code's type step (§5.34). */
  step?: "codeEntry";
  testID?: string;
}

/** The word today's TextField writes after the label of an optional field. Kept until step 4 ends. */
export const LEGACY_OPTIONAL_MARK = "(opcional)";

/** A labelled text field with its hint and error, announced with the label. */
export function TextField({ optional, ...props }: TextFieldProps) {
  return <CarretaTextField {...props} optionalMark={optional ? LEGACY_OPTIONAL_MARK : undefined} />;
}

/** A tick box, unticked unless the person ticks it. The whole row is the target. */
export function Checkbox({
  checked,
  onChange,
  children,
  testID,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  testID?: string;
}) {
  return <Check checked={checked} onChange={onChange} label={children} testID={testID} />;
}

export interface Choice<T extends string> {
  value: T;
  title: string;
  description?: string;
  disabled?: boolean;
  /** Said instead of the description when the choice is disabled. */
  disabledReason?: string;
}

/**
 * One choice among several, as large rows (an address, a payment method).
 * `value` starts as whatever the screen passes: null means nothing is chosen,
 * which is how checkout starts for the payment method.
 */
export function ChoiceList<T extends string>({
  label,
  choices,
  value,
  onChange,
  testID,
}: {
  label: string;
  choices: Array<Choice<T>>;
  value: T | null;
  onChange: (value: T) => void;
  testID?: string;
}) {
  return (
    <View role="radiogroup" aria-label={label} style={{ gap: 8 }} testID={testID}>
      {choices.map((choice) => (
        <ChoiceRow
          key={choice.value}
          selected={choice.value === value}
          onSelect={() => onChange(choice.value)}
          disabled={choice.disabled}
          title={choice.title}
          sentence={
            choice.disabled && choice.disabledReason ? choice.disabledReason : choice.description
          }
          testID={testID ? `${testID}-${choice.value}` : undefined}
        />
      ))}
    </View>
  );
}
