import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { defineAppConfig, interfaceStyleOf } from "./config";

const APPS = [
  ["shop", "yuntera"],
  ["seller", "yuntera-vende"],
  ["driver", "yuntera-ruta"],
  ["warehouse", "yuntera-bodega"],
] as const;

describe("the appearance option (§5.23, §15)", () => {
  it("keeps today's light appearance for every app when none is given", () => {
    for (const [app, slug] of APPS) {
      expect(defineAppConfig(app, { slug }).userInterfaceStyle).toBe("light");
    }
    expect(interfaceStyleOf()).toBe("light");
  });

  it("follows the phone only when an app asks for automatic", () => {
    expect(
      defineAppConfig("seller", { slug: "yuntera-vende", appearance: "automatic" })
        .userInterfaceStyle,
    ).toBe("automatic");
    expect(
      defineAppConfig("seller", { slug: "yuntera-vende", appearance: "light" }).userInterfaceStyle,
    ).toBe("light");
  });

  it("keeps the light splash with automatic: no dark splash picture exists yet", () => {
    const config = defineAppConfig("warehouse", {
      slug: "yuntera-bodega",
      appearance: "automatic",
    });
    const splash = config.plugins?.find(
      (entry) => Array.isArray(entry) && entry[0] === "expo-splash-screen",
    ) as [string, Record<string, unknown>] | undefined;
    expect(splash?.[1]).not.toHaveProperty("dark");
  });

  it("no app asks for automatic yet: each app.config.ts keeps the default", () => {
    for (const app of ["shop", "seller", "driver", "warehouse"]) {
      const source = readFileSync(
        resolve(__dirname, `../../../apps/${app}-native/app.config.ts`),
        "utf8",
      );
      expect(source).not.toMatch(/appearance\s*:/);
    }
  });
});
