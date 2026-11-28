/**
 * §5.23 and §5.22 for the phone apps: the parts of the app frame.
 *
 * - `StackHeader` (`.nav-h`): back = chevron + the previous screen's word on
 *   iOS (an arrow with no word on Android, named «Volver a …»), the title
 *   17/24 Fira 600 (centred on iOS, left on Android), one action with a word.
 * - `AppBar` (`.app-top`): the identity bar of vende (cacao), ruta (añil)
 *   and bodega (cal + 3 pt ink rule). Inicio shows the lockup; the other tab
 *   roots show the tab word as the title (h3 18/24).
 * - `TabBar`: 3–5 tabs, a 24 pt icon and one word (13/18), current = ink +
 *   bold + 3 pt top bar; a badge on the icon's top right corner, never over
 *   the word. The label stays on one line, grows with the system text up to
 *   1.6× and then shrinks to fit, never under 13.
 * - `SegmentedViews`: the phone form of a tabs row, 2 to 4 views as 48 pt
 *   buttons in one bordered group; it wraps at large text, never scrolls.
 * - `Lockup`: the mark, the wordmark and the descriptor; 48 pt target.
 *
 * Colours only from useTheme(); the focus ring on a coloured bar is the bar's
 * own text colour (§2.3).
 */

import { markGeometry } from "@yuntera/brand";
import { Link, type LinkProps } from "expo-router";
import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { useTheme } from "../theme/provider";
import type { Theme } from "../theme/tokens";
import { Icon, type IconName } from "./icon";
import { focusVisible, ringStyle, rippleOf, textOf, useFocusRing } from "./style";

const ringOf = (colour: string) =>
  ({ outlineWidth: 3, outlineStyle: "solid", outlineColor: colour, outlineOffset: -6 }) as const;

const isFocused = focusVisible;

export interface HeaderAction {
  /** The word of the action (never an icon alone). */
  label: string;
  onPress: () => void;
  testID?: string;
}

export interface StackHeaderProps {
  /** §5.23: names the screen or its category; the content's own heading is inside the body. */
  title: string;
  /**
   * §5.23: back to the previous screen. `label` is its word on iOS («Pedidos»);
   * `accessibilityLabel` names the Android arrow («Volver a Pedidos»).
   */
  back?: { label: string; accessibilityLabel: string; onPress: () => void; testID?: string };
  /** One action with a word; never one that repeats a tab. */
  action?: HeaderAction;
  /** Draw as on Android (the platform decides when not given). */
  platform?: "ios" | "android";
  testID?: string;
}

/** The header of a screen pushed above a tab root (§5.23 `.nav-h`). */
export function StackHeader({ title, back, action, platform, testID }: StackHeaderProps) {
  const theme = useTheme();
  const c = theme.colors;
  const android = (platform ?? (Platform.OS === "android" ? "android" : "ios")) === "android";
  return (
    <View
      testID={testID}
      style={[styles.navH, { borderBottomColor: c.rule, backgroundColor: c.page }]}
    >
      <View style={[styles.navSide, android ? styles.navSideAndroid : null]}>
        {back ? (
          <Pressable
            role="link"
            aria-label={android ? back.accessibilityLabel : undefined}
            onPress={back.onPress}
            testID={back.testID}
            style={(state) => [styles.back, isFocused(state) ? ringOf(c.focus) : null]}
          >
            <Icon name="izquierda" size={24} color={c.link} />
            {android ? null : (
              <Text style={[textOf(theme, "bodyApp"), { color: c.link }]}>{back.label}</Text>
            )}
          </Pressable>
        ) : null}
      </View>
      <Text
        role="heading"
        aria-level={1}
        style={[
          textOf(theme, "bodyApp", "600"),
          styles.navTitle,
          { color: c.ink, textAlign: android ? "left" : "center" },
        ]}
      >
        {title}
      </Text>
      <View style={[styles.navSide, styles.navEnd, android ? styles.navSideAndroid : null]}>
        {action ? (
          <Pressable
            role="button"
            onPress={action.onPress}
            testID={action.testID}
            style={(state) => [styles.navAction, isFocused(state) ? ringOf(c.focus) : null]}
          >
            <Text style={[textOf(theme, "bodyApp"), { color: c.link }]}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export type IdentityApp = "seller" | "driver" | "warehouse";

/** The bar colour, its text colour and its bottom rule (§5.23, §2.1). */
export function appBarLook(theme: Theme, app: IdentityApp) {
  const c = theme.colors;
  if (app === "warehouse") return { fill: c.appWarehouse, text: c.ink, rule: c.ink };
  return { fill: app === "seller" ? c.appSeller : c.appDriver, text: c.onApp, rule: null };
}

export interface AppBarProps {
  /** Whose identity: vende (cacao), ruta (añil), bodega (cal with an ink rule). */
  app: IdentityApp;
  /** The tab word on a tab root other than Inicio («Pedidos»). */
  title?: string;
  /** Inicio only: the lockup, instead of the title. */
  lockup?: ReactNode;
  /** One or two actions at the end, each with a word (on-band or ghost-band buttons). */
  end?: ReactNode;
  /** Under the status bar: the bar's colour fills the top safe area. Default true. */
  safeTop?: boolean;
  testID?: string;
}

/** The identity bar of a tab root (§5.23 `.app-top`). */
export function AppBar({ app, title, lockup, end, safeTop = true, testID }: AppBarProps) {
  const theme = useTheme();
  const look = appBarLook(theme, app);
  const insets = useSafeAreaInsets();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: look.fill,
        paddingTop: safeTop ? insets.top : 0,
        borderBottomWidth: look.rule ? 3 : 0,
        borderBottomColor: look.rule ?? undefined,
      }}
    >
      <View style={styles.appInner}>
        {lockup ?? null}
        {title ? (
          <Text
            role="heading"
            aria-level={1}
            style={[textOf(theme, "h3"), styles.appTitle, { color: look.text }]}
          >
            {title}
          </Text>
        ) : null}
        {end ? <View style={styles.appEnd}>{end}</View> : null}
      </View>
    </View>
  );
}

export interface TabBarItem {
  key: string;
  /** One word («Carrito»). */
  label: string;
  icon: IconName;
  current: boolean;
  onPress: () => void;
  /** Only for an actionable count; its label is added to the tab's name («Carrito, 3 productos»). */
  badge?: { count: number; label: string };
  testID?: string;
}

export interface TabBarProps {
  items: readonly TabBarItem[];
  /** Names the bar for a screen reader («Secciones»). */
  label: string;
  /** Adds the bottom safe area under the bar. Default true. */
  safeBottom?: boolean;
  testID?: string;
}

/** The bottom tab bar (§5.23). */
export function TabBar({ items, label, safeBottom = true, testID }: TabBarProps) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  return (
    <View
      role="tablist"
      aria-label={label}
      testID={testID}
      style={[
        styles.tabbar,
        {
          borderTopColor: c.rule,
          backgroundColor: c.page,
          paddingBottom: safeBottom ? insets.bottom : 0,
        },
      ]}
    >
      {items.map((item) => (
        <Pressable
          key={item.key}
          role="tab"
          aria-selected={item.current}
          aria-label={item.badge ? `${item.label}, ${item.badge.label}` : item.label}
          onPress={item.onPress}
          testID={item.testID}
          android_ripple={Platform.OS === "android" ? rippleOf(theme) : undefined}
          style={(state) => [
            styles.tab,
            { borderTopColor: item.current ? c.ink : "transparent" },
            isFocused(state) ? ringOf(c.focus) : null,
          ]}
        >
          <View style={styles.tabIcon}>
            <Icon name={item.icon} size={24} color={item.current ? c.ink : c.inkMuted} />
            {item.badge ? (
              <View style={styles.tabBadge} aria-hidden>
                <Text
                  style={[
                    textOf(theme, "fine", "700"),
                    styles.tabBadgeText,
                    { backgroundColor: c.primary, color: c.onPrimary },
                  ]}
                >
                  {item.badge.count}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.6}
            minimumFontScale={13 / (13 * 1.6)}
            style={[
              textOf(theme, "fine", item.current ? "700" : "500"),
              { color: item.current ? c.ink : c.inkMuted, textAlign: "center" },
            ]}
          >
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export interface SegmentedItem {
  key: string;
  label: string;
  current: boolean;
  onPress: () => void;
  testID?: string;
}

export interface SegmentedViewsProps {
  /** Names the group («Vistas del inventario»). */
  label: string;
  /** 2 to 4 views. */
  items: readonly SegmentedItem[];
  testID?: string;
}

/** Saved views on a phone list (§5.23 `SegmentedViews`): wraps, never scrolls sideways. */
export function SegmentedViews({ label, items, testID }: SegmentedViewsProps) {
  const theme = useTheme();
  const c = theme.colors;
  if (items.length < 2 || items.length > 4) {
    throw new RangeError(`SegmentedViews takes 2 to 4 views, got ${items.length}`);
  }
  return (
    <View
      role="tablist"
      aria-label={label}
      testID={testID}
      style={[styles.segments, { borderColor: c.edge }]}
    >
      {items.map((item) => (
        <Pressable
          key={item.key}
          role="tab"
          aria-selected={item.current}
          onPress={item.onPress}
          testID={item.testID}
          style={(state) => [
            styles.segment,
            { backgroundColor: item.current ? c.primary : c.page, borderColor: c.edge },
            isFocused(state) ? ringOf(item.current ? c.onPrimary : c.focus) : null,
          ]}
        >
          <Text
            style={[
              textOf(theme, "label", item.current ? "700" : "600"),
              { color: item.current ? c.onPrimary : c.ink, textAlign: "center" },
            ]}
          >
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The mark, from the brand's own geometry, in the brand colour or the colour of the bar. */
export function MarkGlyph({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox={markGeometry.viewBox} fill="none" aria-hidden>
      <Path
        d={markGeometry.path}
        stroke={color}
        strokeWidth={markGeometry.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {markGeometry.nodes.map((node) => (
        <Circle key={node.cx} cx={node.cx} cy={node.cy} r={node.r} fill={color} />
      ))}
    </Svg>
  );
}

export interface LockupProps {
  /** The wordmark as written («yuntera»). */
  wordmark: string;
  /** The app's descriptor («vende»), or null for the shop. */
  descriptor: string | null;
  /** What a screen reader says («Yuntera Vende, inicio»). */
  label: string;
  /** Opens Inicio. Without it the lockup only shows. */
  href?: LinkProps["href"];
  /** On a coloured bar: the mark and the words in the bar's text colour. */
  onBand?: boolean;
  /** The bar's text colour when `onBand` (on-app on vende and ruta, ink on bodega). */
  bandText?: string;
  testID?: string;
}

/** The lockup in the interface (§5.22): phone home and sign-in only. */
export function Lockup({
  wordmark,
  descriptor,
  label,
  href,
  onBand = false,
  bandText,
  testID,
}: LockupProps) {
  const theme = useTheme();
  const c = theme.colors;
  const ink = onBand ? (bandText ?? c.onApp) : c.ink;
  const mark = onBand ? ink : c.brand;
  // §2.3: on a coloured bar the ring takes the bar's own text colour.
  const ring = useFocusRing();
  const body = (
    <>
      <MarkGlyph size={22} color={mark} />
      <Text
        aria-hidden
        style={[styles.wordmark, { fontFamily: theme.fontFamily.title, color: ink }]}
      >
        {wordmark}
        {descriptor ? <Text style={styles.descriptor}>{` ${descriptor}`}</Text> : null}
      </Text>
    </>
  );
  if (!href) {
    return (
      <View role="img" aria-label={label} testID={testID} style={styles.lockup}>
        {body}
      </View>
    );
  }
  return (
    <Link href={href} asChild>
      <Pressable
        role="link"
        aria-label={label}
        testID={testID}
        onFocus={ring.onFocus}
        onBlur={ring.onBlur}
        style={StyleSheet.flatten([
          styles.lockup,
          ring.visible ? ringStyle(onBand ? ink : c.focus) : null,
        ])}
      >
        {body}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  navH: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 52,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  navSide: { minWidth: 64, flexShrink: 1 },
  navSideAndroid: { minWidth: 48 },
  navEnd: { alignItems: "flex-end" },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 8,
  },
  navTitle: { flex: 1, minWidth: 0 },
  navAction: { minHeight: 48, minWidth: 48, paddingHorizontal: 8, justifyContent: "center" },
  appInner: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 8,
  },
  appTitle: { paddingVertical: 8, flexShrink: 1, minWidth: 0 },
  appEnd: { marginLeft: "auto", flexDirection: "row", gap: 4 },
  tabbar: { flexDirection: "row", borderTopWidth: 1 },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    borderTopWidth: 3,
  },
  tabIcon: { position: "relative" },
  tabBadge: { position: "absolute", top: -6, left: 16 },
  tabBadgeText: { paddingHorizontal: 4, borderRadius: 2, overflow: "hidden" },
  segments: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderWidth: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
  segment: {
    flexGrow: 1,
    flexBasis: 96,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  lockup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 8,
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexShrink: 1,
  },
  wordmark: {
    fontWeight: "800",
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.63,
    flexShrink: 1,
  },
  descriptor: { fontWeight: "600", opacity: 0.62 },
});
