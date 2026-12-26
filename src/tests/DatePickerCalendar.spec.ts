import { test, expect } from "@playwright/test";
import {
  addDays,
  addMonths,
  compareDates,
  allowedMonths,
  checkDateInput,
  dateInputError,
  dateInputFormat,
  formatDateInput,
  parseDateInput,
  pickerLocale,
  firstDayOfWeekFor,
  formatDate,
  formatRange,
  isMonthSelectable,
  nextRange,
  rangePartOf,
  weekdayNames,
  weeksInMonth,
  keyTarget,
  monthCells,
  monthGridDates,
  monthNames,
  parseIsoDate,
  pickerYears,
  toIsoDate,
  type CalendarDate,
} from "../date-picker";

// The date picker's calendar math: plain dates with no time zone, the cells of a month from a
// locale's first day of the week, and where each key moves focus. It's pure, so it runs once,
// outside a browser.
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "pure functions, the same in every browser"
);

const date = (iso: string) => parseIsoDate(iso)!;

test.describe("ISO dates", () => {
  test("parses YYYY-MM-DD and writes it back", () => {
    expect(parseIsoDate("2023-08-17")).toEqual({
      year: 2023,
      month: 8,
      day: 17,
    });
    expect(toIsoDate({ year: 987, month: 3, day: 5 })).toBe("0987-03-05");
  });

  test("rejects anything else, and dates that don't exist", () => {
    for (const value of [
      "",
      "2023-8-17",
      "17/08/2023",
      "2023-02-30",
      "2023-13-01",
      "2023-00-10",
      "2023-08-17T00:00",
    ])
      expect(parseIsoDate(value), value).toBeNull();
    expect(parseIsoDate("2024-02-29")).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
  });

  test("compares dates in calendar order", () => {
    expect(compareDates(date("2023-08-17"), date("2023-08-18"))).toBeLessThan(
      0
    );
    expect(
      compareDates(date("2024-01-01"), date("2023-12-31"))
    ).toBeGreaterThan(0);
    expect(compareDates(date("2023-08-17"), date("2023-08-17"))).toBe(0);
  });
});

test.describe("Date arithmetic", () => {
  test("adds days across months and years", () => {
    expect(addDays(date("2023-12-31"), 1)).toEqual(date("2024-01-01"));
    expect(addDays(date("2024-03-01"), -1)).toEqual(date("2024-02-29"));
    expect(addDays(date("2023-08-17"), 7)).toEqual(date("2023-08-24"));
  });

  test("adds months and years keeping the day, or the month's last day", () => {
    expect(addMonths(date("2023-01-31"), 1)).toEqual(date("2023-02-28"));
    expect(addMonths(date("2024-01-31"), 1)).toEqual(date("2024-02-29"));
    expect(addMonths(date("2023-03-15"), -3)).toEqual(date("2022-12-15"));
    expect(addMonths(date("2024-02-29"), 12)).toEqual(date("2025-02-28"));
  });
});

test.describe("A month's cells", () => {
  test("are six weeks, the month's days after its first weekday, blanks around them", () => {
    // August 2023 starts on a Tuesday
    const sundayFirst = monthCells(2023, 8, 0);
    expect(sundayFirst).toHaveLength(42);
    expect(sundayFirst.slice(0, 3)).toEqual([null, null, 1]);
    expect(sundayFirst[32]).toBe(31);
    expect(sundayFirst.slice(33).every((cell) => cell === null)).toBe(true);
    const mondayFirst = monthCells(2023, 8, 1);
    expect(mondayFirst.slice(0, 2)).toEqual([null, 1]);
    // October 2023 starts on a Sunday, the last weekday of a Monday-first week
    expect(monthCells(2023, 10, 1).indexOf(1)).toBe(6);
    // and the first of a Saturday-first one but one
    expect(monthCells(2023, 10, 6).indexOf(1)).toBe(1);
  });
});

test.describe("A docked picker's month", () => {
  test("is six weeks of dates, the days of the months around it filling the blanks", () => {
    // August 2023 starts on a Tuesday and ends on a Thursday
    const dates = monthGridDates(2023, 8, 0).map(toIsoDate);
    expect(dates).toHaveLength(42);
    expect(dates.slice(0, 3)).toEqual([
      "2023-07-30",
      "2023-07-31",
      "2023-08-01",
    ]);
    expect(dates[32]).toBe("2023-08-31");
    expect(dates.at(-1)).toBe("2023-09-09");
    // Monday first, and across a year's end: January 2024 starts on a Monday
    expect(toIsoDate(monthGridDates(2023, 8, 1)[0])).toBe("2023-07-31");
    expect(toIsoDate(monthGridDates(2024, 1, 1)[0])).toBe("2024-01-01");
    expect(toIsoDate(monthGridDates(2024, 1, 0)[0])).toBe("2023-12-31");
  });
});

test.describe("A locale's first day of the week", () => {
  test("follows the locale's region, Monday where nothing says otherwise", () => {
    // 0 is Sunday, as Date.getUTCDay()
    expect(firstDayOfWeekFor("en-US")).toBe(0);
    expect(firstDayOfWeekFor("en-GB")).toBe(1);
    expect(firstDayOfWeekFor("fr")).toBe(1);
    expect(firstDayOfWeekFor("ja")).toBe(0);
    expect(firstDayOfWeekFor("ar-EG")).toBe(6);
    expect(firstDayOfWeekFor("de-DE")).toBe(1);
  });

  test("falls back to its own table where Intl has no week info", () => {
    const { prototype } = Intl.Locale as unknown as {
      prototype: Record<string, unknown>;
    };
    const getWeekInfo = prototype.getWeekInfo;
    const weekInfo = Object.getOwnPropertyDescriptor(prototype, "weekInfo");
    delete prototype.getWeekInfo;
    if (weekInfo) delete prototype.weekInfo;
    try {
      expect(firstDayOfWeekFor("en-US")).toBe(0);
      expect(firstDayOfWeekFor("pt-BR")).toBe(0);
      expect(firstDayOfWeekFor("fr-FR")).toBe(1);
      expect(firstDayOfWeekFor("fa-IR")).toBe(6);
      expect(firstDayOfWeekFor("he")).toBe(0);
    } finally {
      prototype.getWeekInfo = getWeekInfo;
      if (weekInfo) Object.defineProperty(prototype, "weekInfo", weekInfo);
    }
  });
});

test.describe("The allowed range", () => {
  const min = date("2023-08-10");
  const max = date("2024-02-05");

  test("lists the years from the first allowed one to the last, Compose's 1900 to 2100 by default", () => {
    expect(pickerYears(min, max)).toEqual([2023, 2024]);
    const years = pickerYears(null, null);
    expect(years[0]).toBe(1900);
    expect(years.at(-1)).toBe(2100);
    expect(pickerYears(null, date("1950-01-01")).at(-1)).toBe(1950);
    expect(pickerYears(date("2050-06-01"), null)).toHaveLength(51);
    // A bound outside the default years still leaves Compose's 201 years on its other side
    const early = pickerYears(null, date("1850-01-01"));
    expect([early[0], early.at(-1)]).toEqual([1650, 1850]);
    const late = pickerYears(date("2150-01-01"), null);
    expect([late[0], late.at(-1)]).toEqual([2150, 2350]);
  });

  test("allows a month with at least one allowed day", () => {
    expect(isMonthSelectable(2023, 7, min, max)).toBe(false);
    expect(isMonthSelectable(2023, 8, min, max)).toBe(true);
    expect(isMonthSelectable(2024, 2, min, max)).toBe(true);
    expect(isMonthSelectable(2024, 3, min, max)).toBe(false);
    expect(isMonthSelectable(1800, 1, null, null)).toBe(false);
    expect(isMonthSelectable(2000, 1, null, null)).toBe(true);
  });
});

test.describe("Where a key moves focus", () => {
  const from = date("2023-08-17");
  const move = (
    key: string,
    options: { shiftKey?: boolean; isRtl?: boolean } = {},
    at: CalendarDate = from,
    min: CalendarDate | null = null,
    max: CalendarDate | null = null
  ) => {
    const target = keyTarget(at, key, {
      shiftKey: options.shiftKey ?? false,
      isRtl: options.isRtl ?? false,
      min,
      max,
    });
    return target && toIsoDate(target);
  };

  test("the arrow keys move a day or a week, mirrored right to left", () => {
    expect(move("ArrowLeft")).toBe("2023-08-16");
    expect(move("ArrowRight")).toBe("2023-08-18");
    expect(move("ArrowUp")).toBe("2023-08-10");
    expect(move("ArrowDown")).toBe("2023-08-24");
    expect(move("ArrowLeft", { isRtl: true })).toBe("2023-08-18");
    expect(move("ArrowRight", { isRtl: true })).toBe("2023-08-16");
    expect(move("ArrowRight", {}, date("2023-08-31"))).toBe("2023-09-01");
  });

  test("Home and End move to the month's first and last day", () => {
    expect(move("Home")).toBe("2023-08-01");
    expect(move("End")).toBe("2023-08-31");
  });

  test("Page Up and Down move a month, with Shift a year", () => {
    expect(move("PageUp")).toBe("2023-07-17");
    expect(move("PageDown")).toBe("2023-09-17");
    expect(move("PageUp", { shiftKey: true })).toBe("2022-08-17");
    expect(move("PageDown", { shiftKey: true })).toBe("2024-08-17");
    expect(move("PageDown", {}, date("2023-01-31"))).toBe("2023-02-28");
  });

  test("stays within the allowed range, and ignores other keys", () => {
    const min = date("2023-08-10");
    const max = date("2023-08-20");
    expect(move("ArrowUp", {}, from, min, max)).toBe("2023-08-10");
    expect(move("ArrowDown", {}, from, min, max)).toBe("2023-08-20");
    expect(move("Home", {}, from, min, max)).toBe("2023-08-10");
    expect(move("PageDown", {}, from, min, max)).toBe("2023-08-20");
    expect(move("a")).toBeNull();
    expect(move("Enter")).toBeNull();
  });
});

test.describe("A range", () => {
  const start = date("2023-08-17");
  const end = date("2023-08-24");

  test("the first day picked starts it, a later one ends it, an earlier one starts it again", () => {
    // Compose's updateDateSelection
    expect(nextRange({ start: null, end: null }, start)).toEqual({
      start,
      end: null,
    });
    expect(nextRange({ start, end: null }, end)).toEqual({ start, end });
    expect(nextRange({ start, end: null }, start)).toEqual({
      start,
      end: start,
    });
    const earlier = date("2023-08-10");
    expect(nextRange({ start, end: null }, earlier)).toEqual({
      start: earlier,
      end: null,
    });
    // A whole range starts again from the day picked
    expect(nextRange({ start, end }, earlier)).toEqual({
      start: earlier,
      end: null,
    });
  });

  test("tells each day's part in it: its ends, the days between, or none", () => {
    const range = { start, end };
    expect(rangePartOf(start, range)).toBe("start");
    expect(rangePartOf(end, range)).toBe("end");
    expect(rangePartOf(date("2023-08-20"), range)).toBe("middle");
    expect(rangePartOf(date("2023-08-25"), range)).toBeNull();
    // A start alone, or a range of one day, is a single day, with no band
    expect(rangePartOf(start, { start, end: null })).toBe("single");
    expect(rangePartOf(start, { start, end: start })).toBe("single");
    expect(rangePartOf(date("2023-08-20"), { start, end: null })).toBeNull();
  });
});

test.describe("The months a range picker lists", () => {
  test("run from the first allowed month to the last", () => {
    const months = allowedMonths(date("2023-11-15"), date("2024-02-10"));
    expect(months).toEqual([
      { year: 2023, month: 11 },
      { year: 2023, month: 12 },
      { year: 2024, month: 1 },
      { year: 2024, month: 2 },
    ]);
    const all = allowedMonths(null, null);
    expect(all).toHaveLength(201 * 12);
    expect(all[0]).toEqual({ year: 1900, month: 1 });
  });

  test("a month takes only the weeks its days are in", () => {
    // August 2023 starts on a Tuesday: five weeks from Sunday
    expect(weeksInMonth(2023, 8, 0)).toBe(5);
    // February 2015 starts on a Sunday and has 28 days: four weeks
    expect(weeksInMonth(2015, 2, 0)).toBe(4);
    // October 2023 starts on a Sunday, the last day of a Monday-first week: six weeks
    expect(weeksInMonth(2023, 10, 1)).toBe(6);
  });
});

test.describe("Formatting", () => {
  test("writes a date in a locale, always in the Gregorian calendar, never a day off", () => {
    const options = { year: "numeric", month: "long", day: "numeric" } as const;
    expect(formatDate("en-US", date("2023-08-17"), options)).toBe(
      "August 17, 2023"
    );
    expect(formatDate("th", date("2023-08-17"), { year: "numeric" })).toBe(
      "2023"
    );
  });

  test("writes a range, sharing what its ends share", () => {
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
    } as const;
    // ICU puts thin spaces around the dash
    expect(
      formatRange(
        "en-US",
        date("2023-08-17"),
        date("2023-08-24"),
        options
      ).replace(/\s/g, " ")
    ).toBe("Aug 17 – 24, 2023");
    expect(
      formatRange("en-US", date("2023-08-17"), date("2023-08-17"), options)
    ).toBe("Aug 17, 2023");
  });

  test("names the months, short and in full, as they stand alone", () => {
    const en = monthNames("en-US");
    expect(en).toHaveLength(12);
    expect(en[0]).toEqual({ short: "Jan", long: "January" });
    expect(en[7]).toEqual({ short: "Aug", long: "August" });
    // Russian's standalone month, not the genitive a date takes ("августа")
    expect(monthNames("ru")[7].long).toBe("август");
  });

  test("names the weekdays from the locale's first day, short and in full", () => {
    const en = weekdayNames("en-US", 0);
    expect(en[0]).toEqual({ narrow: "S", long: "Sunday" });
    expect(en[6]).toEqual({ narrow: "S", long: "Saturday" });
    const fr = weekdayNames("fr", 1);
    expect(fr[0]).toEqual({ narrow: "L", long: "lundi" });
  });
});

test.describe("A typed date", () => {
  test("is written in the locale's order of day, month and year, with its separator, as its hint says", () => {
    expect(dateInputFormat("en-US")).toEqual({
      order: ["month", "day", "year"],
      separator: "/",
      pattern: "MM/DD/YYYY",
    });
    expect(dateInputFormat("fr").pattern).toBe("DD/MM/YYYY");
    expect(dateInputFormat("de").pattern).toBe("DD.MM.YYYY");
    expect(dateInputFormat("ja").pattern).toBe("YYYY/MM/DD");
    expect(dateInputFormat("ko").pattern).toBe("YYYY.MM.DD");
  });

  test("is read in that order, with dashes, spaces, slashes or dots, and with or without leading zeros", () => {
    const us = dateInputFormat("en-US");
    const august17 = date("2023-08-17");
    for (const text of [
      "08/17/2023",
      "8/17/2023",
      "8-17-2023",
      "8.17.2023",
      " 8 17 2023 ",
      "08172023",
    ])
      expect(parseDateInput(text, us), text).toEqual(august17);
    expect(parseDateInput("17/8/2023", dateInputFormat("fr"))).toEqual(
      august17
    );
    // Korean's separator after the day, and direction marks, are dropped
    expect(parseDateInput("2023. 8. 17.", dateInputFormat("ko"))).toEqual(
      august17
    );
    const ar = dateInputFormat("ar-EG");
    expect(ar.separator).not.toMatch(/\p{Cf}/u);
    expect(parseDateInput(formatDateInput(august17, ar), ar)).toEqual(august17);
    // Digits a keyboard types in another numbering system, Arabic-Indic here
    expect(parseDateInput("١٧/٠٨/٢٠٢٣", dateInputFormat("fr"))).toEqual(
      august17
    );
    // A date written YYYY-MM-DD, as ISO 8601 and a date input's value, reads in any locale
    expect(parseDateInput("2023-08-17", us)).toEqual(august17);
  });

  test("isn't a date if it isn't one", () => {
    const us = dateInputFormat("en-US");
    for (const text of [
      "",
      "08/17",
      "08/17/23",
      "13/01/2023",
      "02/30/2023",
      "aa/bb/cccc",
      "08/17/2023/1",
      "0817202",
    ])
      expect(parseDateInput(text, us), text).toBeNull();
  });

  test("is formatted to the hint once it's read", () => {
    expect(formatDateInput(date("2023-08-07"), dateInputFormat("en-US"))).toBe(
      "08/07/2023"
    );
    expect(formatDateInput(date("2023-08-07"), dateInputFormat("de"))).toBe(
      "07.08.2023"
    );
    expect(formatDateInput(date("0987-08-07"), dateInputFormat("ja"))).toBe(
      "0987/08/07"
    );
  });
});

test("a typed date is checked against the pattern, then the allowed range", () => {
  const us = dateInputFormat("en-US");
  const min = date("2023-08-10");
  const max = date("2023-09-20");
  expect(checkDateInput("  ", us, min, max)).toEqual({
    date: null,
    error: null,
  });
  expect(checkDateInput("15/08/2023", us, min, max)).toEqual({
    date: null,
    error: "format",
  });
  expect(checkDateInput("08/01/2023", us, min, max)).toEqual({
    date: null,
    error: "not-allowed",
    typed: date("2023-08-01"),
  });
  expect(checkDateInput("08/17/2023", us, min, max)).toEqual({
    date: date("2023-08-17"),
    error: null,
  });
  // Without min and max, the years the picker offers
  expect(checkDateInput("01/01/1899", us, null, null).error).toBe(
    "not-allowed"
  );
});

test("a typed date's error is in the words given, filled in", () => {
  const us = dateInputFormat("en-US");
  const messages = {
    invalidFormat: "Use {pattern}",
    notAllowed: "{date} isn't open",
  };
  const min = date("2023-08-10");
  expect(
    dateInputError(
      checkDateInput("15/08/2023", us, min, null),
      messages,
      "en-US",
      us
    )
  ).toBe("Use MM/DD/YYYY");
  expect(
    dateInputError(
      checkDateInput("08/01/2023", us, min, null),
      messages,
      "en-US",
      us
    )
  ).toBe("Aug 1, 2023 isn't open");
  expect(
    dateInputError(
      checkDateInput("08/11/2023", us, min, null),
      messages,
      "en-US",
      us
    )
  ).toBe("");
});

test.describe("The picker's locale", () => {
  test("is the page's language, with the browser's region when the page names none", () => {
    // A Canadian browser on a page in English writes dates as Canada does
    expect(pickerLocale("en", ["en-CA", "fr-CA"])).toBe("en-CA");
    // The first of the browser's languages that matches the page's
    expect(pickerLocale("fr", ["en-CA", "fr-CA"])).toBe("fr-CA");
    // The page's script is kept
    expect(pickerLocale("zh-Hant", ["zh-TW"])).toBe("zh-Hant-TW");
  });

  test("is the page's language alone when it names a region, or the browser's languages don't match", () => {
    expect(pickerLocale("en-GB", ["en-CA"])).toBe("en-GB");
    expect(pickerLocale("fr", ["en-CA"])).toBe("fr");
    expect(pickerLocale("en", ["en"])).toBe("en");
    // A browser language that isn't a tag is passed over
    expect(pickerLocale("en", ["not a tag", "en-CA"])).toBe("en-CA");
  });

  test("is the browser's language on a page without one", () => {
    expect(pickerLocale(null, ["en-CA", "fr-CA"])).toBe("en-CA");
    expect(pickerLocale("", [])).toBe("en-US");
  });
});
