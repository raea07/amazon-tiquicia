/**
 * The story screen renders nothing unless the switch is 1, renders every
 * shared component when it is, and each phone app's route reads the switch
 * the way Expo inlines it at build time.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { formatPrice } from "@yuntera/core";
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
// The words come from packages/i18n, as each app's route passes them.
const { phoneStoryWords: words } = await import("../../../i18n/src/index");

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
      expect(
        renderToStaticMarkup(<StoryScreen app={app} switchValue={undefined} words={words} />),
      ).toBe("");
      expect(renderToStaticMarkup(<StoryScreen app={app} switchValue="0" words={words} />)).toBe(
        "",
      );
    }
  });

  it("with it, every section is there, in Spanish, light or dark, Spanish or English", () => {
    for (const app of APPS) {
      const html = renderToStaticMarkup(<StoryScreen app={app} switchValue="1" words={words} />);
      for (const id of [
        "fonts",
        "buttons",
        "long",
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
      expect(html).toContain(words("es").page.title);
      const dark = renderToStaticMarkup(
        <StoryScreen
          app={app}
          switchValue="1"
          words={words}
          params={{ apariencia: "oscuro", idioma: "en" }}
        />,
      );
      expect(dark).toContain(words("en").page.title);
      // The dark page colour (fondo #16120F).
      expect(dark).toContain("rgba(22,18,15,1.00)");
    }
  });

  it("the font test shows Fira Sans 400–700 and Epilogue 600–800", () => {
    const html = renderToStaticMarkup(<StoryScreen app="shop" switchValue="1" words={words} />);
    for (const weight of ["400", "500", "600", "700"]) {
      expect(html).toContain(words("es").phone.fira(weight));
    }
    for (const weight of ["600", "700", "800"])
      expect(html).toContain(`Epilogue ${weight}: ₡19 500`);
  });

  it("the delivery code block is on the shopper's story screen only", () => {
    expect(
      renderToStaticMarkup(<StoryScreen app="shop" switchValue="1" words={words} code="000000" />),
    ).toContain(words("es").phone.codeTitle);
    for (const app of ["seller", "driver", "warehouse"] as const) {
      const html = renderToStaticMarkup(
        <StoryScreen app={app} switchValue="1" words={words} code="000000" />,
      );
      expect(html).not.toContain(words("es").phone.codeTitle);
      expect(html).not.toContain(">000000<");
    }
  });
});

describe("the words of the story screen", () => {
  /** The words a page shows, tags left out. */
  const text = (html: string) => html.replace(/<[^>]+>/g, " ");

  it.each(["es", "en"] as const)(
    "in %s: the ten long texts of §19.4 are on every app's screen",
    (locale) => {
      const w = words(locale).long;
      const long = [
        w.cancelOrder,
        w.approveReturn(formatPrice(2_650_000)),
        w.addOffer,
        w.openStop,
        w.understood,
        w.nextStep,
        w.saveAddress,
        w.deleteAccount,
        w.waitingPayment,
        w.allCategories,
      ];
      expect(new Set(long).size).toBe(10);
      for (const app of APPS) {
        const html = renderToStaticMarkup(
          <StoryScreen app={app} switchValue="1" words={words} params={{ idioma: locale }} />,
        );
        for (const words of long) expect(html, `${app}: ${words}`).toContain(words);
      }
    },
  );

  it("the Spanish page shows no English word and the English page no Spanish size word", () => {
    const es = text(
      renderToStaticMarkup(<StoryScreen app="driver" switchValue="1" words={words} />),
    );
    for (const english of ["Tamaño default", "Tamaño sm", "Tamaño lg", "default", " sm ", " lg "])
      expect(es).not.toContain(english);
    for (const size of Object.values(words("es").phone.sizeWord)) expect(es).toContain(size);
    const en = text(
      renderToStaticMarkup(
        <StoryScreen app="driver" switchValue="1" words={words} params={{ idioma: "en" }} />,
      ),
    );
    for (const size of Object.values(words("en").phone.sizeWord)) expect(en).toContain(size);
    expect(en).not.toContain("Pequeño");
  });

  it("the page says its language: es-CR in Spanish, en in English", () => {
    for (const app of APPS) {
      expect(renderToStaticMarkup(<StoryScreen app={app} switchValue="1" words={words} />)).toMatch(
        /data-testid="story-screen"[^>]*lang="es-CR"|lang="es-CR"[^>]*data-testid="story-screen"/,
      );
      expect(
        renderToStaticMarkup(
          <StoryScreen app={app} switchValue="1" words={words} params={{ idioma: "en" }} />,
        ),
      ).toMatch(
        /data-testid="story-screen"[^>]*lang="en"|lang="en"[^>]*data-testid="story-screen"/,
      );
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
    it(`${app}: passes the words of packages/i18n`, () => {
      expect(source).toContain('import { phoneStoryWords } from "@yuntera/i18n";');
      expect(source).toContain("words={phoneStoryWords}");
    });
    it(`${app}: passes a delivery code only in the shopper app`, () => {
      expect(source.includes("code=")).toBe(app === "shop");
    });
  }
});
