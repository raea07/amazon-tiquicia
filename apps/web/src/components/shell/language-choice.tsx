import { htmlLang, LOCALES, switchHref } from "@yuntera/i18n";
import { cx, FOCUS_RING_INSET, TYPE } from "@yuntera/ui";
import { getLocale, getWords } from "@/lib/words";

/**
 * The language choice of the account page (SISTEMA.md §19, owner decision
 * D7 A), for the account group to place on /cuenta:
 *
 *   <LanguageChoice back="/cuenta" />
 *
 * Two links, «Español» and «English», each written in its own language; the
 * one in use is marked (in words, not only by its look). Following the other
 * goes through the language switch (app/idioma/route.ts), which remembers
 * the choice (the cookie, and the shopper's profile once the database client
 * has `setLocale`) and comes back to `back` in that language. `back` is the
 * page's Spanish address.
 */
export async function LanguageChoice({ back }: { back: string }) {
  const [locale, { shell }] = await Promise.all([getLocale(), getWords()]);
  const words = shell.language;
  const names = { es: words.spanish, en: words.english } as const;
  return (
    <section aria-labelledby="idioma" data-testid="language-choice" className="flex flex-col gap-2">
      <h2 id="idioma" className={TYPE.h3}>
        {words.choiceTitle}
      </h2>
      <p className={cx(TYPE.body, "text-(--yt-ink-muted)")}>{words.choiceHint}</p>
      <ul className="flex flex-wrap gap-x-6">
        {LOCALES.map((option) => (
          <li key={option}>
            {option === locale ? (
              <span
                aria-current="true"
                lang={htmlLang(option)}
                className={cx("inline-flex min-h-(--yt-target) items-center gap-1", TYPE.label)}
              >
                <strong>{names[option]}</strong>{" "}
                <span lang={htmlLang(locale)}>{words.current}</span>
              </span>
            ) : (
              <a
                href={switchHref(option, back)}
                lang={htmlLang(option)}
                hrefLang={htmlLang(option)}
                className={cx(
                  "inline-flex min-h-(--yt-target) items-center text-(--yt-link) underline",
                  TYPE.label,
                  FOCUS_RING_INSET,
                )}
              >
                {names[option]}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
