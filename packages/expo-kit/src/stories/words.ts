/**
 * The types of the story screens' words. The words themselves live in
 * packages/i18n (`phoneStoryWords`, §19.6): each phone app's route
 * (src/app/sistema-interno.tsx) passes that function to `StoryScreen`, so the
 * phone and the web story pages read the same keys for the same words.
 *
 * expo-kit has no package dependency on @yuntera/i18n yet, so the types are
 * read by path; the import is type-only and leaves nothing in the bundle.
 */

import type { Locale, PhoneStoryBook } from "../../../i18n/src/index";

export type StoryLocale = Locale;

/** Everything one story screen shows in one language. */
export type StoryWords = PhoneStoryBook;

/** `phoneStoryWords` from @yuntera/i18n: the words of a language. */
export type StoryWordsOf = (locale: StoryLocale) => StoryWords;
