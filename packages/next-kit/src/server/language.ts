import "server-only";
import { headers } from "next/headers";
import { LOCALE_HEADER } from "../../../i18n/src/web/paths";
import { type KitLocale, kitLocale, kitWords, languagePath, type PathOf } from "../language";

/**
 * The language of the request a shared Server Action or route answers.
 *
 * Only the shop has a second language (YUNTERA_APP is "web", set at build
 * time by next-kit/config). Its proxy writes `x-yuntera-locale` on every page
 * and action request from the address, overwriting any a browser sends
 * (decision 76), so the header can be trusted there for this purpose. Every
 * other app answers in Spanish whatever a request carries.
 */
export async function requestLocale(): Promise<KitLocale> {
  if (process.env.YUNTERA_APP !== "web") return "es";
  return kitLocale((await headers()).get(LOCALE_HEADER));
}

/** The request's language with its words and its path builder (`languagePath`). */
export async function requestLanguage(): Promise<{
  locale: KitLocale;
  path: PathOf;
  words: ReturnType<typeof kitWords>;
}> {
  const locale = await requestLocale();
  return { locale, path: languagePath(locale), words: kitWords(locale) };
}
