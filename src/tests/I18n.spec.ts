import { test, expect } from "@playwright/test";
import { stringOf, stringsFor } from "../i18n";
import ar from "../i18n/ar";
import en from "../i18n/en";
import fr from "../i18n/fr";
import he from "../i18n/he";

// Pure functions, so once, in Chromium
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "pure functions: one browser is enough"
);

test.describe("stringsFor", () => {
  test("a language's own words, its base language's, or English's", () => {
    expect(stringsFor("fr")).toBe(fr);
    expect(stringsFor("fr-CA")).toBe(fr);
    expect(stringsFor("FR-ca")).toBe(fr);
    expect(stringsFor("ar-EG")).toBe(ar);
    expect(stringsFor("sv")).toBe(en);
    expect(stringsFor(null)).toBe(en);
    expect(stringsFor(undefined)).toBe(en);
  });

  test("Hebrew's old tag finds Hebrew, and a tag that isn't one finds English", () => {
    expect(stringsFor("iw")).toBe(he);
    expect(stringsFor("not a tag")).toBe(en);
  });
});

test.describe("stringOf", () => {
  test("a string by its section and name", () => {
    expect(stringOf(fr, "datePicker.cancel")).toBe("Annuler");
    expect(stringOf(en, "datePicker.openCalendar")).toBe("Open calendar");
  });
});
