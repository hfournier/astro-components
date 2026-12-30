// The time picker's clock math: times with no date or time zone, the numbers on M3's dial
// and where they sit, the number under a point, where each key moves focus, and what a number
// typed in the input means (ADR-0049). Pure, so it's
// tested once outside a browser, and the build-time check on `value` uses it too, an exception
// to ADR-0021 recorded in ADR-0048.
import { toLatinDigits } from "./date-picker";
import type { StringsOf } from "./i18n";
import type timePicker from "./i18n/time-picker";

/**
 * A time of day, its hour from 0 to 23 and its minute from 0 to 59.
 */
export type ClockTime = { hour: number; minute: number };

/**
 * What the dial shows: the hours, or the minutes.
 */
export type DialMode = "hour" | "minute";

/**
 * A number on the dial: its value, its angle in degrees clockwise from the top, and whether it's
 * on the inner ring, as a 24-hour dial's 12 to 23 are.
 */
export type DialNumber = { value: number; angle: number; isInner: boolean };

const TWO_DIGITS = /^(\d{2}):(\d{2})$/;

/**
 * Midnight, the time a picker opens on without one, as Compose's state does.
 */
export const MIDNIGHT: ClockTime = { hour: 0, minute: 0 };

/**
 * Reads a time written `HH:MM`, as a time input's value, in 24 hours.
 *
 * @param value - The time, e.g. `"07:05"`.
 * @returns The time, or null if it isn't written so or doesn't exist.
 */
export const parseIsoTime = (value: string): ClockTime | null => {
  const match = TWO_DIGITS.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? { hour, minute } : null;
};

/**
 * Writes a time `HH:MM`, as a time input's value.
 *
 * @param time - The time.
 * @returns It written, e.g. `"07:05"`.
 */
export const toIsoTime = ({ hour, minute }: ClockTime) =>
  `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

/**
 * Whether a language writes times on a 24-hour clock, as `Intl` formats them.
 *
 * @param locale - A BCP 47 language tag, e.g. `"en-GB"`.
 * @returns True for a 24-hour clock, false for a 12-hour one.
 */
export const is24HourFor = (locale: string) => {
  const { hourCycle } = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
  }).resolvedOptions();
  return hourCycle === "h23" || hourCycle === "h24";
};

/**
 * The hour a clock shows: 12 for midnight and noon on a 12-hour clock.
 *
 * @param hour - The hour, 0 to 23.
 * @param is24Hour - Whether the clock is a 24-hour one.
 * @returns The hour shown.
 */
export const displayHour = (hour: number, is24Hour: boolean) =>
  is24Hour ? hour : hour % 12 || 12;

/**
 * A time with the hour picked on the dial: on a 12-hour dial, in the time's period.
 *
 * @param time - The time.
 * @param dialHour - The hour picked, 1 to 12 on a 12-hour dial, 0 to 23 on a 24-hour one.
 * @param is24Hour - Whether the dial is a 24-hour one.
 * @returns The time with that hour.
 */
export const withDialHour = (
  time: ClockTime,
  dialHour: number,
  is24Hour: boolean
): ClockTime => ({
  ...time,
  hour: is24Hour ? dialHour : (dialHour % 12) + (time.hour >= 12 ? 12 : 0),
});

/**
 * A time in the morning or the afternoon: its hour moves 12 hours if it's in the other.
 *
 * @param time - The time.
 * @param isPm - True for the afternoon (PM), false for the morning (AM).
 * @returns The time in that period.
 */
export const withPeriod = (time: ClockTime, isPm: boolean): ClockTime => ({
  ...time,
  hour: (time.hour % 12) + (isPm ? 12 : 0),
});

/**
 * A value's angle on the dial, in degrees clockwise from the top.
 *
 * @param mode - Hours or minutes.
 * @param value - The hour, 0 to 23, or the minute, 0 to 59.
 * @returns Its angle, 0 to 354.
 */
export const dialAngle = (mode: DialMode, value: number) =>
  mode === "hour" ? (value % 12) * 30 : value * 6;

/**
 * The numbers on the dial, in their order round it. A 12-hour dial's hours are 12 then 1 to 11;
 * a 24-hour dial's are 0 to 11 on the outer ring and 12 to 23 on the inner one, as M3 lays them
 * out; the minutes are 0 to 55 in fives.
 *
 * @param mode - Hours or minutes.
 * @param is24Hour - Whether the dial is a 24-hour one.
 * @returns The numbers, clockwise from the top, the outer ring first.
 */
export const dialNumbers = (
  mode: DialMode,
  is24Hour: boolean
): DialNumber[] => {
  const ring = (values: number[], isInner: boolean) =>
    values.map((value) => ({ value, angle: dialAngle(mode, value), isInner }));
  const twelve = Array.from({ length: 12 }, (_, index) => index);
  if (mode === "minute")
    return ring(
      twelve.map((index) => index * 5),
      false
    );
  if (!is24Hour) return ring([12, ...twelve.slice(1)], false);
  return [
    ...ring(twelve, false),
    ...ring(
      twelve.map((index) => index + 12),
      true
    ),
  ];
};

/**
 * A point's angle round the dial's center, in degrees clockwise from the top.
 *
 * @param x - The point's distance right of the center.
 * @param y - Its distance below the center.
 * @returns Its angle, 0 to 360.
 */
export const pointAngle = (x: number, y: number) =>
  ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;

/**
 * The number on a minutes dial nearest a minute, as Compose's: the five the dial focuses, for a
 * minute between its numbers.
 *
 * @param minute - The minute, 0 to 59.
 * @returns The nearest of 0 to 55 in fives.
 */
export const nearestDialMinute = (minute: number) =>
  (Math.round(minute / 5) * 5) % 60;

// A 24-hour dial's point is on the inner ring when it's closer to the center than halfway
// between the rings, 69 and 101 of its 256 out, where the numbers' 48px targets meet. Compose's
// limit is 74, which would give the outer hour to a press on the outer half of an inner number.
const INNER_RING_LIMIT = (69 + 101) / 2 / 256;

/**
 * The number nearest a point on the dial, as a tap or a drag picks it.
 *
 * @param x - The point's distance right of the dial's center, in px.
 * @param y - Its distance below the center, in px.
 * @param size - The dial's diameter, in px.
 * @param mode - Hours or minutes.
 * @param is24Hour - Whether the dial is a 24-hour one.
 * @param minuteStep - The minutes it rounds to: 1 as a drag picks them, 5 as a tap does.
 * @returns The hour, 1 to 12 on a 12-hour dial, 0 to 23 on a 24-hour one, or the minute.
 */
export const dialValueAt = (
  x: number,
  y: number,
  size: number,
  mode: DialMode,
  is24Hour: boolean,
  minuteStep = 1
) => {
  const degrees = pointAngle(x, y);
  if (mode === "minute") {
    const step = minuteStep * 6;
    return (Math.round(degrees / step) * minuteStep) % 60;
  }
  const hour = Math.round(degrees / 30) % 12;
  if (!is24Hour) return hour || 12;
  const isInner = Math.hypot(x, y) < INNER_RING_LIMIT * size;
  return hour + (isInner ? 12 : 0);
};

/**
 * The turn nearest another that points the same way as an angle, so the selector moves the
 * shorter way round to it.
 *
 * @param from - The selector's turn now, in degrees, any number of times round.
 * @param to - The angle it points to next, 0 to 360.
 * @returns A turn pointing at `to`, at most half a turn from `from`.
 */
export const nearestTurn = (from: number, to: number) => {
  const difference = ((((to - from) % 360) + 540) % 360) - 180;
  return from + difference;
};

/**
 * Where a key moves focus round the dial, as M3's Accessibility page has it: Right and Down
 * clockwise, Left and Up the other way, round the ends, a 24-hour dial's outer ring then its
 * inner one; Home and End to the first and the last.
 *
 * @param index - The focused number's place in `dialNumbers`.
 * @param count - How many numbers the dial has.
 * @param key - The key, as `KeyboardEvent.key`.
 * @returns The place the key moves to, or null for a key that doesn't move.
 */
export const dialKeyTarget = (index: number, count: number, key: string) => {
  const step = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
  }[key];
  if (step !== undefined) return (index + step + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
};

/**
 * A number of the clock in a language's digits, with at least so many of them.
 *
 * @param locale - A BCP 47 language tag.
 * @param value - The number.
 * @param minDigits - The fewest digits, 2 for minutes, "05".
 * @returns It written.
 */
export const formatTimeNumber = (
  locale: string,
  value: number,
  minDigits: number
) =>
  new Intl.NumberFormat(locale, {
    minimumIntegerDigits: minDigits,
    useGrouping: false,
  }).format(value);

/**
 * A number on the dial's name, as M3's Accessibility page gives it: "Hour 7 of 12" on a 12-hour
 * dial, "Hour 23" on a 24-hour one, "Minute 25 of 60", the number in the digits the dial shows
 * it in, so its name holds what's seen.
 *
 * @param locale - The locale whose digits the dial shows.
 * @param strings - The time picker's words in the language.
 * @param mode - Hours or minutes.
 * @param value - The number.
 * @param is24Hour - Whether the dial is a 24-hour one.
 * @returns Its name.
 */
export const dialNumberLabel = (
  locale: string,
  strings: StringsOf<typeof timePicker>,
  mode: DialMode,
  value: number,
  is24Hour: boolean
) => {
  const { hourOf12, hourOf24, minuteOf60 } = strings;
  const template =
    mode === "minute" ? minuteOf60 : is24Hour ? hourOf24 : hourOf12;
  return template.replace("{value}", formatTimeNumber(locale, value, 1));
};

/**
 * What's typed in an hour or minute field, in Latin digits: digits of Latin or another numbering
 * system a keyboard may type, as the date input reads them (`toLatinDigits`), without the
 * direction marks a page may copy in with them.
 *
 * @param text - What's typed.
 * @returns Its digits, or null if it holds anything else, even a digit of a system not read.
 */
export const typedDigits = (text: string) => {
  const digits = toLatinDigits(text.replace(/\p{Cf}/gu, ""));
  return /^\d*$/.test(digits) ? digits : null;
};

/**
 * The number typed in an hour or minute field: one or two digits, as `typedDigits` reads them.
 *
 * @param text - The field's text.
 * @returns The number, or null if the text isn't one or two digits.
 */
export const readTypedNumber = (text: string) => {
  const digits = typedDigits(text);
  return digits && digits.length <= 2 ? Number(digits) : null;
};

/**
 * The hour a number typed in the hour field means: on a 12-hour clock 1 to 12, in the period
 * chosen, as Compose's error message says ("Hour must be 1–12"), though Compose itself takes 0;
 * on a 24-hour one 0 to 23.
 *
 * @param typed - The number typed.
 * @param is24Hour - Whether the clock is a 24-hour one.
 * @param isPm - On a 12-hour clock, whether PM is chosen.
 * @returns The hour, 0 to 23, or null if the number isn't one.
 */
export const typedHour = (typed: number, is24Hour: boolean, isPm: boolean) => {
  if (is24Hour) return typed <= 23 ? typed : null;
  if (typed < 1 || typed > 12) return null;
  return (typed % 12) + (isPm ? 12 : 0);
};

/**
 * The minute a number typed in the minute field means.
 *
 * @param typed - The number typed.
 * @returns The minute, 0 to 59, or null if the number isn't one.
 */
export const typedMinute = (typed: number) => (typed <= 59 ? typed : null);
