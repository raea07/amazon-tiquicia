/**
 * The words on screen, in Spanish and English (SISTEMA.md §19.6).
 *
 * Each app gets `src/<app>/es.ts` and `en.ts` (apps: web, seller, ops, field,
 * shop, sellerApp, driver, warehouse) and the words more than one app shows
 * live in `shared`. Every `es` object is written `as const`; its `en` twin is
 * typed `Messages<typeof es>`, so a missing or extra key fails typecheck.
 * Status words are not here: they stay in packages/core (§4.3), because the
 * database, the e-mails and the journeys share them.
 *
 * Shaped like packages/core: the source is consumed directly by Next.js and
 * Metro, with no build step. The message files themselves have no run-time
 * import, so plain Node can require them by path.
 */

import type { Locale, Messages } from "./messages";
import { en as phoneStoriesEn } from "./phone-stories/en";
import { es as phoneStoriesEs } from "./phone-stories/es";
import { en as sharedEn } from "./shared/en";
import { es as sharedEs } from "./shared/es";
import { en as kitEn } from "./shared/kit/en";
import { es as kitEs } from "./shared/kit/es";
import { en as storiesEn } from "./stories/en";
import { es as storiesEs } from "./stories/es";

export type { Locale, Messages } from "./messages";
/** The shop's words (apps/web), one file pair per area: see src/web/index.ts. */
export {
  htmlLang,
  isShopLocale,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  localePath,
  otherLocale,
  preferredShopLocale,
  type ShopLocale,
  SWITCH_PATH,
  splitLocale,
  switchedPath,
  switchHref,
  type WebMessages,
  webWords,
} from "./web";

export const LOCALES: readonly Locale[] = ["es", "en"];

export const DEFAULT_LOCALE: Locale = "es";

/** True for a value that names one of the two languages ("es", "en"). */
export function isLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

/**
 * Words several apps show: what the shared components of packages/ui,
 * next-kit and expo-kit take as props (the shell, loading words, overlays,
 * tables, pager, the password field…). One file per language in `src/shared/`.
 */
export type SharedMessages = Messages<typeof sharedEs>;

/**
 * What packages/next-kit draws and answers by itself (the account forms and
 * pages, their actions' answers, the sign-in limits, the district and pin
 * pickers, the invoice files). next-kit reads `src/shared/kit` by path and
 * draws Spanish when it is given no language.
 */
export type KitMessages = Messages<typeof kitEs>;

/** The words and invented sample data of the story pages (`/sistema-interno`). */
export type StoryMessages = Messages<typeof storiesEs>;

/** The phone story screens' own words and invented sample data. */
export type PhoneStoryMessages = Messages<typeof phoneStoriesEs>;

/**
 * Everything a phone story screen shows in one language: its own words
 * (`phone`), the page words and the ten long strings it shares with the web
 * story pages (`page`, `long`), and the shared component words (`shared`).
 */
export interface PhoneStoryBook {
  readonly phone: PhoneStoryMessages;
  readonly page: StoryMessages["page"];
  readonly long: StoryMessages["long"];
  readonly shared: SharedMessages;
}

const phoneStories: Readonly<Record<Locale, PhoneStoryMessages>> = {
  es: phoneStoriesEs,
  en: phoneStoriesEn,
};

const shared: Readonly<Record<Locale, SharedMessages>> = { es: sharedEs, en: sharedEn };

const kit: Readonly<Record<Locale, KitMessages>> = { es: kitEs, en: kitEn };

const stories: Readonly<Record<Locale, StoryMessages>> = { es: storiesEs, en: storiesEn };

/** The shared words of a language: `t("es")`. */
export function t(locale: Locale): SharedMessages {
  return shared[locale];
}

/** next-kit's own words in a language: `kitWords("en").recovery.title`. */
export function kitWords(locale: Locale): KitMessages {
  return kit[locale];
}

/** The story pages' words and invented sample data in a language. */
export function storyWords(locale: Locale): StoryMessages {
  return stories[locale];
}

/** The words of the phone apps' story screens in a language (see PhoneStoryBook). */
export function phoneStoryWords(locale: Locale): PhoneStoryBook {
  return {
    phone: phoneStories[locale],
    page: stories[locale].page,
    long: stories[locale].long,
    shared: shared[locale],
  };
}
