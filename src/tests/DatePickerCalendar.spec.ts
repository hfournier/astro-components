import { test, expect } from "@playwright/test";
import {
  addDays,
  addMonths,
  compareDates,
  allowedMonths,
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

  test("names the weekdays from the locale's first day, short and in full", () => {
    const en = weekdayNames("en-US", 0);
    expect(en[0]).toEqual({ narrow: "S", long: "Sunday" });
    expect(en[6]).toEqual({ narrow: "S", long: "Saturday" });
    const fr = weekdayNames("fr", 1);
    expect(fr[0]).toEqual({ narrow: "L", long: "lundi" });
  });
});
