import ar from "./ar";
import de from "./de";
import en, { type Strings } from "./en";
import es from "./es";
import fr from "./fr";
import he from "./he";
import it from "./it";
import ja from "./ja";
import ko from "./ko";
import pt from "./pt";
import zh from "./zh";

export type { Strings };

// The languages the components' words come in, by language tag. Add one with a file of its
// own, `fr-CA` for Canada's French, say, to sit beside `fr` (ADR-0047).
const translations: Record<string, Strings> = {
  ar,
  de,
  en,
  es,
  fr,
  he,
  it,
  ja,
  ko,
  pt,
  zh,
};

/**
 * A key to one of the strings: its section, then its name, e.g. `"datePicker.cancel"`.
 */
export type StringKey = {
  [Section in keyof Strings]: `${Section}.${keyof Strings[Section] & string}`;
}[keyof Strings];

/**
 * The components' words in a language: its own file's, its base language's (`fr`'s for
 * `fr-CA`), or English's.
 *
 * @param language - A BCP 47 language tag, e.g. `"fr-CA"`, or nothing for English.
 * @returns The language's strings.
 */
export const stringsFor = (language: string | null | undefined): Strings => {
  if (!language) return en;
  let tag: string;
  try {
    // Canonical, so the old `iw` finds Hebrew's file
    [tag] = Intl.getCanonicalLocales(language);
  } catch {
    return en;
  }
  return (
    translations[tag.toLowerCase()] ??
    translations[tag] ??
    translations[tag.split("-")[0].toLowerCase()] ??
    en
  );
};

/**
 * One of a language's strings, by its key.
 *
 * @param strings - The language's strings, from `stringsFor`.
 * @param key - The string's key, e.g. `"datePicker.cancel"`.
 * @returns The string.
 */
export const stringOf = (strings: Strings, key: StringKey) => {
  const [section, name] = key.split(".") as [keyof Strings, string];
  return (strings[section] as Record<string, string>)[name];
};

/**
 * Marks an element rendered with a string as text, so `translate` can write it in another
 * language: `<span {...textKey("datePicker.cancel")}>{stringOf(strings, "datePicker.cancel")}</span>`.
 *
 * @param key - The string's key.
 * @returns The attribute that marks it.
 */
export const textKey = (key: StringKey) => ({ "data-ac-text": key });

/**
 * An icon button's `label` in a language, marked so `translate` can write it, and its tooltip,
 * in another: `<ButtonIcon {...labelOf(strings, "datePicker.nextMonth")} />`.
 *
 * @param strings - The language's strings.
 * @param key - The string's key.
 * @returns The button's `label` and the attribute that marks it.
 */
export const labelOf = (strings: Strings, key: StringKey) => ({
  label: stringOf(strings, key),
  "data-ac-label": key,
});

/**
 * Writes what a component rendered in one language in another, in the browser, once the page's
 * language is known: each element marked by `textKey` gets its string as its text, and each one
 * marked by `labelOf` as its accessible name and its tooltip's text. A string already there is
 * left, so nothing changes, or is announced, for nothing.
 *
 * @param root - The component, or what holds it.
 * @param strings - The language's strings.
 */
export const translate = (root: ParentNode, strings: Strings) => {
  // The root too, as a dialog named by its own aria-label
  const marked = (selector: string) => [
    ...(root instanceof HTMLElement && root.matches(selector) ? [root] : []),
    ...root.querySelectorAll<HTMLElement>(selector),
  ];
  for (const element of marked("[data-ac-text]")) {
    const text = stringOf(strings, element.dataset.acText as StringKey);
    if (element.textContent !== text) element.textContent = text;
  }
  for (const element of marked("[data-ac-label]")) {
    const label = stringOf(strings, element.dataset.acLabel as StringKey);
    if (element.getAttribute("aria-label") === label) continue;
    element.setAttribute("aria-label", label);
    const tooltip = element.querySelector(":scope > [data-ac-tooltip]");
    if (tooltip) tooltip.textContent = label;
  }
};
