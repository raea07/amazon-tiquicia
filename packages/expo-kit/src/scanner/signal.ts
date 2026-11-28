import { Platform } from "react-native";

/** How a read went, as the worker is told: in words on screen, and by touch. */
export type ScanTone = "success" | "warning" | "danger";

/**
 * The parts of expo-haptics this file uses. expo-haptics is installed only in
 * the apps that scan (the driver and warehouse apps); in the others, and in a
 * build made before it was added, its native module is missing.
 */
export interface HapticsLike {
  impactAsync(style: "light"): Promise<void>;
  notificationAsync(type: "warning" | "error"): Promise<void>;
  performAndroidHapticsAsync(type: "confirm" | "reject"): Promise<void>;
}

export interface SignalDeps {
  /** "ios", "android" or "web". */
  os: string;
  /** expo-haptics when its native module is in this build, null otherwise. */
  haptics: HapticsLike | null;
  /** Waits between the three pulses of a refusal. */
  wait: (ms: number) => Promise<void>;
}

/** The gap between the three pulses of a refused read (§5.23: 300 ms apart). */
export const REFUSED_GAP_MS = 300;

/**
 * The touch signal of a read (SISTEMA.md §5.23, table «Haptics»), so a worker
 * looking at the shelf knows without looking at the screen:
 * - accepted: a light impact on iOS, CONFIRM on Android;
 * - warning: one warning notification;
 * - refused: three error notifications 300 ms apart on iOS; REJECT and then
 *   three error notifications on Android.
 * The words on screen always say the same thing; the signal only adds to
 * them. Nothing happens in the web export (browsers block it before a tap and
 * it would prove nothing about a phone), nor where expo-haptics is missing.
 * Returns what was played, for the tests.
 */
export async function playSignal(tone: ScanTone, deps: SignalDeps): Promise<string[]> {
  const played: string[] = [];
  const { haptics, os } = deps;
  if (os === "web" || haptics === null) return played;
  const android = os === "android";
  try {
    if (tone === "success") {
      if (android) {
        await haptics.performAndroidHapticsAsync("confirm");
        played.push("android:confirm");
      } else {
        await haptics.impactAsync("light");
        played.push("impact:light");
      }
      return played;
    }
    if (tone === "warning") {
      await haptics.notificationAsync("warning");
      played.push("notification:warning");
      return played;
    }
    if (android) {
      await haptics.performAndroidHapticsAsync("reject");
      played.push("android:reject");
    }
    for (let i = 0; i < 3; i += 1) {
      if (i > 0) await deps.wait(REFUSED_GAP_MS);
      await haptics.notificationAsync("error");
      played.push("notification:error");
    }
  } catch {
    // A phone without a vibrator, or the module refusing: the words on screen are the feedback.
  }
  return played;
}

let loaded: HapticsLike | null | undefined;

/**
 * expo-haptics when this build has its native module, else null. Read once.
 * `require` is inside a try, so an app without the package still bundles
 * and runs: it is resolved from this package's own dependencies.
 */
export function loadHaptics(): HapticsLike | null {
  if (loaded !== undefined) return loaded;
  loaded = null;
  if (Platform.OS === "web") return loaded;
  try {
    const expo = require("expo") as { requireOptionalNativeModule: (name: string) => unknown };
    if (!expo.requireOptionalNativeModule("ExpoHaptics")) return loaded;
    loaded = require("expo-haptics") as HapticsLike;
  } catch {
    loaded = null;
  }
  return loaded;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Plays the touch signal of a read on this phone, without waiting for it. */
export function vibrateFor(tone: ScanTone) {
  void playSignal(tone, { os: Platform.OS, haptics: loadHaptics(), wait: sleep });
}
