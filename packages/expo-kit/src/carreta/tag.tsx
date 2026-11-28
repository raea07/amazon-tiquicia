/**
 * §4.3 and §5.3 for the phone apps: the status stamp and the count badge, with
 * the same names and tones as packages/ui. Shape + word, never colour alone,
 * never a pill: 2 pt radius, Fira 600 13/18, wraps between words only.
 *
 * The sign is drawn (a ring, a half disc, a check, an exclamation mark, a bar),
 * not typed, so the stamp's text is its word alone: what a screen reader says
 * and what a journey reads stay the word of packages/core.
 */

import {
  type StatusKind,
  type StatusTone,
  type StatusValue,
  type StatusViewer,
  type StatusWordOptions,
  statusWord,
} from "@yuntera/core";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useTheme } from "../theme/provider";
import type { Theme } from "../theme/tokens";
import { type PhoneRootProps, textOf } from "./style";

/** The look of a stamp, as packages/ui `TagTone` (carreta.css `.tag` classes). */
export type TagTone =
  | "notYet"
  | "half"
  | "done"
  | "ok"
  | "warn"
  | "err"
  | "ended"
  | "plain"
  | "brand"
  | "discount";

export const TAG_TONES: readonly TagTone[] = [
  "notYet",
  "half",
  "done",
  "ok",
  "warn",
  "err",
  "ended",
  "plain",
  "brand",
  "discount",
];

/** The stamp tone of a status tone from packages/core (`plain` there is ○, `notYet` here). */
export function tagToneOfStatus(tone: StatusTone): TagTone {
  return tone === "plain" ? "notYet" : tone;
}

/** The sign each tone draws before its word. */
export type TagSign = "ring" | "half" | "check" | "bang" | "bar" | null;

export const SIGN_OF_TONE: Readonly<Record<TagTone, TagSign>> = {
  notYet: "ring",
  half: "half",
  done: "check",
  ok: "check",
  warn: "bang",
  err: "bang",
  ended: "bar",
  plain: null,
  brand: null,
  discount: null,
};

/** Fill, edge and text of each tone in one appearance. */
export function tagColours(
  theme: Theme,
  tone: TagTone,
  solid = false,
): { fill: string; edge: string; text: string } {
  const c = theme.colors;
  if (solid && tone === "half") return { fill: c.primary, edge: c.primary, text: c.onPrimary };
  switch (tone) {
    case "done":
    case "discount":
      return { fill: c.primary, edge: c.primary, text: c.onPrimary };
    case "ok":
      return { fill: c.success, edge: c.success, text: c.onSuccess };
    case "warn":
      return { fill: c.warning, edge: c.warning, text: c.onWarning };
    case "err":
      return { fill: c.danger, edge: c.danger, text: c.onDanger };
    case "brand":
      return { fill: c.page, edge: c.brand, text: c.brand };
    default:
      return { fill: c.page, edge: c.edge, text: c.ink };
  }
}

/** The drawn sign, in the stamp's text colour. Hidden: the word says it. */
export function TagSignMark({ sign, color }: { sign: TagSign; color: string }) {
  if (sign === null) return null;
  if (sign === "ring" || sign === "half") {
    return (
      <View aria-hidden style={[styles.ring, { borderColor: color }]}>
        {sign === "half" ? <View style={[styles.halfFill, { backgroundColor: color }]} /> : null}
      </View>
    );
  }
  if (sign === "bar") return <View aria-hidden style={[styles.bar, { backgroundColor: color }]} />;
  if (sign === "check") {
    return (
      <Svg width={10} height={10} viewBox="0 0 10 10" aria-hidden>
        <Path
          d="M1.5 5.2l2.4 2.4 4.6-5"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  }
  return (
    <Svg width={6} height={12} viewBox="0 0 6 12" aria-hidden>
      <Path d="M3 1.5v6" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={3} cy={10.4} r={1.4} fill={color} />
    </Svg>
  );
}

export interface TagProps extends PhoneRootProps {
  /** §4.3: the sign and colour of the stamp. */
  tone: TagTone;
  /** §4.3: `.half.solid`, the headline state of a screen (a half disc on primary). Only with `half`. */
  solid?: boolean;
  /** §4.3: the word, required («Por preparar»). Never a code. */
  children: ReactNode;
}

/** A stamp: a sign and its word (§4.3). Prefer `StatusTag` for a database status. */
export function Tag({ tone, solid = false, children, testID, accessibilityLabel }: TagProps) {
  const theme = useTheme();
  const look = tagColours(theme, tone, solid);
  return (
    <View
      testID={testID}
      aria-label={accessibilityLabel}
      style={[styles.tag, { backgroundColor: look.fill, borderColor: look.edge }]}
    >
      <TagSignMark sign={SIGN_OF_TONE[tone]} color={look.text} />
      <Text style={[textOf(theme, "fine", "600"), styles.word, { color: look.text }]}>
        {children}
      </Text>
    </View>
  );
}

export interface StatusTagProps<K extends StatusKind = StatusKind> extends PhoneRootProps {
  /** §4.3: which status table («order_status», «shipment_status», «stop_status» …). */
  kind: K;
  /** §4.3: the database value. */
  value: StatusValue<K>;
  /** §4.3: who is looking; the word differs by viewer. */
  viewer: StatusViewer;
  /** §19.2: the language of the word. */
  locale: "es" | "en";
  /** §4.3 derived rows: attempt count, stock, payment method, pin attempts, expiry, difference. */
  details?: Omit<StatusWordOptions, "viewer" | "locale">;
  /** §4.3: the headline state of a screen (`.half.solid`). */
  solid?: boolean;
}

/** The stamp of a database status: the sign and the word come from packages/core (§4.3). */
export function StatusTag<K extends StatusKind>({
  kind,
  value,
  viewer,
  locale,
  details,
  solid,
  ...root
}: StatusTagProps<K>) {
  const word = statusWord(kind, value, { ...details, viewer, locale });
  return (
    <Tag tone={tagToneOfStatus(word.tone)} solid={solid} {...root}>
      {word.word}
    </Tag>
  );
}

export interface CountBadgeProps extends PhoneRootProps {
  /** §5.3: the number shown (only actionable counts: cart, orders to pack, items to decide). */
  count: number;
  /** §5.3: the full words a screen reader says, «3 productos en el carrito». */
  label: string;
}

/** A noche square with a number (§5.3). The number is shown; the label is read. */
export function CountBadge({ count, label, testID }: CountBadgeProps) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      role="img"
      aria-label={label}
      style={[styles.count, { backgroundColor: theme.colors.primary }]}
    >
      <Text
        aria-hidden
        style={[
          textOf(theme, "small", "700"),
          { color: theme.colors.onPrimary, fontVariant: ["tabular-nums"] },
        ]}
      >
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    gap: 6,
    borderRadius: 2,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  word: { flexShrink: 1 },
  ring: { width: 8, height: 8, borderRadius: 999, borderWidth: 2, overflow: "hidden" },
  halfFill: { position: "absolute", left: 0, top: 0, bottom: 0, width: "50%" },
  bar: { width: 10, height: 2.5 },
  count: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
  },
});
