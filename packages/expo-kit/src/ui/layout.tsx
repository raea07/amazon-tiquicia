import type { LinkProps } from "expo-router";
import type { ReactNode, Ref } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  Text as RNText,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { type Edge, SafeAreaView } from "react-native-safe-area-context";
import { CARD_AS_BAND, infoRowParts, rowPropsOfListRow } from "../carreta/adapters";
import { Row } from "../carreta/rows";
import { textOf } from "../carreta/style";
import { useMovedTheme, useTheme } from "../theme/provider";
import { colors, gutter, space } from "../theme/tokens";
import { Text } from "./text";

/**
 * The frame of a screen: the page colour, the safe areas (notch, home bar),
 * room for the keyboard, an optional pull-to-refresh, and an optional footer
 * that stays at the bottom, within reach of a thumb, for the screen's main action.
 *
 * Screens under a navigation header pass `edges={["bottom"]}` (the default);
 * screens without one add "top".
 *
 * It is also the Carreta `Screen` of §5.23 (safe areas, 16 pt gutter):
 * inside a ThemeProvider (an app that has moved) the page, the footer and its
 * rule take the theme's colours, light or dark; outside one they keep
 * today's colours, so no page changes colour in this step.
 */
export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  footer,
  edges = ["bottom", "left", "right"],
  padded = true,
  scrollRef,
  testID,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: ReactNode;
  edges?: Edge[];
  padded?: boolean;
  /** The scrolling view, for a screen that brings an answer at its top into view. */
  scrollRef?: Ref<ScrollViewInstance>;
  testID?: string;
}) {
  const moved = useMovedTheme();
  const page = moved ? { backgroundColor: moved.colors.page } : null;
  const footerLook = moved
    ? { backgroundColor: moved.colors.page, borderTopColor: moved.colors.rule }
    : null;
  const refreshTint = moved ? moved.colors.ink : colors.brand;
  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      style={styles.fill}
      contentContainerStyle={[padded ? styles.padded : null, styles.grow]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            tintColor={refreshTint}
            colors={[refreshTint]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, padded ? styles.padded : null]}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={footer ? edges.filter((edge) => edge !== "bottom") : edges}
      style={[styles.page, page]}
      testID={testID}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        {body}
        {footer ? (
          <SafeAreaView edges={["bottom"]} style={[styles.footer, footerLook]}>
            {footer}
          </SafeAreaView>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Vertical rhythm between the blocks of a screen. */
export function Stack({
  gap = 4,
  children,
  style,
}: {
  gap?: keyof typeof space;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ gap: space[gap] }, style]}>{children}</View>;
}

/**
 * Today's card, drawn as a Carreta band (§5.23, §2.5.6: «Card … become rows
 * or bands»): a solid fill, no border, no radius, no shadow.
 *
 * The fill is the theme's band only inside a ThemeProvider (an app that has
 * moved). Outside one it is today's surface: the app's own text colours
 * (today's `colors.success`, `colors.inkMuted` …) were contrast-tested on
 * that surface and not on the Carreta band («el jueves 3 de diciembre» in
 * today's green reads 4.18:1 on the band, under the 4.5:1 of WCAG 1.4.3).
 */
export function Card({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const moved = useMovedTheme();
  const fill = moved ? moved.colors.band : colors.surface;
  return (
    <View style={[CARD_AS_BAND, { backgroundColor: fill }, style]} testID={testID}>
      {children}
    </View>
  );
}

/** A heading with an optional action on the right ("Ver todo"). */
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="heading" style={styles.fill}>
        {title}
      </Text>
      {action}
    </View>
  );
}

interface RowContent {
  title: string;
  subtitle?: string;
  /** Shown on the left: an image or an icon. */
  leading?: ReactNode;
  /** Shown on the right, before the chevron: a price, a badge. */
  trailing?: ReactNode;
}

/**
 * A row in a list that opens something. The whole row is the target, at
 * least 56 pt tall. Today's props, drawn as a Carreta RowList row (§5.23).
 */
export function ListRow({
  href,
  onPress,
  testID,
  ...content
}: RowContent & { href?: LinkProps["href"]; onPress?: () => void; testID?: string }) {
  return <Row {...rowPropsOfListRow({ ...content, href, onPress, testID })} />;
}

/** A row that only shows something: a label and its value, drawn as a Carreta row (§5.23). */
export function InfoRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  const theme = useTheme();
  const parts = infoRowParts({ label, value, strong });
  return (
    <Row
      title={parts.term}
      emphasis={parts.emphasis}
      trailing={
        <RNText
          style={[
            textOf(theme, "bodyApp", strong ? "600" : "400"),
            {
              color: theme.colors.ink,
              fontVariant: ["tabular-nums"],
              flexShrink: 0,
              maxWidth: "60%",
              textAlign: "right",
            },
          ]}
        >
          {value}
        </RNText>
      }
    />
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  padded: { padding: gutter, gap: space[5] },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: gutter,
    paddingTop: space[3],
    paddingBottom: space[3],
    gap: space[2],
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: space[3] },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
