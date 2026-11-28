/**
 * The story screen renders nothing unless the switch is 1, renders every
 * shared component when it is, and each phone app's route reads the switch
 * the way Expo inlines it at build time.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", async () => await import("react-native-web"));
vi.mock("react-native-svg", async () => (await import("../carreta/testing/stubs")).svg);
vi.mock("expo-router", async () => (await import("../carreta/testing/stubs")).router);
vi.mock(
  "react-native-safe-area-context",
  async () => (await import("../carreta/testing/stubs")).safeArea,
);

const { StoryScreen, storiesOn } = await import("./gallery");
const { STORY_WORDS } = await import("./words");

const { renderToStaticMarkup } = createRequire(import.meta.url)("react-dom/server") as {
  renderToStaticMarkup: (element: ReactElement) => string;
};

const APPS = ["shop", "seller", "driver", "warehouse"] as const;

describe("the switch", () => {
  it("is on only for the value 1", () => {
    expect(storiesOn("1")).toBe(true);
    for (const off of [undefined, "", "0", "true", "yes", " 1"]) expect(storiesOn(off)).toBe(false);
  });

  it("without it, the story address renders nothing at all", () => {
    for (const app of APPS) {
      expect(renderToStaticMarkup(<StoryScreen app={app} switchValue={undefined} />)).toBe("");
      expect(renderToStaticMarkup(<StoryScreen app={app} switchValue="0" />)).toBe("");
    }
  });

  it("with it, every section is there, in Spanish, light or dark, Spanish or English", () => {
    for (const app of APPS) {
      const html = renderToStaticMarkup(<StoryScreen app={app} switchValue="1" />);
      for (const id of [
        "fonts",
        "buttons",
        "stamps",
        "notices",
        "money",
        "fields",
        "choices",
        "rows",
        "headers",
        "tabs",
        "delivery",
        "states",
        "icons",
        "sheet",
      ]) {
        expect(html).toContain(`data-testid="story-${id}"`);
      }
      expect(html).toContain(STORY_WORDS.es.title);
      const dark = renderToStaticMarkup(
        <StoryScreen app={app} switchValue="1" params={{ apariencia: "oscuro", idioma: "en" }} />,
      );
      expect(dark).toContain(STORY_WORDS.en.title);
      // The dark page colour (fondo #16120F).
      expect(dark).toContain("rgba(22,18,15,1.00)");
    }
  });

  it("the font test shows Fira Sans 400–700 and Epilogue 600–800", () => {
    const html = renderToStaticMarkup(<StoryScreen app="shop" switchValue="1" />);
    for (const weight of ["400", "500", "600", "700"]) {
      expect(html).toContain(STORY_WORDS.es.fira(weight));
    }
    for (const weight of ["600", "700", "800"])
      expect(html).toContain(`Epilogue ${weight}: ₡19 500`);
  });

  it("the delivery code block is on the shopper's story screen only", () => {
    expect(
      renderToStaticMarkup(<StoryScreen app="shop" switchValue="1" code="000000" />),
    ).toContain(STORY_WORDS.es.codeTitle);
    for (const app of ["seller", "driver", "warehouse"] as const) {
      const html = renderToStaticMarkup(<StoryScreen app={app} switchValue="1" code="000000" />);
      expect(html).not.toContain(STORY_WORDS.es.codeTitle);
      expect(html).not.toContain(">000000<");
    }
  });
});

describe("each app's story route", () => {
  for (const app of APPS) {
    const source = readFileSync(
      resolve(__dirname, `../../../../apps/${app}-native/src/app/sistema-interno.tsx`),
      "utf8",
    );
    it(`${app}: reads the switch as process.env.EXPO_PUBLIC_YUNTERA_STORIES, which Expo inlines`, () => {
      expect(source).toContain("switchValue={process.env.EXPO_PUBLIC_YUNTERA_STORIES}");
      expect(source).toContain(`app="${app}"`);
    });
    it(`${app}: passes a delivery code only in the shopper app`, () => {
      expect(source.includes("code=")).toBe(app === "shop");
    });
  }
});
