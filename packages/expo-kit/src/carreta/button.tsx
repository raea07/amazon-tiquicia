/**
 * §5.1 and §2.5.5 for the phone apps: the button. A verb label, a 2 pt border,
 * the control radius. Phone sizes are a prop, never inferred from the
 * platform: `default` 52, `sm` 48, `lg` 56, `driver` 56 (every driver
 * action), `driverFixed` 64 (the driver's fixed action, full width). Labels
 * wrap between words only, never inside a word, and are never cut off.
 *
 * States: pressed = 1 pt down with a 3 pt inner shade on iOS and the web
 * export, the platform ripple (ink at 12 %) on Android; focus (web export) =
 * the 3 pt ring of §2.3, in the band's own text colour on a coloured bar;
 * disabled = band fill, dashed edge, muted text, aria-disabled; loading = the
 * words of what is happening replace the label, aria-busy, a 2 pt bar under
 * the label.
 */

import { Link, type LinkProps } from "expo-router";
import type { ReactNode } from "react";
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../theme/provider";
import type { Theme } from "../theme/tokens";
import {
  focusVisible,
  PRESSED_SHIFT,
  ringStyle,
  rippleOf,
  textOf,
  useFocusRing,
  withAlpha,
} from "./style";

export type ButtonKind = "primary" | "outline" | "danger" | "onBand" | "ghostBand" | "linkButton";
export const BUTTON_KINDS: readonly ButtonKind[] = [
  "primary",
  "outline",
  "danger",
  "onBand",
  "ghostBand",
  "linkButton",
];

export type CarretaButtonSize = "default" | "sm" | "lg" | "driver" | "driverFixed";
export const CARRETA_BUTTON_SIZES: readonly CarretaButtonSize[] = [
  "default",
  "sm",
  "lg",
  "driver",
  "driverFixed",
];

/** §5.1: the smallest height of each size, in points. */
export function buttonHeight(theme: Theme, size: CarretaButtonSize): number {
  switch (size) {
    case "sm":
      return theme.target.app;
    case "lg":
    case "driver":
      return theme.target.driverAction;
    case "driverFixed":
      return theme.target.driverPrimary;
    default:
      return 52;
  }
}

/** Fill, edge, label colour and focus ring of a kind in one appearance. */
export function buttonColours(
  theme: Theme,
  kind: ButtonKind,
  disabled = false,
): { fill: string; edge: string; label: string; ring: string; dashed: boolean } {
  const c = theme.colors;
  if (disabled) {
    return { fill: c.band, edge: c.edge, label: c.inkMuted, ring: c.focus, dashed: true };
  }
  switch (kind) {
    case "primary":
      return { fill: c.primary, edge: c.primary, label: c.onPrimary, ring: c.focus, dashed: false };
    case "outline":
      return { fill: c.page, edge: c.edge, label: c.ink, ring: c.focus, dashed: false };
    case "danger":
      return { fill: c.danger, edge: c.danger, label: c.onDanger, ring: c.focus, dashed: false };
    case "onBand":
      return { fill: c.onApp, edge: c.onApp, label: c.inkFixed, ring: c.onApp, dashed: false };
    case "ghostBand":
      return {
        fill: "transparent",
        edge: c.onApp,
        label: c.onApp,
        ring: c.onApp,
        dashed: false,
      };
    case "linkButton":
      return {
        fill: "transparent",
        edge: "transparent",
        label: c.link,
        ring: c.focus,
        dashed: false,
      };
  }
}

export interface CarretaButtonProps
  extends Omit<PressableProps, "children" | "style" | "disabled" | "role"> {
  /** §5.1: what kind of action. One primary per region; danger only inside a danger zone. */
  kind: ButtonKind;
  /** §5.1 phone sizes; `default` 52. */
  size?: CarretaButtonSize;
  /** Takes the whole width of its column (`driverFixed` always does). */
  block?: boolean;
  /** What the button does, in words: «Confirmar pedido por ₡29 800», never «Continuar». */
  children: ReactNode;
  /** §5.1 loading: the words of what is happening («Agregando…»). While set, the button cannot be pressed. */
  loading?: string;
  /** An icon of §12, drawn before the label. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Opens a screen: the button becomes a link (a real link on the web export). */
  href?: LinkProps["href"];
  /** Placement in a layout only (margins, flex); never colours. */
  style?: StyleProp<ViewStyle>;
}

/** The parts of a button that do not depend on being pressed. */
function useButtonParts({
  kind,
  size = "default",
  block = false,
  disabled = false,
  loading,
}: Pick<CarretaButtonProps, "kind" | "size" | "block" | "disabled" | "loading">) {
  const theme = useTheme();
  const inactive = disabled || loading !== undefined;
  const look = buttonColours(theme, kind, disabled);
  const frame: ViewStyle = {
    minHeight: buttonHeight(theme, size),
    backgroundColor: look.fill,
    borderColor: look.edge,
    borderStyle: look.dashed ? "dashed" : "solid",
    alignSelf: block || size === "driverFixed" ? "stretch" : "flex-start",
    paddingHorizontal: kind === "linkButton" ? 8 : 16,
  };
  const label = [
    textOf(theme, size === "driverFixed" ? "buttonXl" : "buttonApp"),
    {
      color: look.label,
      textAlign: "center" as const,
      textDecorationLine: kind === "linkButton" ? ("underline" as const) : ("none" as const),
    },
  ];
  return { theme, look, frame, label, inactive };
}

/**
 * The icon and the label. While loading, the resting icon and label stay in
 * place but unseen and unheard (they keep the button's width, §5.1 «width
 * unchanged»), and the words of what is happening are drawn over them, with
 * the 2 pt bar under them. Loading words longer than the label wrap between
 * words inside that width.
 */
function Body({
  children,
  icon,
  loading,
  label,
  barColour,
}: {
  children: ReactNode;
  icon?: ReactNode;
  loading?: string;
  label: unknown;
  barColour: string;
}) {
  const busy = loading !== undefined;
  return (
    <>
      {icon && busy ? (
        <View aria-hidden style={styles.unseen}>
          {icon}
        </View>
      ) : (
        icon
      )}
      <View style={styles.labelBox}>
        <Text aria-hidden={busy || undefined} style={[label as never, busy ? styles.unseen : null]}>
          {children}
        </Text>
        {busy ? (
          <View style={styles.loadingLayer}>
            <Text style={label as never}>{loading}</Text>
            <View aria-hidden style={[styles.loadingBar, { backgroundColor: barColour }]} />
          </View>
        ) : null}
      </View>
    </>
  );
}

/** A Carreta button: 48 pt or more, announced as a button, never pressed twice while busy. */
export function CarretaButton({
  kind,
  size = "default",
  block,
  children,
  loading,
  icon,
  disabled,
  href,
  style,
  testID,
  ...props
}: CarretaButtonProps) {
  const { theme, look, frame, label, inactive } = useButtonParts({
    kind,
    size,
    block,
    disabled,
    loading,
  });
  const shade = withAlpha(theme.palette.noche, 0.25);
  // data-kind and data-size on the web export (react-native-web's dataSet),
  // for the stories run's target check; native ignores it.
  const data = { dataSet: { kind, size } } as object;
  const android = Platform.OS === "android";
  // The ring of a link-button: its style cannot be a function (see below), so
  // focus is followed through onFocus and onBlur.
  const linkRing = useFocusRing({ onFocus: props.onFocus, onBlur: props.onBlur });

  if (href !== undefined && !inactive) {
    return (
      <Link href={href} asChild>
        <Pressable
          role="link"
          testID={testID}
          {...data}
          {...props}
          onFocus={linkRing.onFocus}
          onBlur={linkRing.onBlur}
          // One flat style object: on the web, Link (asChild) passes the
          // child's style straight to the DOM, which takes no function.
          style={StyleSheet.flatten([
            styles.base,
            frame,
            linkRing.visible ? ringStyle(look.ring) : null,
            style,
          ])}
        >
          <Body label={label} barColour={look.label} icon={icon}>
            {children}
          </Body>
        </Pressable>
      </Link>
    );
  }

  return (
    <Pressable
      role="button"
      aria-disabled={inactive}
      aria-busy={loading !== undefined}
      disabled={inactive}
      testID={testID}
      {...data}
      android_ripple={android && !inactive ? rippleOf(theme) : undefined}
      style={(state) => {
        const { pressed } = state;
        const focused = focusVisible(state);
        return [
          styles.base,
          frame,
          pressed && !android && !inactive ? PRESSED_SHIFT : null,
          focused ? ringStyle(look.ring) : null,
          style,
        ];
      }}
      {...props}
    >
      {(state) => (
        <>
          {state.pressed && !android && !inactive ? (
            <View aria-hidden style={[styles.shade, { backgroundColor: shade }]} />
          ) : null}
          <Body label={label} barColour={look.label} icon={icon} loading={loading}>
            {children}
          </Body>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 2,
    borderRadius: 4,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  labelBox: { flexShrink: 1, alignItems: "center" },
  unseen: { opacity: 0 },
  loadingLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 4,
  },
  loadingBar: { height: 2, alignSelf: "stretch", opacity: 0.7 },
  shade: { position: "absolute", left: 0, right: 0, top: 0, height: 3 },
});
