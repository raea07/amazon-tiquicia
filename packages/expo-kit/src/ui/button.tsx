import { Link, type LinkProps } from "expo-router";
import type { ReactNode } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import {
  type ButtonSize,
  type ButtonVariant,
  buttonKindOf,
  buttonPropsOf,
  buttonSizeOf,
} from "../carreta/adapters";
import { CarretaButton, type CarretaButtonProps } from "../carreta/button";
import { colors, radius, touchTarget } from "../theme/tokens";
import { Text } from "./text";

export type { ButtonSize, ButtonVariant };

/** Today's props (kept until step 4 ends; §2.5.5 maps them onto the Carreta button). */
export interface LegacyButtonProps extends Omit<PressableProps, "children" | "style"> {
  /** What the button does, in words: "Confirmar pedido por ₡29 800", not "Continuar". */
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  /** While true the button cannot be pressed again and says what is happening. */
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  /**
   * Kept for today's callers. A Carreta label always wraps between words and
   * is never cut off, so this no longer changes anything.
   */
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  kind?: undefined;
}

/** Today's props, or the Carreta props of §5.1 (with `kind`). */
export type ButtonProps = LegacyButtonProps | CarretaButtonProps;

/**
 * A button of 48 pt or more, announced as a button, that cannot be pressed
 * twice while busy. With `kind` it is the Carreta button of §5.1; with
 * today's `variant` and `size` the adapter of §2.5.5 maps them (secondary →
 * outline, ghost → link-button; md → 52, sm → 48, lg → 56).
 */
export function Button(props: ButtonProps) {
  if (props.kind !== undefined) return <CarretaButton {...props} />;
  const { variant, size, loading, loadingLabel, wrap: _wrap, kind: _kind, ...rest } = props;
  return <CarretaButton {...rest} {...buttonPropsOf({ variant, size, loading, loadingLabel })} />;
}

/** A link that looks like a button: a real link on the web, a navigation on a phone. */
export function LinkButton({
  href,
  children,
  variant = "primary",
  size = "md",
  block = false,
  icon,
  wrap: _wrap,
  kind: _kind,
  style,
  ...props
}: Omit<LegacyButtonProps, "loading" | "loadingLabel" | "onPress"> & {
  href: LinkProps["href"];
}) {
  return (
    <CarretaButton
      kind={buttonKindOf(variant)}
      size={buttonSizeOf(size)}
      block={block}
      icon={icon}
      href={href}
      style={style}
      {...props}
    >
      {children}
    </CarretaButton>
  );
}

/**
 * A text link that stands on its own line, with a touch target of at least
 * 44 pt. Use it instead of a link inside a sentence, which is only as tall as
 * the text around it.
 */
export function TextLink({
  href,
  children,
  replace,
  testID,
}: {
  href: LinkProps["href"];
  children: string;
  replace?: boolean;
  testID?: string;
}) {
  return (
    <Link href={href} replace={replace} asChild>
      <Pressable role="link" style={styles.textLink} testID={testID}>
        <Text variant="smallStrong" tint="link">
          {children}
        </Text>
      </Pressable>
    </Link>
  );
}

/** A round icon-only button. `label` is what a screen reader says. */
export function IconButton({
  label,
  children,
  style,
  ...props
}: Omit<PressableProps, "children" | "style"> & {
  label: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      hitSlop={4}
      style={({ pressed }) => [
        styles.icon,
        pressed ? { backgroundColor: colors.surfaceMuted } : null,
        style,
      ]}
      {...props}
    >
      <View pointerEvents="none">{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  textLink: { minHeight: touchTarget, justifyContent: "center", alignSelf: "flex-start" },
  icon: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
