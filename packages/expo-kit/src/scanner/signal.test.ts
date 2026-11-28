import { describe, expect, it, vi } from "vitest";

// signal.ts reads only Platform from React Native.
const platform = vi.hoisted(() => ({ OS: "web" }));
vi.mock("react-native", () => ({ Platform: platform }));

const { loadHaptics, playSignal, REFUSED_GAP_MS, vibrateFor } = await import("./signal");
type HapticsLike = import("./signal").HapticsLike;

/** expo-haptics as a recorder. */
function fakeHaptics() {
  const calls: string[] = [];
  const haptics: HapticsLike = {
    impactAsync: async (style) => void calls.push(`impact:${style}`),
    notificationAsync: async (type) => void calls.push(`notification:${type}`),
    performAndroidHapticsAsync: async (type) => void calls.push(`android:${type}`),
  };
  return { calls, haptics };
}

const waits: number[] = [];
const wait = async (ms: number) => void waits.push(ms);

describe("the touch signal of a read, where expo-haptics is installed (§5.23)", () => {
  it("iOS: accepted is a light impact, warning one warning, refused three errors 300 ms apart", async () => {
    const { calls, haptics } = fakeHaptics();
    waits.length = 0;
    await playSignal("success", { os: "ios", haptics, wait });
    await playSignal("warning", { os: "ios", haptics, wait });
    await playSignal("danger", { os: "ios", haptics, wait });
    expect(calls).toEqual([
      "impact:light",
      "notification:warning",
      "notification:error",
      "notification:error",
      "notification:error",
    ]);
    expect(waits).toEqual([REFUSED_GAP_MS, REFUSED_GAP_MS]);
    expect(REFUSED_GAP_MS).toBe(300);
  });

  it("Android: accepted is CONFIRM, refused REJECT and then three errors", async () => {
    const { calls, haptics } = fakeHaptics();
    await playSignal("success", { os: "android", haptics, wait });
    await playSignal("danger", { os: "android", haptics, wait });
    expect(calls).toEqual([
      "android:confirm",
      "android:reject",
      "notification:error",
      "notification:error",
      "notification:error",
    ]);
  });

  it("a module that refuses is silent: the words on screen stay the feedback", async () => {
    const haptics: HapticsLike = {
      impactAsync: async () => {
        throw new Error("no vibrator");
      },
      notificationAsync: async () => {},
      performAndroidHapticsAsync: async () => {},
    };
    await expect(playSignal("success", { os: "ios", haptics, wait })).resolves.toEqual([]);
  });
});

describe("a silent no-op elsewhere", () => {
  it("in the web export, even with the module", async () => {
    const { calls, haptics } = fakeHaptics();
    expect(await playSignal("danger", { os: "web", haptics, wait })).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("in an app without expo-haptics (the shop and seller apps), on iOS and Android", async () => {
    for (const os of ["ios", "android"]) {
      expect(await playSignal("danger", { os, haptics: null, wait })).toEqual([]);
      expect(await playSignal("success", { os, haptics: null, wait })).toEqual([]);
    }
  });

  it("the web export loads no haptics at all, and vibrateFor does nothing there", () => {
    platform.OS = "web";
    expect(loadHaptics()).toBeNull();
    expect(() => vibrateFor("danger")).not.toThrow();
  });
});
