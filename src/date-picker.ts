/**
 * The date pickers' calendar: plain dates, with no time or time zone, as `<input type="date">`
 * gives them, the days of a month laid out from a locale's first day of the week, and where each
 * of M3's keys moves focus. Used by DatePickerModal's build-time checks and by its script.
 */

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
