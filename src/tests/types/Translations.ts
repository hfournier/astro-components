// Type fixture, never run: `astro check` fails if a valid translation stops compiling, or if an
// invalid one (each marked @ts-expect-error) starts compiling (ADR-0051).
import { defineTranslations, stringsFor, textKey } from "../../i18n";

const every = <Words>(words: Words) => ({
  en: words,
  fr: words,
  de: words,
  es: words,
  it: words,
  pt: words,
  ja: words,
  zh: words,
  ko: words,
  ar: words,
  he: words,
});

const valid = defineTranslations("valid", every({ close: "Close" }));
textKey(stringsFor(valid, "fr"), "close");

const withoutHebrew: Partial<ReturnType<typeof every<{ close: string }>>> =
  every({ close: "Close" });
delete withoutHebrew.he;
// @ts-expect-error Every language in `languages` has an entry
defineTranslations("missing-language", withoutHebrew);

defineTranslations("missing-string", {
  ...every({ close: "Close" }),
  // @ts-expect-error Every language has each of English's strings
  fr: {},
});

defineTranslations("extra-string", {
  ...every({ close: "Close" }),
  // @ts-expect-error A language has only English's strings
  fr: { close: "Fermer", shut: "Fermer" },
});

// @ts-expect-error A mark names one of the component's strings
textKey(stringsFor(valid, "fr"), "open");
