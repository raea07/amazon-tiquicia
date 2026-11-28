/**
 * The other phone parts of the component map (SISTEMA.md §5.7, §5.18, §5.19,
 * §5.24, §11): the empty, error and offline block, the refused scan, the
 * phone form of the product card and the sheet. Every word is a prop.
 */

import type { LinkProps } from "expo-router";
import { Link } from "expo-router";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme/provider";
import { CarretaButton } from "./button";
import { Wheel } from "./delivery";
import { Icon } from "./icon";
import { Price } from "./price";
import { focusVisible, ringStyle, textOf, useFocusRing, withAlpha } from "./style";

export interface StateBlockProps {
  /**
   * §11: `delivery` the unpainted wheel (no orders yet), `empty` the check
   * icon (a queue done), `error` the «!» disc, `offline` the cut signal,
   * `none` no picture.
   */
  picture: "delivery" | "empty" | "error" | "offline" | "none";
  /** What is true, in one line. */
  title: string;
  /** What to do next. */
  children?: ReactNode;
  /** One or two buttons. */
  actions?: ReactNode;
  testID?: string;
}

/** Empty, error and offline states (§11). No mascots, no wheel on errors. */
export function StateBlock({ picture, title, children, actions, testID }: StateBlockProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View testID={testID} style={styles.state}>
      {picture === "delivery" ? <Wheel size={48} painted={false} label={null} /> : null}
      {picture === "empty" ? <Icon name="check" size={24} color={c.ink} /> : null}
      {picture === "error" ? (
        <View aria-hidden style={[styles.disc, { backgroundColor: c.ink }]}>
          <Icon name="alerta" size={24} color={c.page} />
        </View>
      ) : null}
      {picture === "offline" ? <Icon name="sin-red" size={24} color={c.ink} /> : null}
      <Text
        role="heading"
        aria-level={2}
        style={[textOf(theme, "section"), styles.centre, { color: c.ink }]}
      >
        {title}
      </Text>
      {typeof children === "string" ? (
        <Text style={[textOf(theme, "bodyApp"), styles.centre, { color: c.inkMuted }]}>
          {children}
        </Text>
      ) : (
        children
      )}
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

export interface RefusedScanProps {
  /** §5.24: what was refused («Este paquete no va en esta ruta»). */
  title: string;
  /** What to do, in the field-app size (22/30). */
  sentence: ReactNode;
  /** The one action, e.g. «Entendido, vuelvo a leer»: drawn cal with the danger colour as its text. */
  actionLabel: string;
  onAction: () => void;
  testID?: string;
  actionTestID?: string;
}

/** The refused scan (§5.24 `.refused`): a rojo band, the reason, one action. */
export function RefusedScan({
  title,
  sentence,
  actionLabel,
  onAction,
  testID,
  actionTestID,
}: RefusedScanProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View role="alert" testID={testID} style={[styles.refused, { backgroundColor: c.danger }]}>
      <Text style={[textOf(theme, "section"), { color: c.onDanger }]}>{title}</Text>
      {typeof sentence === "string" ? (
        <Text style={[textOf(theme, "fieldLg"), { color: c.onDanger }]}>{sentence}</Text>
      ) : (
        sentence
      )}
      <Pressable
        role="button"
        onPress={onAction}
        testID={actionTestID}
        style={(state) => [
          styles.refusedButton,
          { backgroundColor: c.onDanger, borderColor: c.onDanger },
          focusVisible(state) ? ringStyle(c.onDanger) : null,
        ]}
      >
        <Text style={[textOf(theme, "buttonApp"), { color: c.danger, textAlign: "center" }]}>
          {actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

export interface PhoneProductCardProps {
  /** Opens the product. The whole card is the link. */
  href: LinkProps["href"];
  /** The product's name (16 Fira 500). */
  name: string;
  /** The brand, 14 muted. */
  brand?: string;
  /** The picture on the photo ground, 1:1 (the app's product image). */
  image: ReactNode;
  amountMinor: number;
  locale: "es" | "en";
  /** A higher regular price and its words for a screen reader. */
  regular?: { amountMinor: number; label: string };
  /** The written rating («4,6 · 38 opiniones»); the phone draws no stars. */
  rating?: string;
  /** «Vendido por Tienda Sendero». */
  soldBy?: string;
  /** «Entregado por Yuntera» or the arrival date, in achiote. */
  delivery?: string;
  testID?: string;
}

/** The phone form of the product card (§5.7): photo, brand, name, price, seller, delivery. */
export function PhoneProductCard({
  href,
  name,
  brand,
  image,
  amountMinor,
  locale,
  regular,
  rating,
  soldBy,
  delivery,
  testID,
}: PhoneProductCardProps) {
  const theme = useTheme();
  const c = theme.colors;
  const ring = useFocusRing();
  return (
    <Link href={href} asChild>
      <Pressable
        role="link"
        testID={testID}
        onFocus={ring.onFocus}
        onBlur={ring.onBlur}
        style={StyleSheet.flatten([styles.card, ring.visible ? ringStyle(c.focus) : null])}
      >
        <View style={[styles.photo, { backgroundColor: c.photo }]}>{image}</View>
        {brand ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{brand}</Text>
        ) : null}
        <Text style={[textOf(theme, "body", "500"), { color: c.ink }]}>{name}</Text>
        {rating ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{rating}</Text>
        ) : null}
        <Price amountMinor={amountMinor} locale={locale} regular={regular} />
        {soldBy ? (
          <Text style={[textOf(theme, "small"), { color: c.inkMuted }]}>{soldBy}</Text>
        ) : null}
        {delivery ? (
          <Text style={[textOf(theme, "small", "600"), { color: c.brand }]}>{delivery}</Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

export interface SheetProps {
  /** Shown or not. */
  open: boolean;
  /** Called by «Cerrar», the back button of Android and a tap on the scrim. */
  onClose: () => void;
  /** The sheet's title. */
  title: string;
  /** §5.19: the word of the close button («Cerrar»). */
  closeLabel: string;
  children: ReactNode;
  testID?: string;
}

/** A sheet from the bottom (§5.19): 10 pt radius on the open side, the overlay shadow, a 55 % scrim. */
export function Sheet({ open, onClose, title, closeLabel, children, testID }: SheetProps) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetRoot}>
        <Pressable
          aria-hidden
          focusable={false}
          onPress={onClose}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withAlpha(theme.palette.noche, 0.55) },
          ]}
        />
        <View
          role="dialog"
          aria-modal
          aria-label={title}
          testID={testID}
          style={[
            styles.sheet,
            theme.elevation.overlay,
            { backgroundColor: c.page, paddingBottom: 16 + insets.bottom },
          ]}
        >
          <View style={styles.sheetHead}>
            <Text
              role="heading"
              aria-level={2}
              style={[textOf(theme, "h3"), styles.sheetTitle, { color: c.ink }]}
            >
              {title}
            </Text>
            <CarretaButton kind="linkButton" size="sm" onPress={onClose}>
              {closeLabel}
            </CarretaButton>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  state: { alignItems: "center", gap: 12, paddingHorizontal: 24, paddingVertical: 48 },
  centre: { textAlign: "center" },
  actions: { marginTop: 8, gap: 8, alignItems: "center" },
  disc: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  refused: { padding: 16, gap: 12 },
  refusedButton: {
    minHeight: 56,
    borderWidth: 2,
    borderRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { gap: 4, minHeight: 48 },
  photo: { aspectRatio: 1, overflow: "hidden" },
  sheetRoot: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 10, borderTopRightRadius: 10, maxHeight: "85%", paddingTop: 8 },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  sheetTitle: { flex: 1 },
  sheetBody: { paddingHorizontal: 16, gap: 12 },
});
