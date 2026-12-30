// What the components' translations share. Each component's words are in a file of their own
// in this folder, named after it (`snackbar.ts`), every language's in one place; copy that
// file and this one with the component (ADR-0047, ADR-0051).

/**
 * The languages the components' words come in, by language tag. Add one with its words in
 * every file, `fr-CA` for Canada's French, say, to sit beside `fr`: the type check names each
 * file that lacks it.
 */
export const languages = [
  "en",
  "fr",
  "de",
  "es",
  "it",
  "pt",
  "ja",
  "zh",
  "ko",
  "ar",
  "he",
] as const;

export type Language = (typeof languages)[number];

// Which file a language's words come from, so the marks `textKey`, `labelOf` and `nameOf` make
// name it, and `translate` rewrites only its own component's words, not those of a component in
// its slot
const sectionOf = Symbol("section");

/**
 * One component's words in one language: English's strings, each in that language.
 */
export type Strings<
  Words extends Record<string, string> = Record<string, string>,
> = Readonly<Words> & { readonly [sectionOf]: string };

/**
 * A component's words in every language, from `defineTranslations`.
 */
export type Translations<
  Words extends Record<string, string> = Record<string, string>,
> = Record<Language, Strings<Words>>;

/**
 * The words a component's translations give in each language: `StringsOf<typeof datePicker>`.
 */
export type StringsOf<Of extends Translations> = Of["en"];

/**
 * A component's translations: English's strings, the reference, and each of them in every other
 * language. A language missing one fails the type check, as does a language left out.
 *
 * @param section - The component's name in the marks, in camel case, e.g. `"datePicker"`.
 * @param translations - Each language's words, by its tag in `languages`.
 * @returns The translations, for `stringsFor`.
 */
export const defineTranslations = <Words extends Record<string, string>>(
  section: string,
  translations: { en: Words } & {
    [Other in Exclude<Language, "en">]: Record<keyof NoInfer<Words>, string>;
  }
) =>
  Object.fromEntries(
    Object.entries(translations).map(([language, words]) => [
      language,
      Object.defineProperty({ ...words }, sectionOf, { value: section }),
    ])
  ) as Translations<Words>;

/**
 * A component's words in a language: its own, its base language's (`fr`'s for `fr-CA`), or
 * English's.
 *
 * @param translations - The component's translations, its file's default export.
 * @param language - A BCP 47 language tag, e.g. `"fr-CA"`, or nothing for English.
 * @returns The language's words.
 */
export const stringsFor = <Words extends Record<string, string>>(
  translations: Translations<Words>,
  language: string | null | undefined
): Strings<Words> => {
  if (!language) return translations.en;
  let tag: string;
  try {
    // Canonical, so the old `iw` finds Hebrew's
    [tag] = Intl.getCanonicalLocales(language);
  } catch {
    return translations.en;
  }
  const byTag = translations as Record<string, Strings<Words>>;
  return (
    byTag[tag.toLowerCase()] ??
    byTag[tag] ??
    byTag[tag.split("-")[0].toLowerCase()] ??
    translations.en
  );
};

/**
 * The language a component's words are in, in the browser: the `lang` of the nearest element
 * that has one, or the browser's.
 *
 * @param element - The component.
 * @returns A language tag.
 */
export const languageOf = (element: Element) =>
  element.closest("[lang]")?.getAttribute("lang") || navigator.languages[0];

const markOf = <Words extends Record<string, string>>(
  strings: Strings<Words>,
  key: keyof Words & string
) => `${strings[sectionOf]}.${key}`;

/**
 * Marks an element rendered with a string as text, so `translate` can write it in another
 * language: `<span {...textKey(strings, "cancel")}>{strings.cancel}</span>`.
 *
 * @param strings - The component's words, from `stringsFor`.
 * @param key - The string's name.
 * @returns The attribute that marks it.
 */
export const textKey = <Words extends Record<string, string>>(
  strings: Strings<Words>,
  key: keyof Words & string
) => ({ "data-ac-text": markOf(strings, key) });

/**
 * An icon button's `label` in a language, marked so `translate` can write it, and its tooltip,
 * in another: `<ButtonIcon {...labelOf(strings, "nextMonth")} />`.
 *
 * @param strings - The component's words.
 * @param key - The string's name.
 * @returns The button's `label` and the attribute that marks it.
 */
export const labelOf = <Words extends Record<string, string>>(
  strings: Strings<Words>,
  key: keyof Words & string
) => ({ label: strings[key], "data-ac-label": markOf(strings, key) });

/**
 * An element's `aria-label` in a language, marked so `translate` can write it in another:
 * `<button {...nameOf(strings, "close")}>`.
 *
 * @param strings - The component's words.
 * @param key - The string's name.
 * @returns The element's `aria-label` and the attribute that marks it.
 */
export const nameOf = <Words extends Record<string, string>>(
  strings: Strings<Words>,
  key: keyof Words & string
) => ({ "aria-label": strings[key], "data-ac-label": markOf(strings, key) });

/**
 * Writes what a component rendered in one language in another, in the browser, once the page's
 * language is known: each of its elements marked by `textKey` gets its string as its text, and
 * each one marked by `labelOf` or `nameOf` as its accessible name and its tooltip's text. A string
 * already there is left, so nothing changes, or is announced, for nothing, and so are the marks
 * of another component's words, such as one in its slot.
 *
 * @param root - The component, or what holds it.
 * @param strings - The component's words in the language.
 */
export const translate = (root: ParentNode, strings: Strings) => {
  const prefix = `${strings[sectionOf]}.`;
  // The root too, as a dialog named by its own aria-label
  const marked = (attribute: string) =>
    [
      ...(root instanceof HTMLElement && root.matches(`[${attribute}]`)
        ? [root]
        : []),
      ...root.querySelectorAll<HTMLElement>(`[${attribute}]`),
    ].flatMap((element) => {
      const mark = element.getAttribute(attribute)!;
      const key = mark.slice(prefix.length);
      return mark.startsWith(prefix) && Object.hasOwn(strings, key)
        ? [{ element, string: strings[key] }]
        : [];
    });
  for (const { element, string } of marked("data-ac-text")) {
    if (element.textContent !== string) element.textContent = string;
  }
  for (const { element, string } of marked("data-ac-label")) {
    if (element.getAttribute("aria-label") === string) continue;
    element.setAttribute("aria-label", string);
    const tooltip = element.querySelector(":scope > [data-ac-tooltip]");
    if (tooltip) tooltip.textContent = string;
  }
};

/**
 * Writes a component in its page's language, in the browser: `translate` with its words in
 * `languageOf`'s language.
 *
 * @param root - The component.
 * @param translations - Its translations, its file's default export.
 * @returns Its words in that language, for what its script writes itself.
 */
export const localize = <Words extends Record<string, string>>(
  root: HTMLElement,
  translations: Translations<Words>
) => {
  const strings = stringsFor(translations, languageOf(root));
  translate(root, strings);
  return strings;
};

/**
 * Writes each of a component's elements on the page in its page's language with `localize`, now
 * and on each page Astro's ClientRouter brings in.
 *
 * @param selector - What finds the component's elements, e.g. `"[data-ac-snackbar]"`.
 * @param translations - Its translations, its file's default export.
 */
export const localizeAll = <Words extends Record<string, string>>(
  selector: string,
  translations: Translations<Words>
) => {
  const run = () => {
    for (const root of document.querySelectorAll<HTMLElement>(selector))
      localize(root, translations);
  };
  run();
  document.addEventListener("astro:page-load", run);
};
