import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type AlertTone, noticePropsOfAlert, tagPropsOfBadge } from "../carreta/adapters";
import { Notice } from "../carreta/notice";
import { Tag } from "../carreta/tag";
import { messageOf } from "../errors";
import { colors, space, type Tone } from "../theme/tokens";
import { Button } from "./button";
import { Text } from "./text";

/**
 * A message in a box. Errors interrupt (announced at once); everything else
 * is announced politely. Status is never colour alone: there is always text.
 * Today's props, drawn as the Carreta notice of §5.4 (§2.5.6: success ok,
 * info info, warning warn, danger err).
 */
export function Alert({
  tone: kind = "info",
  title,
  children,
  testID,
}: {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  testID?: string;
}) {
  return <Notice {...noticePropsOfAlert({ tone: kind, title, children, testID })} />;
}

/** The outcome of the last thing the person sent: what the web's FormMessage shows. */
export function FormMessage({
  error,
  ok,
  testID,
}: {
  error?: string | null;
  ok?: string | null;
  testID?: string;
}) {
  if (error)
    return (
      <Alert tone="danger" testID={testID}>
        {error}
      </Alert>
    );
  if (ok)
    return (
      <Alert tone="success" testID={testID}>
        {ok}
      </Alert>
    );
  return null;
}

/**
 * A stamp with today's props, drawn as the Carreta `Tag` of §4.3 (§2.5.6:
 * neutral ○, info ◐, success ✓, warning !, danger !, promo plain). A state
 * of the database should use `StatusTag`; this stays for today's callers.
 */
export function Badge({ tone: kind = "neutral", children }: { tone?: Tone; children: string }) {
  return <Tag {...tagPropsOfBadge({ tone: kind, children })} />;
}

export function LoadingState({ label = "Cargando…" }: { label?: string }) {
  return (
    <View style={styles.centre} aria-busy role="progressbar" aria-label={label}>
      <ActivityIndicator color={colors.brand} size="large" />
      <Text tint="muted">{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View style={styles.centre}>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {typeof children === "string" ? (
        <Text tint="muted" align="center">
          {children}
        </Text>
      ) : (
        children
      )}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

/** Something could not be loaded: say so plainly and offer to try again. */
export function ErrorState({
  error,
  onRetry,
  title = "No pudimos cargar esta información",
}: {
  error: unknown;
  onRetry: () => void;
  title?: string;
}) {
  return (
    <EmptyState
      title={title}
      action={
        <Button variant="secondary" onPress={onRetry}>
          Intentar de nuevo
        </Button>
      }
    >
      {messageOf(error)}
    </EmptyState>
  );
}

const styles = StyleSheet.create({
  boundary: { flex: 1, backgroundColor: colors.bg, padding: space[4] },
  centre: {
    alignItems: "center",
    justifyContent: "center",
    gap: space[3],
    paddingHorizontal: space[6],
    paddingVertical: space[10],
  },
  action: { marginTop: space[2] },
});

/**
 * What a route shows when its screen fails to draw: a plain Spanish message
 * and a retry, never the error's text. Each app's root layout exports it as
 * `ErrorBoundary`, so expo-router uses it instead of crashing (or showing its
 * own English screen). It renders outside the app's providers, so it uses
 * nothing but static styles.
 */
export function ScreenErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <SafeAreaView style={styles.boundary}>
      <EmptyState
        title="Algo salió mal en esta pantalla"
        action={
          <Button variant="secondary" onPress={() => void retry()} testID="error-retry">
            Intentar de nuevo
          </Button>
        }
      >
        Intente de nuevo. Si vuelve a pasar, cierre la aplicación y ábrala otra vez.
      </EmptyState>
    </SafeAreaView>
  );
}
