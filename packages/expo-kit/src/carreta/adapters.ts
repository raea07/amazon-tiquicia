/**
 * The phone rows of SISTEMA.md §2.5.5 and §2.5.6: today's expo-kit props in,
 * the Carreta component's props out. Pure functions, one test per row
 * (adapters.test.ts). Today's `Button`, `Badge`, `Alert`, `Card`, `ListRow`
 * and `InfoRow` (src/ui) call these and render the Carreta component, so
 * every screen that uses them takes the new look without being edited. The
 * adapters are deleted in step 6 (§2.5 phase C), when no caller is left.
 */

import type { Tone } from "../theme/tokens";
import type { ButtonKind, CarretaButtonSize } from "./button";
import type { NoticeKind } from "./notice";
import type { RowProps } from "./rows";
import type { TagTone } from "./tag";

/** Today's names (src/ui/button.tsx, src/ui/feedback.tsx). */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type AlertTone = Exclude<Tone, "neutral" | "promo">;

const KIND_OF_VARIANT: Record<ButtonVariant, ButtonKind> = {
  primary: "primary",
  secondary: "outline",
  ghost: "linkButton",
  danger: "danger",
};

const SIZE_OF_SIZE: Record<ButtonSize, CarretaButtonSize> = {
  sm: "sm",
  md: "default",
  lg: "lg",
};

/** phone variant primary → primary, secondary → outline, ghost → link-button, danger → danger. */
export function buttonKindOf(variant: ButtonVariant = "primary"): ButtonKind {
  return KIND_OF_VARIANT[variant];
}

/** phone size md → default 52, sm → sm 48, lg → lg 56. */
export function buttonSizeOf(size: ButtonSize = "md"): CarretaButtonSize {
  return SIZE_OF_SIZE[size];
}

/** `Button({variant, size, loading, loadingLabel})` → `{kind, size, loading}`. */
export function buttonPropsOf(old: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
}): { kind: ButtonKind; size: CarretaButtonSize; loading?: string } {
  return {
    kind: buttonKindOf(old.variant),
    size: buttonSizeOf(old.size),
    // Today's Button said «Un momento…» while busy when the screen gave no words.
    ...(old.loading ? { loading: old.loadingLabel ?? LEGACY_LOADING_WORDS } : {}),
  };
}

/** The words today's Button shows while busy without a `loadingLabel`. Kept until step 4 ends. */
export const LEGACY_LOADING_WORDS = "Un momento…";

const TAG_OF_TONE: Record<Tone, TagTone> = {
  neutral: "notYet",
  info: "half",
  success: "ok",
  warning: "warn",
  danger: "err",
  promo: "plain",
};

/** tone → sign: neutral ○, info ◐, success ✓ ok, warning ! warn, danger ! err, promo plain. */
export function tagToneOfBadge(tone: Tone = "neutral"): TagTone {
  return TAG_OF_TONE[tone];
}

/** `Badge({tone, children})` → `Tag({tone, children})`. */
export function tagPropsOfBadge<C>(old: { tone?: Tone; children: C }): {
  tone: TagTone;
  children: C;
} {
  return { tone: tagToneOfBadge(old.tone), children: old.children };
}

const NOTICE_OF_TONE: Record<AlertTone, NoticeKind> = {
  success: "ok",
  info: "info",
  warning: "warn",
  danger: "err",
};

/** tone → kind: success ok, info info, warning warn, danger err. */
export function noticeKindOfAlert(tone: AlertTone = "info"): NoticeKind {
  return NOTICE_OF_TONE[tone];
}

/** `Alert({tone, title, children, testID})` → `Notice({kind, title, children, testID})`. */
export function noticePropsOfAlert<C>(old: {
  tone?: AlertTone;
  title?: string;
  children?: C;
  testID?: string;
}): { kind: NoticeKind; title?: string; children?: C; testID?: string } {
  return {
    kind: noticeKindOfAlert(old.tone),
    ...(old.title !== undefined ? { title: old.title } : {}),
    ...(old.children !== undefined ? { children: old.children } : {}),
    ...(old.testID !== undefined ? { testID: old.testID } : {}),
  };
}

/** `ListRow({title, subtitle, leading, trailing, href, onPress, testID})` → a RowList row that opens. */
export function rowPropsOfListRow(old: {
  title: string;
  subtitle?: string;
  leading?: RowProps["leading"];
  trailing?: RowProps["trailing"];
  href?: RowProps["href"];
  onPress?: () => void;
  testID?: string;
}): RowProps {
  return {
    title: old.title,
    ...(old.subtitle !== undefined ? { subtitle: old.subtitle } : {}),
    ...(old.leading !== undefined ? { leading: old.leading } : {}),
    ...(old.trailing !== undefined ? { trailing: old.trailing } : {}),
    ...(old.href !== undefined ? { href: old.href } : {}),
    // Today's ListRow is always pressable: a row with neither still opens nothing.
    onPress: old.onPress ?? (old.href === undefined ? () => {} : undefined),
    ...(old.testID !== undefined ? { testID: old.testID } : {}),
    // Today's rows keep 16 pt inside their sides; the screens around them have no gutter for them.
    inset: true,
  };
}

/**
 * `InfoRow({label, value, strong})` → a RowList row that only shows: the
 * label as the term, the value at the end. `strong` (a total) draws both in
 * ink at 600, as today.
 */
export function infoRowParts(old: { label: string; value: string; strong?: boolean }): {
  term: string;
  value: string;
  emphasis: "term" | "strong";
} {
  return { term: old.label, value: old.value, emphasis: old.strong ? "strong" : "term" };
}

/** `Card` → a band (§5.23: «Card (91 uses become rows or bands)»): no card on a card, no border, no radius. */
export const CARD_AS_BAND = { padding: 16, gap: 12, borderRadius: 0, borderWidth: 0 } as const;
