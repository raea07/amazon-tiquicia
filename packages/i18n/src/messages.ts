/**
 * The two types every message file uses, apart from index.ts so a message
 * file can import them as types only (and stay free of run-time imports).
 */

/** The two languages of the apps. Spanish is the default everywhere. */
export type Locale = "es" | "en";

/**
 * The type of a language's words, made from the Spanish object: the same
 * keys at every level; a string stays a string, and a function that builds a
 * sentence keeps its parameters («(n: number) => string»).
 */
export type Messages<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends (...args: infer A) => string
      ? (...args: A) => string
      : Messages<T[K]>;
};
