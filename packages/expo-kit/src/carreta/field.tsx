/**
 * §5.2, §5.34 and §10 for the phone apps: the field, the tick box, the radio
 * row, the choice row and the password field.
 *
 * Field: label above (15/20 Fira 600, always visible), hint under the label
 * (muted), the error message ABOVE the input (15 Fira 600 rojo with «!»),
 * then the input: 52 pt, 2 pt edge, control radius; error = 3 pt rojo edge +
 * aria-invalid, the typed value kept; not editable = band fill, dashed edge.
 * Tick box and radio: 24 pt box, 2 pt edge, the whole row 48 pt or more; on =
 * primary fill. Choice row: radio + bold title + one sentence; selected =
 * 3 pt primary edge. Nothing starts ticked unless the screen says so.
 */

import { type ReactNode, useId, useState } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../theme/provider";
import { CarretaButton } from "./button";
import { Icon } from "./icon";
import { focusVisible, ringStyle, textOf } from "./style";

export interface CarretaTextFieldProps extends Omit<TextInputProps, "style"> {
  /** §10.1: always visible above the field; never only a placeholder. */
  label: string;
  /** §10.2: under the label. */
  hint?: string;
  /** §10.2: above the input, the same words as the error summary. */
  error?: string | null;
  /** The word after the label of an optional field («(opcional)»). Required fields carry none. */
  optionalMark?: string;
  /** Placement in a layout only. */
  style?: StyleProp<ViewStyle>;
  /** Extra content inside the field's row, after the input (the password field's «Mostrar»). */
  after?: ReactNode;
  /**
   * `codeEntry`: the 6-digit code (§5.34, `type.codeEntry`: Fira 700 32/40,
   * +0.3em), so each digit reads apart. Otherwise the app body step.
   */
  step?: "codeEntry";
  testID?: string;
}

/** A labelled text field (§5.2): label, hint, error above, then the input. */
export function CarretaTextField({
  label,
  hint,
  error,
  optionalMark,
  style,
  multiline,
  editable = true,
  after,
  step,
  ...props
}: CarretaTextFieldProps) {
  const theme = useTheme();
  const c = theme.colors;
  const id = useId().replace(/:/g, "");
  const [focused, setFocused] = useState(false);
  const { onFocus, onBlur } = props;
  return (
    <View style={[styles.field, style]}>
      <Text nativeID={`${id}-label`} style={[textOf(theme, "label"), { color: c.ink }]}>
        {label}
        {optionalMark ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{` ${optionalMark}`}</Text>
        ) : null}
      </Text>
      {hint ? (
        <Text nativeID={`${id}-hint`} style={[textOf(theme, "small"), { color: c.inkMuted }]}>
          {hint}
        </Text>
      ) : null}
      {error ? (
        <View role="alert" nativeID={`${id}-error`} style={styles.error}>
          <Icon name="alerta" size={20} color={c.danger} />
          <Text style={[textOf(theme, "label"), styles.errorText, { color: c.danger }]}>
            {error}
          </Text>
        </View>
      ) : null}
      <View style={styles.inputRow}>
        <TextInput
          aria-label={label}
          aria-labelledby={`${id}-label`}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") ||
            undefined
          }
          aria-disabled={!editable}
          editable={editable}
          placeholderTextColor={c.inkMuted}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          style={[
            textOf(theme, step ?? "bodyApp"),
            styles.input,
            multiline ? styles.multiline : null,
            {
              color: editable ? c.ink : c.inkMuted,
              backgroundColor: editable ? c.page : c.band,
              borderColor: error ? c.danger : c.edge,
              borderWidth: error ? 3 : 2,
              borderStyle: editable ? "solid" : "dashed",
            },
            focused
              ? { outlineWidth: 3, outlineStyle: "solid", outlineColor: c.focus, outlineOffset: 2 }
              : null,
          ]}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {after}
      </View>
    </View>
  );
}

export interface PasswordFieldProps
  extends Omit<CarretaTextFieldProps, "secureTextEntry" | "after"> {
  /** §5.34: the word of the button that shows the password («Mostrar»). */
  showLabel: string;
  /** §5.34: the word of the button that hides it again («Ocultar»). */
  hideLabel: string;
  /** testID of the show and hide button. */
  toggleTestID?: string;
}

/** §5.34: a password field with «Mostrar» / «Ocultar» (aria-pressed), hidden at first. */
export function PasswordField({
  showLabel,
  hideLabel,
  toggleTestID,
  ...props
}: PasswordFieldProps) {
  const [shown, setShown] = useState(false);
  return (
    <CarretaTextField
      {...props}
      secureTextEntry={!shown}
      autoCapitalize="none"
      autoCorrect={false}
      after={
        <CarretaButton
          kind="outline"
          size="sm"
          aria-pressed={shown}
          testID={toggleTestID}
          onPress={() => setShown((value) => !value)}
        >
          {shown ? hideLabel : showLabel}
        </CarretaButton>
      }
    />
  );
}

function Box({ on, radio, disabled }: { on: boolean; radio: boolean; disabled: boolean }) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View
      aria-hidden
      style={[
        styles.box,
        {
          borderRadius: radio ? 999 : 2,
          borderColor: on && !disabled ? c.primary : c.edge,
          borderStyle: disabled ? "dashed" : "solid",
          backgroundColor: disabled ? c.band : on ? c.primary : c.page,
        },
      ]}
    >
      {on && radio ? <View style={[styles.dot, { backgroundColor: c.onPrimary }]} /> : null}
      {on && !radio ? (
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Path
            d="M2.5 7.2l3 3 6-6.4"
            stroke={c.onPrimary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      ) : null}
    </View>
  );
}

export interface CheckProps {
  /** Ticked or not. A consent box starts unticked. */
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The words of the row (a string is drawn at the row's size). */
  label: ReactNode;
  /** One more line under the label. */
  description?: ReactNode;
  /** `.check .count`: the muted number at the end of a filter row. */
  count?: ReactNode;
  /** A radio row of a group (`.check.radio`): round box, a dot when on. */
  type?: "checkbox" | "radio";
  disabled?: boolean;
  testID?: string;
}

/** A tick box or radio row (§5.2 `.check`): the whole row, 48 pt or more, is the target. */
export function Check({
  checked,
  onChange,
  label,
  description,
  count,
  type = "checkbox",
  disabled = false,
  testID,
}: CheckProps) {
  const theme = useTheme();
  const c = theme.colors;
  const radio = type === "radio";
  return (
    <Pressable
      role={radio ? "radio" : "checkbox"}
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onChange(radio ? true : !checked)}
      testID={testID}
      style={(state) => [styles.check, focusVisible(state) ? ringStyle(c.focus) : null]}
    >
      <Box on={checked} radio={radio} disabled={disabled} />
      <View style={styles.checkText}>
        {typeof label === "string" ? (
          <Text style={[textOf(theme, "bodyApp"), { color: disabled ? c.inkMuted : c.ink }]}>
            {label}
          </Text>
        ) : (
          label
        )}
        {typeof description === "string" ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{description}</Text>
        ) : (
          description
        )}
      </View>
      {count !== undefined ? (
        <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

export interface ChoiceProps {
  selected: boolean;
  onSelect: () => void;
  /** §5.2: the bold title of the choice. */
  title: ReactNode;
  /** §5.2: one sentence of what happens next. */
  sentence?: ReactNode;
  disabled?: boolean;
  testID?: string;
}

/** A choice row (§5.2 `.choice`): radio + bold title + one sentence; selected = 3 pt primary edge. */
export function Choice({
  selected,
  onSelect,
  title,
  sentence,
  disabled = false,
  testID,
}: ChoiceProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onSelect}
      testID={testID}
      style={(state) => [
        styles.choice,
        {
          borderColor: selected ? c.primary : c.edge,
          borderWidth: selected ? 3 : 2,
          padding: selected ? 15 : 16,
          borderStyle: disabled ? "dashed" : "solid",
          backgroundColor: disabled ? c.band : c.page,
        },
        focusVisible(state) ? ringStyle(c.focus) : null,
      ]}
    >
      <Box on={selected} radio disabled={disabled} />
      <View style={styles.checkText}>
        {typeof title === "string" ? (
          <Text style={[textOf(theme, "bodyApp", "600"), { color: c.ink }]}>{title}</Text>
        ) : (
          title
        )}
        {typeof sentence === "string" ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{sentence}</Text>
        ) : (
          sentence
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  error: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  errorText: { flex: 1 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  multiline: { minHeight: 112 },
  check: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  checkText: { flex: 1, minWidth: 0, gap: 2 },
  box: { width: 24, height: 24, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 999 },
  choice: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 4,
  },
});
