import { test, expect } from "@playwright/test";
import {
  dialAngle,
  dialKeyTarget,
  dialNumberLabel,
  dialNumbers,
  dialValueAt,
  displayHour,
  formatTimeNumber,
  is24HourFor,
  MIDNIGHT,
  nearestDialMinute,
  pointAngle,
  nearestTurn,
  parseIsoTime,
  toIsoTime,
  typedDigits,
  typedHour,
  typedMinute,
  readTypedNumber,
  withDialHour,
  withPeriod,
} from "../time-picker";
import ar from "../i18n/ar";
import en from "../i18n/en";
import fr from "../i18n/fr";

// The time picker's clock math: times with no date, the numbers on the dial and where they
// sit, the number under a point, and where each key moves. It's pure, so it runs once, outside a
// browser.
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "pure functions, the same in every browser"
);

test.describe("ISO times", () => {
  test("parses HH:MM and writes it back", () => {
    expect(parseIsoTime("07:05")).toEqual({ hour: 7, minute: 5 });
    expect(parseIsoTime("23:59")).toEqual({ hour: 23, minute: 59 });
    expect(toIsoTime({ hour: 0, minute: 0 })).toBe("00:00");
    expect(toIsoTime({ hour: 13, minute: 7 })).toBe("13:07");
  });

  test("rejects anything else, and times that don't exist", () => {
    for (const value of [
      "",
      "7:05",
      "07:5",
      "24:00",
      "12:60",
      "07:05:00",
      "7 h 05",
      "07:05 PM",
    ])
      expect(parseIsoTime(value), value).toBeNull();
  });
});

test.describe("A language's clock", () => {
  test("is 12-hour or 24-hour, as the language writes times", () => {
    expect(is24HourFor("en-US")).toBe(false);
    expect(is24HourFor("ko")).toBe(false);
    expect(is24HourFor("fr")).toBe(true);
    expect(is24HourFor("en-GB")).toBe(true);
    expect(is24HourFor("ja")).toBe(true);
  });
});

test.describe("Hours and periods", () => {
  test("a 12-hour clock shows 12 for midnight and noon", () => {
    expect(
      [0, 1, 11, 12, 13, 23].map((hour) => displayHour(hour, false))
    ).toEqual([12, 1, 11, 12, 1, 11]);
    expect([0, 12, 23].map((hour) => displayHour(hour, true))).toEqual([
      0, 12, 23,
    ]);
  });

  test("an hour picked on a 12-hour dial keeps the period", () => {
    const morning = { hour: 9, minute: 30 };
    const evening = { hour: 21, minute: 30 };
    expect(withDialHour(morning, 12, false)).toEqual({ hour: 0, minute: 30 });
    expect(withDialHour(morning, 3, false)).toEqual({ hour: 3, minute: 30 });
    expect(withDialHour(evening, 12, false)).toEqual({ hour: 12, minute: 30 });
    expect(withDialHour(evening, 3, false)).toEqual({ hour: 15, minute: 30 });
    // On a 24-hour dial, the hour is the one picked
    expect(withDialHour(evening, 3, true)).toEqual({ hour: 3, minute: 30 });
  });

  test("the period moves the hour 12 hours, keeping it within the day", () => {
    expect(withPeriod({ hour: 9, minute: 5 }, true)).toEqual({
      hour: 21,
      minute: 5,
    });
    expect(withPeriod({ hour: 21, minute: 5 }, true)).toEqual({
      hour: 21,
      minute: 5,
    });
    expect(withPeriod({ hour: 12, minute: 0 }, false)).toEqual({
      hour: 0,
      minute: 0,
    });
  });
});

test.describe("The dial's numbers", () => {
  test("a 12-hour dial has 12 to 11 on one ring, clockwise from the top", () => {
    const numbers = dialNumbers("hour", false);
    expect(numbers.map(({ value }) => value)).toEqual([
      12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(numbers.every(({ isInner }) => !isInner)).toBe(true);
    expect(numbers.map(({ angle }) => angle)).toEqual(
      Array.from({ length: 12 }, (_, index) => index * 30)
    );
  });

  test("a 24-hour dial has 0 to 11 outside and 12 to 23 inside, as M3 lays it out", () => {
    const numbers = dialNumbers("hour", true);
    expect(numbers.map(({ value }) => value)).toEqual(
      Array.from({ length: 24 }, (_, index) => index)
    );
    expect(numbers.slice(0, 12).every(({ isInner }) => !isInner)).toBe(true);
    expect(numbers.slice(12).every(({ isInner }) => isInner)).toBe(true);
    expect(numbers[12].angle).toBe(0);
    expect(numbers[15].angle).toBe(90);
  });

  test("minutes go round in fives", () => {
    const numbers = dialNumbers("minute", true);
    expect(numbers.map(({ value }) => value)).toEqual(
      Array.from({ length: 12 }, (_, index) => index * 5)
    );
    expect(numbers.map(({ angle }) => angle)).toEqual(
      Array.from({ length: 12 }, (_, index) => index * 30)
    );
  });

  test("a value's angle, clockwise from the top", () => {
    expect(dialAngle("hour", 3)).toBe(90);
    expect(dialAngle("hour", 12)).toBe(0);
    expect(dialAngle("hour", 18)).toBe(180);
    expect(dialAngle("minute", 23)).toBe(138);
  });

  test("are written in the language's digits, minutes in two", () => {
    expect(formatTimeNumber("en-US", 5, 2)).toBe("05");
    expect(formatTimeNumber("en-US", 12, 1)).toBe("12");
    expect(formatTimeNumber("ar-EG", 5, 2)).toBe("٠٥");
  });

  test("are named as M3's Accessibility page names them", () => {
    expect(dialNumberLabel("en", en, "hour", 7, false)).toBe("Hour 7 of 12");
    expect(dialNumberLabel("en", en, "hour", 23, true)).toBe("Hour 23");
    expect(dialNumberLabel("en", en, "minute", 25, false)).toBe(
      "Minute 25 of 60"
    );
    expect(dialNumberLabel("fr", fr, "hour", 7, false)).toBe("Heure 7 sur 12");
  });

  test("are named in the digits they show, so the name holds the number seen", () => {
    expect(dialNumberLabel("ar-EG", ar, "hour", 7, false)).toContain(
      formatTimeNumber("ar-EG", 7, 1)
    );
    expect(dialNumberLabel("ar-EG", ar, "minute", 5, false)).toContain(
      formatTimeNumber("ar-EG", 5, 1)
    );
  });
});

test.describe("The number under a point", () => {
  // A 256px dial, x right and y down from its center
  const size = 256;

  test("is the hour nearest the point's angle", () => {
    expect(dialValueAt(0, -100, size, "hour", false)).toBe(12);
    expect(dialValueAt(100, 0, size, "hour", false)).toBe(3);
    expect(dialValueAt(0, 100, size, "hour", false)).toBe(6);
    expect(dialValueAt(-100, 0, size, "hour", false)).toBe(9);
    // 14° past 12 is still 12; 16° past it is 1
    const at = (degrees: number) => [
      100 * Math.sin((degrees * Math.PI) / 180),
      -100 * Math.cos((degrees * Math.PI) / 180),
    ];
    expect(
      dialValueAt(...(at(14) as [number, number]), size, "hour", false)
    ).toBe(12);
    expect(
      dialValueAt(...(at(16) as [number, number]), size, "hour", false)
    ).toBe(1);
    expect(
      dialValueAt(...(at(-16) as [number, number]), size, "hour", false)
    ).toBe(11);
  });

  test("on a 24-hour dial, the inner ring ends halfway between the rings, where its numbers' targets meet the outer ones'", () => {
    expect(dialValueAt(0, -100, size, "hour", true)).toBe(0);
    expect(dialValueAt(0, -60, size, "hour", true)).toBe(12);
    expect(dialValueAt(60, 0, size, "hour", true)).toBe(15);
    expect(dialValueAt(100, 0, size, "hour", true)).toBe(3);
    // The rings are 69 and 101px out, so they meet at 85px
    expect(dialValueAt(0, -84, size, "hour", true)).toBe(12);
    expect(dialValueAt(0, -85, size, "hour", true)).toBe(0);
    // It scales with the dial
    expect(dialValueAt(0, -42.5, 128, "hour", true)).toBe(0);
    expect(dialValueAt(0, -42, 128, "hour", true)).toBe(12);
  });

  test("is the minute nearest it, or the nearest five", () => {
    const at23 = [
      100 * Math.sin((138 * Math.PI) / 180),
      -100 * Math.cos((138 * Math.PI) / 180),
    ] as [number, number];
    expect(dialValueAt(...at23, size, "minute", false)).toBe(23);
    expect(dialValueAt(...at23, size, "minute", false, 5)).toBe(25);
    // Just left of the top is 59, or 0 in fives
    expect(dialValueAt(-10, -100, size, "minute", false)).toBe(59);
    expect(dialValueAt(-1, -100, size, "minute", false)).toBe(0);
    expect(dialValueAt(-10, -100, size, "minute", false, 5)).toBe(0);
  });
});

test.describe("Points and fives", () => {
  test("a point's angle is clockwise from the top", () => {
    expect(pointAngle(0, -10)).toBe(0);
    expect(pointAngle(10, 0)).toBe(90);
    expect(pointAngle(0, 10)).toBe(180);
    expect(pointAngle(-10, 0)).toBe(270);
  });

  test("a minute's nearest five on the dial, 58 going round to 0", () => {
    expect([0, 2, 3, 23, 57, 58].map(nearestDialMinute)).toEqual([
      0, 0, 5, 25, 55, 0,
    ]);
  });

  test("midnight is the time a picker opens on without one", () => {
    expect(toIsoTime(MIDNIGHT)).toBe("00:00");
  });
});

test.describe("Turning the selector", () => {
  test("takes the shorter way round", () => {
    expect(nearestTurn(0, 330)).toBe(-30);
    expect(nearestTurn(-30, 30)).toBe(30);
    expect(nearestTurn(350, 10)).toBe(370);
    expect(nearestTurn(720, 90)).toBe(810);
    expect(nearestTurn(90, 90)).toBe(90);
  });
});

test.describe("The dial's keys", () => {
  test("Right and Down go clockwise, Left and Up the other way, round the ends", () => {
    expect(dialKeyTarget(0, 12, "ArrowRight")).toBe(1);
    expect(dialKeyTarget(0, 12, "ArrowDown")).toBe(1);
    expect(dialKeyTarget(11, 12, "ArrowRight")).toBe(0);
    expect(dialKeyTarget(0, 12, "ArrowLeft")).toBe(11);
    expect(dialKeyTarget(5, 12, "ArrowUp")).toBe(4);
    // A 24-hour dial goes on from the outer ring's last to the inner ring's first, and back
    expect(dialKeyTarget(11, 24, "ArrowRight")).toBe(12);
    expect(dialKeyTarget(23, 24, "ArrowRight")).toBe(0);
    expect(dialKeyTarget(0, 24, "ArrowLeft")).toBe(23);
  });

  test("Home and End go to the first and last; other keys go nowhere", () => {
    expect(dialKeyTarget(5, 12, "Home")).toBe(0);
    expect(dialKeyTarget(5, 24, "End")).toBe(23);
    expect(dialKeyTarget(5, 12, "Enter")).toBeNull();
    expect(dialKeyTarget(5, 12, "a")).toBeNull();
  });
});

test.describe("A time typed", () => {
  test("is one or two digits, Latin or another numbering system's, as the date input reads them", () => {
    expect(readTypedNumber("7")).toBe(7);
    expect(readTypedNumber("07")).toBe(7);
    expect(readTypedNumber("23")).toBe(23);
    // Arabic-Indic, Devanagari and full-width, as a phone's keyboard may type them
    expect(readTypedNumber("٠٧")).toBe(7);
    expect(readTypedNumber("२३")).toBe(23);
    expect(readTypedNumber("１２")).toBe(12);
    // Anything else isn't a number typed
    for (const text of ["", " ", "123", "7a", "-1", "1.5", "7 "])
      expect(readTypedNumber(text), text).toBeNull();
  });

  test("its digits, in Latin, or null if anything else is typed, even a digit it can't read", () => {
    expect(typedDigits("07")).toBe("07");
    expect(typedDigits("٠٧")).toBe("07");
    expect(typedDigits("")).toBe("");
    // A direction mark a page may copy in with digits is dropped
    expect(typedDigits("\u200f٧")).toBe("7");
    expect(typedDigits("7a")).toBeNull();
    // N'Ko's 7, a decimal digit of no numbering system `Intl` formats
    expect(typedDigits("߇")).toBeNull();
  });

  test("an hour on a 12-hour clock is 1 to 12, in the period chosen", () => {
    expect(typedHour(7, false, false)).toBe(7);
    expect(typedHour(7, false, true)).toBe(19);
    expect(typedHour(12, false, false)).toBe(0);
    expect(typedHour(12, false, true)).toBe(12);
    // As Compose's message says, though Compose itself takes 0
    expect(typedHour(0, false, false)).toBeNull();
    expect(typedHour(13, false, false)).toBeNull();
  });

  test("an hour on a 24-hour clock is 0 to 23", () => {
    expect(typedHour(0, true, false)).toBe(0);
    expect(typedHour(23, true, false)).toBe(23);
    expect(typedHour(24, true, false)).toBeNull();
  });

  test("a minute is 0 to 59", () => {
    expect(typedMinute(0)).toBe(0);
    expect(typedMinute(59)).toBe(59);
    expect(typedMinute(60)).toBeNull();
  });
});
