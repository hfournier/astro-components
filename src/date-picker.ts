/**
 * The date pickers' calendar: plain dates, with no time or time zone, as `<input type="date">`
 * gives them, the days of a month laid out from a locale's first day of the week, and where each
 * of M3's keys moves focus, and what the pickers' scripts draw alike. Used by the pickers'
 * build-time checks and by their scripts.
 */

import { animateMotion } from "./utils";

/** A day on the calendar: its year, its month from 1 to 12 and its day of the month. */
export type CalendarDate = { year: number; month: number; day: number };

// Compose's DatePickerDefaults.YearRange, the years a picker offers without a min or max
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;

/**
 * The date at UTC midnight, so that adding days never meets a daylight saving change, and
 * formatting it with `timeZone: "UTC"` never moves it a day. Set in one call, as `Date.UTC` reads
 * years 0 to 99 as 1900 to 1999, and a day past the month's end rolls into the next.
 *
 * @param date - The date.
 */
export const toUtc = ({ year, month, day }: CalendarDate) => {
  const time = new Date(0);
  time.setUTCFullYear(year, month - 1, day);
  return time;
};
const fromUtc = (time: Date): CalendarDate => ({
  year: time.getUTCFullYear(),
  month: time.getUTCMonth() + 1,
  day: time.getUTCDate(),
});

/**
 * The number of days in a month.
 *
 * @param year - The year, e.g. `2024`.
 * @param month - The month, from 1 to 12.
 */
export const daysInMonth = (year: number, month: number) =>
  toUtc({ year, month: month + 1, day: 0 }).getUTCDate();

/**
 * Reads a date written as `<input type="date">`'s value is, `YYYY-MM-DD`.
 *
 * @param value - The date, e.g. `"2023-08-17"`.
 * @returns The date, or `null` if it isn't written that way or doesn't exist (`"2023-02-30"`).
 */
export const parseIsoDate = (value: string): CalendarDate | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month))
    return null;
  return { year, month, day };
};

/**
 * Writes a date as `YYYY-MM-DD`, the form a date input's value and a dialog's `returnValue` take.
 *
 * @param date - The date.
 * @returns The date, e.g. `"2023-08-17"`.
 */
export const toIsoDate = ({ year, month, day }: CalendarDate) =>
  [String(year).padStart(4, "0"), month, day]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

/**
 * Compares two dates in calendar order, as `Array.prototype.sort` wants.
 *
 * @returns Less than 0 if `a` comes first, more than 0 if `b` does, 0 if they're the same day.
 */
export const compareDates = (a: CalendarDate, b: CalendarDate) =>
  a.year - b.year || a.month - b.month || a.day - b.day;

/** Whether two dates are the same day; `null` is no day. */
export const isSameDate = (a: CalendarDate | null, b: CalendarDate | null) =>
  !!a && !!b && compareDates(a, b) === 0;

/**
 * The date a number of days later, or earlier for a negative number.
 *
 * @param date - The date to count from.
 * @param days - The days to add.
 */
export const addDays = (date: CalendarDate, days: number) => {
  const time = toUtc(date);
  time.setUTCDate(time.getUTCDate() + days);
  return fromUtc(time);
};

/**
 * The same day a number of months later, or earlier for a negative number, or that month's last
 * day if it's shorter (January 31 and one month is February 28 or 29).
 *
 * @param date - The date to count from.
 * @param months - The months to add; 12 for a year.
 */
export const addMonths = (date: CalendarDate, months: number) => {
  const index = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
};

/**
 * The date, moved into the allowed range if it's outside it.
 *
 * @param date - The date.
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const clampDate = (
  date: CalendarDate,
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  if (min && compareDates(date, min) < 0) return min;
  if (max && compareDates(date, max) > 0) return max;
  return date;
};

/**
 * Whether a date is in the allowed range, and in the years the picker offers.
 *
 * @param date - The date.
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const isDateSelectable = (
  date: CalendarDate,
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  const { first, last } = allowedRange(min, max);
  return compareDates(date, first) >= 0 && compareDates(date, last) <= 0;
};

/**
 * The first and last dates a picker allows: `min` and `max`, or the first and last days of the
 * years it offers without them.
 *
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const allowedRange = (
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  const years = pickerYears(min, max);
  return {
    first: min ?? { year: years[0], month: 1, day: 1 },
    last: max ?? { year: years[years.length - 1], month: 12, day: 31 },
  };
};

/**
 * The years a picker offers: from the first allowed date's year to the last's, or Compose's 1900
 * to 2100 without them. With only one, and it outside those years, the other side runs 200 years
 * from it.
 *
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const pickerYears = (
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  // A bound outside Compose's years keeps as many on its other side
  const span = LAST_YEAR - FIRST_YEAR;
  const first =
    min?.year ?? (max && max.year < FIRST_YEAR ? max.year - span : FIRST_YEAR);
  const last =
    max?.year ?? (min && min.year > LAST_YEAR ? min.year + span : LAST_YEAR);
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
};

/**
 * Whether a month has at least one allowed day, so the picker can show it.
 *
 * @param year - The year.
 * @param month - The month, from 1 to 12.
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const isMonthSelectable = (
  year: number,
  month: number,
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  const { first, last } = allowedRange(min, max);
  return (
    compareDates({ year, month, day: daysInMonth(year, month) }, first) >= 0 &&
    compareDates({ year, month, day: 1 }, last) <= 0
  );
};

/**
 * A month's cells, as M3's modal date picker lays them out: six weeks of seven days from the
 * locale's first day of the week, each the day of the month, or `null` for a blank before the
 * month's first day or after its last.
 *
 * @param year - The year.
 * @param month - The month, from 1 to 12.
 * @param firstDayOfWeek - The week's first day, 0 for Sunday to 6 for Saturday.
 * @returns 42 cells, a week per seven.
 */
export const monthCells = (
  year: number,
  month: number,
  firstDayOfWeek: number
) => {
  const first = toUtc({ year, month, day: 1 }).getUTCDay();
  const blanks = (first - firstDayOfWeek + 7) % 7;
  const days = daysInMonth(year, month);
  return Array.from({ length: 42 }, (_, index) => {
    const day = index - blanks + 1;
    return day >= 1 && day <= days ? day : null;
  });
};

/**
 * A month's dates, as M3's docked date picker lays them out: six weeks from the locale's first day
 * of the week, the blanks before the month's first day and after its last filled with the days of
 * the months around it.
 *
 * @param year - The year.
 * @param month - The month, from 1 to 12.
 * @param firstDayOfWeek - The week's first day, 0 for Sunday to 6 for Saturday.
 * @returns 42 dates, a week per seven.
 */
export const monthGridDates = (
  year: number,
  month: number,
  firstDayOfWeek: number
) => {
  const first = { year, month, day: 1 };
  const blanks = (toUtc(first).getUTCDay() - firstDayOfWeek + 7) % 7;
  return Array.from({ length: 42 }, (_, index) =>
    addDays(first, index - blanks)
  );
};

// CLDR's regions whose weeks start on a Sunday or a Saturday; the rest start on a Monday. Only
// read where the browser's Intl has no week info (Firefox, as of 2026).
const SUNDAY_FIRST = new Set(
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(
    " "
  )
);
const SATURDAY_FIRST = new Set(
  "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" ")
);

/**
 * The first day of the week in a locale, from the browser's `Intl` week info, or CLDR's regions
 * where it has none.
 *
 * @param locale - A BCP 47 language tag, e.g. `"en-US"` or `"fr"`; a language alone takes its
 * likeliest region.
 * @returns 0 for Sunday to 6 for Saturday, as `Date.getUTCDay()`.
 */
export const firstDayOfWeekFor = (locale: string) => {
  let intlLocale: Intl.Locale;
  try {
    intlLocale = new Intl.Locale(locale);
  } catch {
    return 1;
  }
  const withWeekInfo = intlLocale as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const weekInfo = withWeekInfo.getWeekInfo?.() ?? withWeekInfo.weekInfo;
  // Intl numbers the days 1 for Monday to 7 for Sunday
  if (weekInfo) return weekInfo.firstDay % 7;
  const region = intlLocale.maximize().region ?? "";
  if (SUNDAY_FIRST.has(region)) return 0;
  if (SATURDAY_FIRST.has(region)) return 6;
  return 1;
};

/**
 * Where a key moves focus in a month's grid, as M3's Accessibility page lists the keys: the
 * arrows a day or a week (left and right mirrored right to left), Home and End the month's first
 * and last day, Page Up and Down a month, and with Shift a year. Kept within the allowed range.
 *
 * @param from - The focused date.
 * @param key - The key, as `KeyboardEvent.key`.
 * @param options - Whether Shift is held, whether the grid is right to left, and the allowed
 * range.
 * @returns The date to focus, or `null` for a key that doesn't move focus.
 */
export const keyTarget = (
  from: CalendarDate,
  key: string,
  options: {
    shiftKey: boolean;
    isRtl: boolean;
    min: CalendarDate | null;
    max: CalendarDate | null;
  }
): CalendarDate | null => {
  const { shiftKey, isRtl, min, max } = options;
  const forward = isRtl ? -1 : 1;
  const moves: Record<string, () => CalendarDate> = {
    ArrowLeft: () => addDays(from, -forward),
    ArrowRight: () => addDays(from, forward),
    ArrowUp: () => addDays(from, -7),
    ArrowDown: () => addDays(from, 7),
    Home: () => ({ ...from, day: 1 }),
    End: () => ({ ...from, day: daysInMonth(from.year, from.month) }),
    PageUp: () => addMonths(from, shiftKey ? -12 : -1),
    PageDown: () => addMonths(from, shiftKey ? 12 : 1),
  };
  const target = Object.hasOwn(moves, key) ? moves[key]() : null;
  if (!target) return null;
  const { first, last } = allowedRange(min, max);
  return clampDate(target, first, last);
};

/** A range of dates being picked: its start, then its end, either `null` until it's picked. */
export type DateRange = {
  start: CalendarDate | null;
  end: CalendarDate | null;
};

/**
 * The range after a day is picked, as Compose's range picker does it: the first day picked starts
 * it, a day on or after the start ends it, and an earlier day, or any day once both are picked,
 * starts it again.
 *
 * @param range - The range so far.
 * @param date - The day picked.
 */
export const nextRange = (range: DateRange, date: CalendarDate): DateRange =>
  range.start && !range.end && compareDates(date, range.start) >= 0
    ? { start: range.start, end: date }
    : { start: date, end: null };

/**
 * A day's part in a range: its `start` or `end`, `middle` for the days between them, or `single`
 * for a start alone or a range of one day. `null` for a day outside it.
 *
 * @param date - The day.
 * @param range - The range.
 */
export const rangePartOf = (
  date: CalendarDate,
  { start, end }: DateRange
): "start" | "end" | "middle" | "single" | null => {
  if (!start) return null;
  if (!end || isSameDate(start, end))
    return isSameDate(date, start) ? "single" : null;
  if (isSameDate(date, start)) return "start";
  if (isSameDate(date, end)) return "end";
  return compareDates(date, start) > 0 && compareDates(date, end) < 0
    ? "middle"
    : null;
};

/**
 * The months a range picker lists, from the first allowed month to the last.
 *
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 * @returns Each month's year and month, from 1 to 12, in order.
 */
export const allowedMonths = (
  min: CalendarDate | null,
  max: CalendarDate | null
) => {
  const { first, last } = allowedRange(min, max);
  const count = (last.year - first.year) * 12 + last.month - first.month + 1;
  return Array.from({ length: count }, (_, index) => {
    const { year, month } = addMonths({ ...first, day: 1 }, index);
    return { year, month };
  });
};

/**
 * The number of weeks a month's days fall in, from the locale's first day of the week: four to
 * six.
 *
 * @param year - The year.
 * @param month - The month, from 1 to 12.
 * @param firstDayOfWeek - The week's first day, 0 for Sunday to 6 for Saturday.
 */
export const weeksInMonth = (
  year: number,
  month: number,
  firstDayOfWeek: number
) => {
  const cells = monthCells(year, month, firstDayOfWeek);
  return Math.ceil((cells.findLastIndex((day) => day !== null) + 1) / 7);
};

// Always the Gregorian calendar the grid lays out, in languages whose default isn't (Thai,
// Persian), and at UTC, so the time zone never moves a date a day. Each is made once, as a range
// picker writes a subhead for every month it lists.
const formatters = new Map<string, Intl.DateTimeFormat>();
const formatter = (locale: string, options: Intl.DateTimeFormatOptions) => {
  const key = locale + JSON.stringify(options);
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat(locale, {
      ...options,
      timeZone: "UTC",
      calendar: "gregory",
    });
    formatters.set(key, cached);
  }
  return cached;
};

/**
 * Writes a date in a locale.
 *
 * @param locale - A BCP 47 language tag, e.g. `"fr"`.
 * @param date - The date.
 * @param options - What to write, as `Intl.DateTimeFormat`'s options.
 */
export const formatDate = (
  locale: string,
  date: CalendarDate,
  options: Intl.DateTimeFormatOptions
) => formatter(locale, options).format(toUtc(date));

/**
 * Writes a range of dates in a locale, writing once what its ends share, as "Aug 17 – 24, 2023".
 *
 * @param locale - A BCP 47 language tag, e.g. `"fr"`.
 * @param start - The range's first day.
 * @param end - Its last day.
 * @param options - What to write, as `Intl.DateTimeFormat`'s options.
 */
export const formatRange = (
  locale: string,
  start: CalendarDate,
  end: CalendarDate,
  options: Intl.DateTimeFormatOptions
) => formatter(locale, options).formatRange(toUtc(start), toUtc(end));

/**
 * The weekdays' names in a locale, from its first day of the week: narrow, as a calendar's column
 * heads show them, and in full.
 *
 * @param locale - A BCP 47 language tag, e.g. `"fr"`.
 * @param firstDayOfWeek - The week's first day, 0 for Sunday to 6 for Saturday.
 */
export const weekdayNames = (locale: string, firstDayOfWeek: number) =>
  Array.from({ length: 7 }, (_, index) => {
    // January 1, 2023 was a Sunday
    const day = {
      year: 2023,
      month: 1,
      day: 1 + ((firstDayOfWeek + index) % 7),
    };
    return {
      narrow: formatDate(locale, day, { weekday: "narrow" }),
      long: formatDate(locale, day, { weekday: "long" }),
    };
  });

/**
 * The months' names in a locale, short, as a docked picker's month menu button shows them, and in
 * full, as its month menu lists them. Each is the form a month takes alone, not the one a date
 * gives it (Russian's "август", not "августа").
 *
 * @param locale - A BCP 47 language tag, e.g. `"fr"`.
 */
export const monthNames = (locale: string) =>
  Array.from({ length: 12 }, (_, index) => {
    const month = { year: 2023, month: index + 1, day: 1 };
    return {
      short: formatDate(locale, month, { month: "short" }),
      long: formatDate(locale, month, { month: "long" }),
    };
  });

/** Today, where the page is. */
export const today = (): CalendarDate => {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
};

/** A part of a typed date. */
export type DatePart = "day" | "month" | "year";

/**
 * How a locale writes a date as numbers: the order of its day, month and year, the separator
 * between them, and the hint a date input shows, as Compose's, such as `MM/DD/YYYY`.
 */
export type DateInputFormat = {
  order: DatePart[];
  separator: string;
  pattern: string;
};

const PATTERN_LETTERS = { day: "DD", month: "MM", year: "YYYY" } as const;

/**
 * How a locale writes a date as numbers, from `Intl.DateTimeFormat`'s parts.
 *
 * @param locale - A BCP 47 language tag, e.g. `"fr"`.
 */
export const dateInputFormat = (locale: string): DateInputFormat => {
  const parts = formatter(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(toUtc({ year: 2023, month: 8, day: 17 }));
  const order = parts
    .map(({ type }) => type)
    .filter((type): type is DatePart =>
      ["day", "month", "year"].includes(type)
    );
  // The first separator, without the spaces some locales put after it ("2023. 08. 17.") or the
  // direction marks some put around it (Arabic)
  const separator =
    parts
      .find(({ type }) => type === "literal")
      ?.value.replace(/[\s\p{Cf}]/gu, "") || "/";
  return {
    order,
    separator,
    pattern: order.map((part) => PATTERN_LETTERS[part]).join(separator),
  };
};

// The digits of the numbering systems a keyboard may type, each mapped to its Latin digit
const NUMBERING_SYSTEMS = [
  "arab",
  "arabext",
  "beng",
  "deva",
  "fullwide",
  "khmr",
  "laoo",
  "mymr",
  "thai",
  "tibt",
];
let latinDigits: Map<string, string> | undefined;
// Exported for the time picker's fields too, which read typed digits the same way
export const toLatinDigits = (text: string) => {
  latinDigits ??= new Map(
    NUMBERING_SYSTEMS.flatMap((system) => {
      const format = new Intl.NumberFormat(`en-u-nu-${system}`, {
        useGrouping: false,
      });
      return Array.from({ length: 10 }, (_, digit) => [
        format.format(digit),
        String(digit),
      ]);
    })
  );
  return text.replace(/\p{Nd}/gu, (digit) => latinDigits!.get(digit) ?? digit);
};

/**
 * Reads a typed date, as M3's Accessibility page asks: in the locale's order, its parts
 * separated by dashes, spaces, slashes or dots, with or without leading zeros, or as eight digits
 * in its order. A date written `YYYY-MM-DD`, its year first, reads in any locale. The year has
 * four digits, as two would be ambiguous.
 *
 * @param text - What was typed.
 * @param format - The locale's format, from `dateInputFormat`.
 * @returns The date, or `null` if the text isn't one.
 */
export const parseDateInput = (
  text: string,
  { order }: DateInputFormat
): CalendarDate | null => {
  // Without direction marks, which a page may copy in with a date, and in Latin digits, as a
  // phone's keyboard may type Arabic-Indic or other digits
  const trimmed = toLatinDigits(text.replace(/\p{Cf}/gu, "")).trim();
  let numbers: string[];
  let partOrder = order;
  if (/^\d{8}$/.test(trimmed)) {
    // Eight digits: two for the day and month, four for the year, in the locale's order
    let at = 0;
    numbers = order.map((part) => {
      const length = part === "year" ? 4 : 2;
      at += length;
      return trimmed.slice(at - length, at);
    });
  } else {
    // A separator at either end, as Korean writes one after the day, is dropped
    numbers = trimmed.split(/[\s./-]+/).filter(Boolean);
    if (numbers.length === 3 && /^\d{4}$/.test(numbers[0]))
      partOrder = ["year", "month", "day"];
  }
  if (numbers.length !== 3 || !numbers.every((n) => /^\d+$/.test(n)))
    return null;
  const value = Object.fromEntries(
    partOrder.map((part, index) => [part, numbers[index]])
  ) as Record<DatePart, string>;
  if (value.year.length !== 4 || value.day.length > 2 || value.month.length > 2)
    return null;
  return parseIsoDate(
    `${value.year}-${value.month.padStart(2, "0")}-${value.day.padStart(2, "0")}`
  );
};

/**
 * Writes a date as the hint shows it, such as `08/17/2023`.
 *
 * @param date - The date.
 * @param format - The locale's format, from `dateInputFormat`.
 */
export const formatDateInput = (
  { year, month, day }: CalendarDate,
  { order, separator }: DateInputFormat
) => {
  const value = {
    day: String(day).padStart(2, "0"),
    month: String(month).padStart(2, "0"),
    year: String(year).padStart(4, "0"),
  };
  return order.map((part) => value[part]).join(separator);
};

/** What a date input holds: a date that can be picked, nothing, or why it isn't one. */
export type DateInputCheck =
  | { date: CalendarDate | null; error: null }
  | { date: null; error: "format" }
  | { date: null; error: "not-allowed"; typed: CalendarDate };

/**
 * Checks a typed date as Compose's date input does: against the locale's pattern, then the
 * allowed range (1900 to 2100 without `min` and `max`).
 *
 * @param text - What was typed.
 * @param format - The locale's format, from `dateInputFormat`.
 * @param min - The first allowed date, or `null` for none.
 * @param max - The last allowed date, or `null` for none.
 */
export const checkDateInput = (
  text: string,
  format: DateInputFormat,
  min: CalendarDate | null,
  max: CalendarDate | null
): DateInputCheck => {
  if (!text.trim()) return { date: null, error: null };
  const date = parseDateInput(text, format);
  if (!date) return { date: null, error: "format" };
  if (!isDateSelectable(date, min, max))
    return { date: null, error: "not-allowed", typed: date };
  return { date, error: null };
};

/** The words for a date input's errors, `{pattern}` and `{date}` in them filled in. */
export type DateInputMessages = { invalidFormat: string; notAllowed: string };

/**
 * A date input's error, in its words, or `""` for none.
 *
 * @param check - The date input's check, from `checkDateInput`.
 * @param messages - The words for each error.
 * @param locale - A BCP 47 language tag, e.g. `"fr"`, for the date typed.
 * @param format - The locale's format, whose pattern fills `{pattern}`.
 */
export const dateInputError = (
  check: DateInputCheck,
  messages: DateInputMessages,
  locale: string,
  format: DateInputFormat
) => {
  if (check.error === "format")
    return messages.invalidFormat.replaceAll("{pattern}", format.pattern);
  if (check.error === "not-allowed")
    return messages.notAllowed.replaceAll(
      "{date}",
      formatDate(locale, check.typed, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    );
  return "";
};

/**
 * The locale a picker writes and reads dates in. The page's language says what language its
 * text is in, but a bare language such as `"en"` says nothing of how its reader writes dates, so
 * it takes the region of the first of the browser's languages in the same language: a Canadian
 * browser on a page in `"en"` writes dates as `"en-CA"` does. A page that names a region keeps
 * it, and a page without a language uses the browser's.
 *
 * @param pageLanguage - The `lang` of the nearest element with one, or `null` for none.
 * @param browserLanguages - The browser's languages, as `navigator.languages`.
 */
export const pickerLocale = (
  pageLanguage: string | null,
  browserLanguages: readonly string[]
) => {
  if (!pageLanguage) return browserLanguages[0] || "en-US";
  try {
    const page = new Intl.Locale(pageLanguage);
    if (page.region) return pageLanguage;
    // A browser language that isn't a tag is passed over
    const match = browserLanguages
      .map((tag) => {
        try {
          return new Intl.Locale(tag);
        } catch {
          return null;
        }
      })
      .find((tag) => tag?.language === page.language && tag.region);
    return match
      ? new Intl.Locale(pageLanguage, { region: match!.region }).toString()
      : pageLanguage;
  } catch {
    // A lang that isn't a language tag is left for Intl to fall back from
    return pageLanguage;
  }
};

// What the pickers' scripts draw alike

/**
 * What a picker's 40px day circle, or the modal picker's year pill, does in every state: color
 * changes on fast effects, M3's state layer over the border too, and the focus ring, offset in
 * the picker's surface.
 */
export const pickerStateClasses = [
  "motion-safe:transition-colors",
  "before:absolute before:-inset-px before:-z-10 before:rounded-full before:bg-current before:opacity-0 motion-safe:before:transition-opacity",
  "focus-visible:ring-3 focus-visible:ring-(--theme-color-focus-ring-on-bg) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-color-wrapper-bg) focus-visible:forced-focus-ring",
];

/**
 * A day's 40px circle in its 48px cell, which is its target, in every picker. An allowed day
 * shows M3's state layer, 8% hovered and 10% focused or pressed; a day outside the allowed range
 * is at 38%, as Compose's disabled days. Each picker adds how today and its dates picked look.
 */
export const dayClasses = [
  "relative isolate mx-auto grid size-10 cursor-pointer place-items-center rounded-full border border-transparent text-base leading-6 tracking-[0.5px] text-(--theme-color-on-surface) outline-none",
  ...pickerStateClasses,
  "not-aria-disabled:hover:before:opacity-8 not-aria-disabled:focus-visible:before:opacity-10 not-aria-disabled:active:before:opacity-10",
  "after:absolute after:-inset-1.25",
  "aria-disabled:cursor-default aria-disabled:opacity-38",
  // Forced colors would draw the transparent border, which is today's outline, on every day
  "forced-colors:not-aria-[current=date]:border-[Canvas]",
];

/**
 * How the modal and docked pickers show today and the date picked, in the day's cell: today
 * outlined in primary, the date picked filled in primary, in on-primary.
 */
export const singleDayClasses = [
  "group-not-aria-selected:aria-[current=date]:border-(--theme-color-primary) group-not-aria-selected:aria-[current=date]:text-(--theme-color-primary)",
  "group-aria-selected:border-(--theme-color-primary) group-aria-selected:bg-(--theme-color-primary) group-aria-selected:text-(--theme-color-on-primary) group-aria-selected:forced-selected",
];

/**
 * Slides a new month's weeks in from the side it comes from, a day's width, on fast spatial, as
 * they fade in on fast effects; nothing with reduced motion.
 *
 * @param weeks - The month's weeks.
 * @param direction - `1` for a later month, `-1` for an earlier one.
 */
export const slideMonth = (weeks: HTMLElement, direction: number) => {
  const isRtl = getComputedStyle(weeks).direction === "rtl";
  const offset = 48 * direction * (isRtl ? -1 : 1);
  animateMotion(
    weeks,
    [{ translate: `${offset}px 0` }, { translate: "0 0" }],
    "fast-spatial"
  );
  animateMotion(weeks, [{ opacity: 0 }, { opacity: 1 }], "fast-effects");
};
