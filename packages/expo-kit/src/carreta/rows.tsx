/**
 * §5.23 `RowList` (`.rowlist`) and §5.17 `KeyValue` for the phone apps.
 *
 * Grouped rows of 56 pt or more: title + muted second line + chevron, a rule
 * between rows. A row that opens something is the whole target (a link with
 * `href`, a button with `onPress`); a row with neither shows only (a label and
 * its value). A link inside a phone screen is always such a row or a
 * link-button, never inline text; a row whose count is zero carries no link.
 */

import { Link, type LinkProps } from "expo-router";
import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useTheme } from "../theme/provider";
import { Icon } from "./icon";
import { ringStyle, rippleOf, textOf, useFocusRing } from "./style";

export interface RowProps {
  /** The row's words (bold when it opens something). */
  title: string;
  /** The muted second line. */
  subtitle?: string;
  /** On the left: a picture or an icon. */
  leading?: ReactNode;
  /** On the right, before the chevron: a price, a stamp, a value. */
  trailing?: ReactNode;
  /** Opens a screen. */
  href?: LinkProps["href"];
  /** Does something. */
  onPress?: () => void;
  /** A row that only shows: the title drawn muted like a term, the trailing value in ink. */
  emphasis?: "open" | "term" | "strong";
  testID?: string;
  /** Read instead of the row's words. */
  accessibilityLabel?: string;
  /** Draws no rule under the row (the last row of a group drawn by the caller). */
  last?: boolean;
  /** Keeps 16 pt inside the row's sides, for a row on a screen without a gutter. */
  inset?: boolean;
}

/** One row of a RowList. */
export function Row({
  title,
  subtitle,
  leading,
  trailing,
  href,
  onPress,
  emphasis,
  testID,
  accessibilityLabel,
  last = false,
  inset = false,
}: RowProps) {
  const theme = useTheme();
  const c = theme.colors;
  const opens = href !== undefined || onPress !== undefined;
  // §2.3: the ring inside the row (it runs to the screen's edges), followed
  // through onFocus and onBlur because a row inside a Link takes no style function.
  const ring = useFocusRing();
  const weight = emphasis === "term" ? "400" : opens || emphasis === "strong" ? "600" : "400";
  const frame: ViewStyle = {
    ...styles.row,
    borderBottomWidth: last ? 0 : 1,
    borderBottomColor: c.rule,
    paddingHorizontal: inset ? 16 : 0,
  };
  const body = (
    <>
      {leading}
      <View style={styles.text}>
        <Text
          style={[
            textOf(theme, "bodyApp", weight),
            { color: emphasis === "term" ? c.inkMuted : c.ink },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[textOf(theme, "table"), { color: c.inkMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing}
      {opens ? <Icon name="derecha" size={20} color={c.inkMuted} /> : null}
    </>
  );
  if (!opens) {
    return (
      <View testID={testID} aria-label={accessibilityLabel} style={frame}>
        {body}
      </View>
    );
  }
  const pressable = (
    <Pressable
      role={href !== undefined ? "link" : "button"}
      onPress={onPress}
      testID={testID}
      aria-label={accessibilityLabel}
      android_ripple={Platform.OS === "android" ? rippleOf(theme) : undefined}
      onFocus={ring.onFocus}
      onBlur={ring.onBlur}
      // A static style inside a Link: Link (asChild) drops a style function on the web.
      style={
        href !== undefined
          ? StyleSheet.flatten([frame, ring.visible ? ringStyle(c.focus, -6) : null])
          : ({ pressed }) => [
              frame,
              pressed && Platform.OS !== "android" ? { backgroundColor: c.band } : null,
              ring.visible ? ringStyle(c.focus, -6) : null,
            ]
      }
    >
      {body}
    </Pressable>
  );
  return href !== undefined ? (
    <Link href={href} asChild>
      {pressable}
    </Link>
  ) : (
    pressable
  );
}

export interface RowListItem extends RowProps {
  key: string;
}

export interface RowListProps {
  items: readonly RowListItem[];
  /** Names the group for a screen reader («Pedidos de hoy»). */
  label?: string;
  testID?: string;
}

/** Grouped rows (§5.23 `.rowlist`): a rule above the group and under every row. */
export function RowList({ items, label, testID }: RowListProps) {
  const theme = useTheme();
  return (
    <View
      role="list"
      aria-label={label}
      testID={testID}
      style={{ borderTopWidth: 1, borderTopColor: theme.colors.rule }}
    >
      {items.map(({ key, ...row }) => (
        <View key={key} role="listitem">
          <Row {...row} />
        </View>
      ))}
    </View>
  );
}

export interface KeyValueProps {
  /** §5.17: what is counted or shown («Pedidos por preparar»). */
  term: ReactNode;
  /** §5.17: the figure, in Epilogue (`count`), or any value. */
  value: ReactNode;
  /** §5.17: one muted line under it. */
  hint?: ReactNode;
  testID?: string;
}

/** A term and its value (§5.17 `.kv`): the phone form of next-kit `Stat`. */
export function KeyValue({ term, value, hint, testID }: KeyValueProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View testID={testID} style={styles.kv}>
      {typeof term === "string" ? (
        <Text style={[textOf(theme, "label"), { color: c.inkMuted }]}>{term}</Text>
      ) : (
        term
      )}
      {typeof value === "string" || typeof value === "number" ? (
        <Text style={[textOf(theme, "count"), { color: c.ink, fontVariant: ["tabular-nums"] }]}>
          {value}
        </Text>
      ) : (
        value
      )}
      {typeof hint === "string" ? (
        <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{hint}</Text>
      ) : (
        hint
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  text: { flex: 1, minWidth: 0, gap: 4 },
  kv: { gap: 4 },
});
