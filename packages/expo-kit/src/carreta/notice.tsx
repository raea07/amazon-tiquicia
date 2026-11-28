/**
 * §5.4 for the phone apps: the notice, with the kinds of packages/ui. The
 * first line says what happened (bold), the second what to do. No pastel
 * fills: a 3 pt rule, a maíz fill, a rojo border or a band.
 */

import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme/provider";
import type { Theme } from "../theme/tokens";
import { Icon, type IconName } from "./icon";
import { type PhoneRootProps, textOf } from "./style";

export type NoticeKind = "ok" | "info" | "warn" | "err" | "offline";

export const NOTICE_KINDS: readonly NoticeKind[] = ["ok", "info", "warn", "err", "offline"];

const KIND_ICON: Record<NoticeKind, IconName> = {
  ok: "check",
  info: "alerta",
  warn: "alerta",
  err: "alerta",
  offline: "sin-red",
};

/** The frame, the text colour and the icon colour of a kind in one appearance. */
export function noticeLook(theme: Theme, kind: NoticeKind) {
  const c = theme.colors;
  switch (kind) {
    case "ok":
      return {
        frame: { borderTopWidth: 3, borderColor: c.success, paddingVertical: 16 },
        text: c.ink,
        icon: c.success,
        title: c.ink,
      };
    case "info":
      return {
        frame: { borderTopWidth: 3, borderColor: c.ink, paddingVertical: 16 },
        text: c.ink,
        icon: c.ink,
        title: c.ink,
      };
    case "warn":
      return {
        frame: { backgroundColor: c.warning, padding: 16 },
        text: c.onWarning,
        icon: c.onWarning,
        title: c.onWarning,
      };
    case "err":
      return {
        frame: { borderWidth: 3, borderColor: c.danger, borderRadius: 4, padding: 16 },
        text: c.ink,
        icon: c.danger,
        title: c.danger,
      };
    case "offline":
      return {
        frame: { borderTopWidth: 3, borderColor: c.inkMuted, backgroundColor: c.band, padding: 16 },
        text: c.ink,
        icon: c.ink,
        title: c.ink,
      };
  }
}

export interface NoticeProps extends PhoneRootProps {
  /** §5.4: ok (selva rule + check), info (ink rule), warn (maíz fill), err (rojo border, !), offline (band, cut signal). */
  kind: NoticeKind;
  /** §5.4: the first line, what happened, in bold. Optional only for a one-sentence notice. */
  title?: string;
  /** §5.4: the second line, what to do. A string is drawn at the notice's size; anything else as given. */
  children?: ReactNode;
  /** §5.28: one action under the text («Deshacer», «Intentar de nuevo»). */
  action?: ReactNode;
  /** How it is announced: `alert` interrupts (errors), `status` waits. Default: alert for err. */
  announce?: "alert" | "status" | "none";
}

/** One notice (§5.4): a page shows at most one; a form's result sits at its top. */
export function Notice({
  kind,
  title,
  children,
  action,
  announce,
  testID,
  accessibilityLabel,
}: NoticeProps) {
  const theme = useTheme();
  const look = noticeLook(theme, kind);
  const role = announce ?? (kind === "err" ? "alert" : "status");
  return (
    <View
      role={role === "none" ? undefined : role}
      aria-live={role === "alert" ? "assertive" : role === "status" ? "polite" : undefined}
      aria-label={accessibilityLabel}
      testID={testID}
      style={[styles.notice, look.frame]}
    >
      <View style={styles.icon}>
        <Icon name={KIND_ICON[kind]} size={24} color={look.icon} />
      </View>
      <View style={styles.text}>
        {title ? (
          <Text style={[textOf(theme, "label", "600"), { color: look.title }]}>{title}</Text>
        ) : null}
        {typeof children === "string" ? (
          <Text style={[textOf(theme, "label", "400"), { color: look.text }]}>{children}</Text>
        ) : (
          children
        )}
        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  icon: { marginTop: -1 },
  text: { flex: 1, minWidth: 0, gap: 4 },
  action: { marginTop: 4 },
});
