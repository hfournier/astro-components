import { test, expect } from "@playwright/test";
import {
  defineTranslations,
  labelOf,
  languages,
  nameOf,
  stringsFor,
  textKey,
} from "../i18n";
import datePicker from "../i18n/date-picker";

// Pure functions, so once, in Chromium
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "pure functions: one browser is enough"
);

// A component's words in every language: English's, and a few others' own
const words = (english: string, others: Record<string, string> = {}) =>
  Object.fromEntries(
    languages.map((language) => [
      language,
      { close: others[language] ?? english },
    ])
  ) as Record<(typeof languages)[number], { close: string }>;
const example = defineTranslations(
  "example",
  words("Close", { fr: "Fermer", ar: "إغلاق", he: "סגירה" })
);

test.describe("stringsFor", () => {
  test("a language's own words, its base language's, or English's", () => {
    expect(stringsFor(example, "fr").close).toBe("Fermer");
    expect(stringsFor(example, "fr-CA").close).toBe("Fermer");
    expect(stringsFor(example, "FR-ca").close).toBe("Fermer");
    expect(stringsFor(example, "ar-EG").close).toBe("إغلاق");
    expect(stringsFor(example, "sv").close).toBe("Close");
    expect(stringsFor(example, null).close).toBe("Close");
    expect(stringsFor(example, undefined).close).toBe("Close");
  });

  test("Hebrew's old tag finds Hebrew, and a tag that isn't one finds English", () => {
    expect(stringsFor(example, "iw").close).toBe("סגירה");
    expect(stringsFor(example, "not a tag").close).toBe("Close");
  });

  test("a component's own file", () => {
    expect(stringsFor(datePicker, "fr").cancel).toBe("Annuler");
    expect(stringsFor(datePicker, "en").openCalendar).toBe("Open calendar");
  });
});

test.describe("marks", () => {
  test("carry the file's section, so a component translates only its own words", () => {
    const strings = stringsFor(example, "fr");
    expect(textKey(strings, "close")).toEqual({
      "data-ac-text": "example.close",
    });
    expect(labelOf(strings, "close")).toEqual({
      label: "Fermer",
      "data-ac-label": "example.close",
    });
    expect(nameOf(strings, "close")).toEqual({
      "aria-label": "Fermer",
      "data-ac-label": "example.close",
    });
  });

  test("a language's words list only its strings", () => {
    expect(Object.keys(stringsFor(example, "fr"))).toEqual(["close"]);
  });
});
