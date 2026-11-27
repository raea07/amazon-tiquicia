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
import { en as sharedEn } from "./shared/en";
import { es as sharedEs } from "./shared/es";
import { en as storiesEn } from "./stories/en";
import { es as storiesEs } from "./stories/es";

export type { Locale, Messages } from "./messages";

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

/** The words and invented sample data of the story pages (`/sistema-interno`). */
export type StoryMessages = Messages<typeof storiesEs>;

const shared: Readonly<Record<Locale, SharedMessages>> = { es: sharedEs, en: sharedEn };

const stories: Readonly<Record<Locale, StoryMessages>> = { es: storiesEs, en: storiesEn };

/** The shared words of a language: `t("es")`. */
export function t(locale: Locale): SharedMessages {
  return shared[locale];
}

/** The story pages' words and invented sample data in a language. */
export function storyWords(locale: Locale): StoryMessages {
  return stories[locale];
}
