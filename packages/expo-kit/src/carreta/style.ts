/**
 * How a Carreta component of the phone apps gets its look (SISTEMA.md §5.23).
 *
 * - Colours come only from `useTheme()` inside the component, never from a
 *   module-level StyleSheet: `StyleSheet.create` here holds sizes and layout,
 *   the colours are applied inline from the theme. Outside a ThemeProvider
 *   (every app until step 4) useTheme() answers the light theme, so a new
 *   component looks the same in an app that has not moved and, in light, in
 *   one that has.
 * - Type comes from the steps of §2 (`theme.type.<step>`) through `textOf`,
 *   which may change the weight (400–700 for Fira, 600–800 for Epilogue) but
 *   never the size or the line height (§3 rule 2).
 * - Targets are explicit: 48 for the phone apps, 56 and 64 for the driver's
 *   actions (`theme.target`).
 * - Text from the core helpers (formatPrice, formatTime, formatDay,
 *   formatQuantity) already carries U+00A0 and U+202F, so a time, an amount
 *   or a quantity never breaks over two lines (§3 rule 8); no component types
 *   those characters itself.
 */

import { useState } from "react";
import { Platform, type TextStyle, type ViewStyle } from "react-native";
import type { TextStep, Theme } from "../theme/tokens";

export type StepName = keyof Theme["type"];
export type Weight = TextStep["fontWeight"];

/** The weights each face may be drawn at (§2.4: no other weight is embedded). */
const TITLE_WEIGHTS: readonly Weight[] = ["600", "700", "800"];
const TEXT_WEIGHTS: readonly Weight[] = ["400", "500", "600", "700"];

/**
 * The text style of a type step, optionally at another weight of the same
 * face. Throws on a weight the face does not have, so a synthesised bold
 * never reaches a screen.
 */
export function textOf(theme: Theme, step: StepName, weight?: Weight): TextStyle {
  const s = theme.type[step];
  const chosen = weight ?? s.fontWeight;
  const allowed = s.fontFamily === theme.fontFamily.title ? TITLE_WEIGHTS : TEXT_WEIGHTS;
  if (!allowed.includes(chosen)) {
    throw new RangeError(`${s.fontFamily} has no weight ${chosen} (step ${String(step)})`);
  }
  return {
    fontFamily: s.fontFamily,
    fontWeight: chosen,
    fontSize: s.fontSize,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing,
  };
}

/** The pressed look of §5.1 on iOS (and the web export): 1 pt down. The inner shade is a 3 pt top edge. */
export const PRESSED_SHIFT = { transform: [{ translateY: 1 }] } as const;

/** Android's press feedback (§5.23 table): the platform ripple in ink at 12 %. */
export function rippleOf(theme: Theme) {
  return { color: withAlpha(theme.colors.ink, 0.12), foreground: true } as const;
}

/** "#1E1A16" + 0.12 → "rgba(30,26,22,0.12)". Only for the ripple and the shade. */
export function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`Not a colour: ${hex}`);
  const [r, g, b] = [m[1], m[2], m[3]].map((part) => Number.parseInt(part as string, 16));
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Root props every component takes: a testID and the words a screen reader says instead. */
export interface PhoneRootProps {
  testID?: string;
  /** Read instead of the visible words (only where the visible words are not enough). */
  accessibilityLabel?: string;
}

/*
 * The focus ring of §2.3 is drawn on :focus-visible: after the keyboard
 * moved focus, not after a tap or a click. react-native-web tells a
 * Pressable only that it is focused, so on the web export the last kind of
 * input is remembered here. On a phone the system draws its own focus.
 */
let keyboardFocus = false;
if (Platform.OS === "web" && typeof window !== "undefined") {
  window.addEventListener("keydown", () => (keyboardFocus = true), true);
  window.addEventListener("pointerdown", () => (keyboardFocus = false), true);
}

/** True when a Pressable is focused and focus came from the keyboard (web export). */
export function focusVisible(state: unknown): boolean {
  return keyboardFocus && (state as { focused?: boolean }).focused === true;
}

/** The 3 pt focus ring of §2.3; offset 2 outside a control, -6 inside a full-width row or bar. */
export function ringStyle(colour: string, offset = 2): ViewStyle {
  return { outlineWidth: 3, outlineStyle: "solid", outlineColor: colour, outlineOffset: offset };
}

/**
 * The focus ring for a Pressable whose style cannot be a function: the child
 * of an expo-router `Link asChild`, which on the web passes the child's style
 * straight to the DOM and drops a style function. Focus is followed through
 * the Pressable's own onFocus and onBlur (which Link keeps); `visible` is true
 * while it is focused and focus came from the keyboard, as `focusVisible`.
 * The caller's own onFocus and onBlur still run.
 */
export function useFocusRing<E = unknown>(
  own: { onFocus?: ((event: E) => void) | null; onBlur?: ((event: E) => void) | null } = {},
) {
  const [focused, setFocused] = useState(false);
  return {
    visible: keyboardFocus && focused,
    onFocus: (event: E) => {
      setFocused(true);
      own.onFocus?.(event);
    },
    onBlur: (event: E) => {
      setFocused(false);
      own.onBlur?.(event);
    },
  };
}
