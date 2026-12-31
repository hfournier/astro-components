import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import {
  box,
  closeAndReopen,
  css,
  elevation,
  expectFocusRing,
  expectSelectionHighlight,
  expectUnselectableText,
  radii,
  resolvedColor,
  settled,
} from "./support/helpers";

// Each case on /tests/time-picker is a Section with data-testid="time-picker-<caseId>"
// holding a button that opens one TimePicker: default (no time, the page's clock and layout,
// so 12-hour in English and horizontal in a wide landscape window), vertical (12-hour, 19:30),
// vertical-24 (24-hour, 19:30), horizontal (12-hour, 09:05), horizontal-24 (24-hour, 09:05),
// named (12-hour, 06:45, named by aria-label), locale (French, 14:20, so 24-hour) and rtl
// (Hebrew, right to left, 12-hour, 19:30); then, opening in the input, input (12-hour, 19:30),
// input-24 (24-hour, 19:30, its layout horizontal, which the input doesn't take), input-locale
// (Egyptian Arabic, 12-hour, 08:05) and input-rtl (Hebrew, right to left, 12-hour, 19:30).
type CaseId =
  | "default"
  | "vertical"
  | "vertical-24"
  | "horizontal"
  | "horizontal-24"
  | "named"
  | "locale"
  | "rtl"
  | "input"
  | "input-24"
  | "input-locale"
  | "input-rtl";

const section = (page: Page, caseId: CaseId) =>
  page.getByTestId(`time-picker-${caseId}`);
const opener = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("[command=show-modal]");
const dialog = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("dialog");
const panel = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).locator("> *");
const part = (page: Page, caseId: CaseId, name: string) =>
  dialog(page, caseId).locator(`[data-ac-time-picker-part="${name}"]`);
const number = (page: Page, caseId: CaseId, value: number) =>
  part(page, caseId, "numbers").locator(
    `[data-ac-time-picker-number="${value}"]`
  );
const period = (page: Page, caseId: CaseId, value: "am" | "pm") =>
  part(page, caseId, "period").locator(`input[value=${value}]`);
const returnValue = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).evaluate((el) => (el as HTMLDialogElement).returnValue);
const isOpen = (target: Locator) =>
  target.evaluate((el) => (el as HTMLDialogElement).open);
// What the fields show, hour and minute
const shown = async (page: Page, caseId: CaseId) =>
  `${await part(page, caseId, "hour-value").textContent()}:${await part(page, caseId, "minute-value").textContent()}`;

// Opened from the keyboard, as WebKit doesn't focus a button that's clicked, so focus would have
// nowhere to return to
const open = async (page: Page, caseId: CaseId) => {
  await opener(page, caseId).focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page, caseId)).toBeVisible();
  await settled(page);
};

// A press on the dial at an angle, clockwise from the top, and a distance from its center
const dialPoint = async (
  page: Page,
  caseId: CaseId,
  degrees: number,
  reach: number
) => {
  const dial = await box(part(page, caseId, "dial"));
  const radians = (degrees * Math.PI) / 180;
  return {
    x: dial.x + dial.width / 2 + reach * Math.sin(radians),
    y: dial.y + dial.height / 2 - reach * Math.cos(radians),
  };
};

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/time-picker");
});

test.describe("TimePicker: opening and closing", () => {
  test("opens as a modal dialog named Select Time, the hour field focused and chosen", async ({
    page,
  }) => {
    await open(page, "vertical");
    await expect(dialog(page, "vertical")).toHaveAccessibleName("Select Time");
    expect(
      await dialog(page, "vertical").evaluate((el) => el.matches(":modal"))
    ).toBe(true);
    await expect(part(page, "vertical", "hour")).toBeFocused();
    await expect(part(page, "vertical", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(part(page, "vertical", "hour")).toHaveAccessibleName(
      "Hour 07"
    );
    await expect(part(page, "vertical", "minute")).toHaveAccessibleName(
      "Minute 30"
    );
    expect(await shown(page, "vertical")).toBe("07:30");
    await expect(period(page, "vertical", "pm")).toBeChecked();
  });

  test("an aria-label names it instead", async ({ page }) => {
    await open(page, "named");
    await expect(dialog(page, "named")).toHaveAccessibleName("Set alarm time");
  });

  test("without a value, it opens on midnight, 12 AM", async ({ page }) => {
    await open(page, "default");
    expect(await shown(page, "default")).toBe("12:00");
    await expect(period(page, "default", "am")).toBeChecked();
  });

  test("picking the hour then the minutes on the dial; OK closes with the time and returns focus", async ({
    page,
  }) => {
    await open(page, "vertical");
    await number(page, "vertical", 3).click();
    expect(await shown(page, "vertical")).toBe("03:30");
    // As M3's Guidelines say, the minutes show once the hour is picked
    await expect(part(page, "vertical", "minute")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(part(page, "vertical", "dial")).toHaveAccessibleName(
      "Select minutes"
    );
    await number(page, "vertical", 45).click();
    expect(await shown(page, "vertical")).toBe("03:45");
    await part(page, "vertical", "confirm").click();
    expect(await isOpen(dialog(page, "vertical"))).toBe(false);
    // In the afternoon, as the period was PM
    expect(await returnValue(page, "vertical")).toBe("15:45");
    await expect(opener(page, "vertical")).toBeFocused();

    // It opens again on the time confirmed, on the hours
    await open(page, "vertical");
    expect(await shown(page, "vertical")).toBe("03:45");
    await expect(part(page, "vertical", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test("Cancel closes with no returnValue and puts the last time confirmed back", async ({
    page,
  }) => {
    await open(page, "vertical");
    await number(page, "vertical", 9).click();
    await part(page, "vertical", "cancel").click();
    expect(await isOpen(dialog(page, "vertical"))).toBe(false);
    expect(await returnValue(page, "vertical")).toBe("");
    await expect(opener(page, "vertical")).toBeFocused();
    await open(page, "vertical");
    expect(await shown(page, "vertical")).toBe("07:30");
  });

  test("Escape cancels too, even after an earlier confirm", async ({
    page,
  }) => {
    await open(page, "vertical");
    await part(page, "vertical", "confirm").click();
    expect(await returnValue(page, "vertical")).toBe("19:30");
    await open(page, "vertical");
    await number(page, "vertical", 4).click();
    await page.keyboard.press("Escape");
    expect(await isOpen(dialog(page, "vertical"))).toBe(false);
    expect(await returnValue(page, "vertical")).toBe("");
    await open(page, "vertical");
    expect(await shown(page, "vertical")).toBe("07:30");
  });

  test("closed and opened again straight away, it opens on the last time confirmed, the hour focused", async ({
    page,
  }) => {
    await open(page, "vertical");
    await number(page, "vertical", 9).click();
    await closeAndReopen(part(page, "vertical", "cancel"));
    expect(await shown(page, "vertical")).toBe("07:30");
    await expect(part(page, "vertical", "hour")).toBeFocused();

    await number(page, "vertical", 4).click();
    await closeAndReopen(part(page, "vertical", "confirm"));
    expect(await shown(page, "vertical")).toBe("04:30");
    await expect(part(page, "vertical", "hour")).toBeFocused();
  });

  test("closing leaves the time shown as it fades out, and it opens again on the last one confirmed", async ({
    page,
  }) => {
    await open(page, "vertical");
    await number(page, "vertical", 9).click();
    await part(page, "vertical", "cancel").click();
    // Nothing snaps back while the dialog fades
    expect(await shown(page, "vertical")).toBe("09:30");
    await expect(dialog(page, "vertical")).toBeHidden();
    await open(page, "vertical");
    expect(await shown(page, "vertical")).toBe("07:30");
    await expect(part(page, "vertical", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test("a press held as it closes picks nothing", async ({ page }) => {
    await open(page, "vertical");
    const at = await dialPoint(page, "vertical", 90, 100);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(dialog(page, "vertical")).toBeHidden();
    await open(page, "vertical");
    expect(await shown(page, "vertical")).toBe("07:30");
    await page.waitForTimeout(300);
    await expect(part(page, "vertical", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test("closed in the moment before the minutes show, it opens again on the hours", async ({
    page,
  }) => {
    await open(page, "vertical");
    const at = await dialPoint(page, "vertical", 90, 100);
    await page.mouse.click(at.x, at.y);
    await page.keyboard.press("Escape");
    await expect(dialog(page, "vertical")).toBeHidden();
    await open(page, "vertical");
    await page.waitForTimeout(300);
    await expect(part(page, "vertical", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });
});

test.describe("TimePicker: the dial by pointer", () => {
  test("a cancelled press puts back the time from before it", async ({
    page,
  }) => {
    await open(page, "vertical");
    await part(page, "vertical", "minute").click();
    const from = await dialPoint(page, "vertical", 180, 100);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const to = await dialPoint(page, "vertical", 240, 100);
    await page.mouse.move(to.x, to.y, { steps: 4 });
    expect(await shown(page, "vertical")).toBe("07:40");
    await part(page, "vertical", "dial").dispatchEvent("pointercancel", {
      isPrimary: true,
      pointerId: 1,
    });
    await page.mouse.up();
    expect(await shown(page, "vertical")).toBe("07:30");
  });

  test("a tap anywhere on an inner number's target picks it", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    // 82px out: past Compose's 74px limit, but on 15's 48px target, 69px out
    const at = await dialPoint(page, "vertical-24", 90, 82);
    expect(
      await page.evaluate(
        ({ x, y }) =>
          document
            .elementFromPoint(x, y)
            ?.closest("[data-ac-time-picker-number]")
            ?.getAttribute("data-ac-time-picker-number"),
        at
      )
    ).toBe("15");
    await page.mouse.click(at.x, at.y);
    expect(await shown(page, "vertical-24")).toBe("15:30");
  });

  test("a tap between numbers picks the nearest; for minutes, the nearest five", async ({
    page,
  }) => {
    await open(page, "vertical");
    // 100° is nearest 3 o'clock
    const hour = await dialPoint(page, "vertical", 100, 100);
    await page.mouse.click(hour.x, hour.y);
    expect(await shown(page, "vertical")).toBe("03:30");
    await expect(part(page, "vertical", "dial")).toHaveAccessibleName(
      "Select minutes"
    );
    // 138° is minute 23, which a tap rounds to 25
    const minute = await dialPoint(page, "vertical", 138, 100);
    await page.mouse.click(minute.x, minute.y);
    expect(await shown(page, "vertical")).toBe("03:25");
  });

  test("a drag picks every minute, the selector following it", async ({
    page,
  }) => {
    await open(page, "vertical");
    await part(page, "vertical", "minute").click();
    const from = await dialPoint(page, "vertical", 90, 100);
    const to = await dialPoint(page, "vertical", 138, 100);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, {
      steps: 4,
    });
    await page.mouse.move(to.x, to.y, { steps: 4 });
    // While it's dragged, the selector points at the press, unsnapped
    expect(
      await part(page, "vertical", "dial").evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--ac-time-picker-turn")
      )
    ).toMatch(/^-?\d+(\.\d+)?deg$/);
    const turned = parseFloat(
      await part(page, "vertical", "dial").evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--ac-time-picker-turn")
      )
    );
    expect(Math.round((((turned % 360) + 360) % 360) * 10) / 10).toBeCloseTo(
      138,
      0
    );
    await page.mouse.up();
    expect(await shown(page, "vertical")).toBe("07:23");
    // No number is picked between the fives
    await expect(
      part(page, "vertical", "numbers").locator("[aria-pressed=true]")
    ).toHaveCount(0);
  });

  test("a press on the dial keeps focus where it is", async ({ page }) => {
    await open(page, "vertical");
    await number(page, "vertical", 10).click();
    await expect(part(page, "vertical", "hour")).toBeFocused();
  });

  test("the fields choose what the dial shows", async ({ page }) => {
    await open(page, "vertical");
    await part(page, "vertical", "minute").click();
    await expect(number(page, "vertical", 55)).toBeVisible();
    await expect(number(page, "vertical", 30)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await part(page, "vertical", "hour").click();
    await expect(number(page, "vertical", 12)).toBeVisible();
    await expect(number(page, "vertical", 7)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test("the period selector moves the time into the morning or the afternoon", async ({
    page,
  }) => {
    await open(page, "vertical");
    await part(page, "vertical", "period")
      .locator("[data-ac-button-group-connected-part=option]")
      .first()
      .click();
    await expect(period(page, "vertical", "am")).toBeChecked();
    expect(await shown(page, "vertical")).toBe("07:30");
    await part(page, "vertical", "confirm").click();
    expect(await returnValue(page, "vertical")).toBe("07:30");
  });
});

test.describe("TimePicker: overflow", () => {
  // Hours round the dial, and on a 24-hour one between its rings, where the selector's reach
  // overshoots on the spring
  const cases: { name: CaseId; hours: number[] }[] = [
    { name: "vertical", hours: [7, 1, 2, 3, 4, 5] },
    { name: "horizontal", hours: [7, 1, 2, 3, 4, 5] },
    { name: "vertical-24", hours: [13, 1, 14, 2, 22, 10] },
    { name: "horizontal-24", hours: [13, 1, 14, 2, 22, 10] },
  ];
  for (const { name, hours } of cases) {
    test(`${name}: whatever the selector's turn, nothing overflows the dialog, so it never scrolls or moves`, async ({
      page,
    }) => {
      // The most the dialog overflows, on every frame of the turn that follows a pick
      const overflowDuring = () =>
        dialog(page, name).evaluate(
          (el) =>
            new Promise<number>((resolve) => {
              let most = 0;
              const start = performance.now();
              const sample = () => {
                most = Math.max(
                  most,
                  el.scrollWidth - el.clientWidth,
                  el.scrollHeight - el.clientHeight
                );
                if (performance.now() - start < 600)
                  requestAnimationFrame(sample);
                else resolve(most);
              };
              sample();
            })
        );
      await open(page, name);
      for (const hour of hours) {
        await part(page, name, "hour").click();
        await number(page, name, hour).click();
        expect(await overflowDuring(), `at ${hour}`).toBe(0);
      }
      // and in the middle of a drag, between numbers
      const at = await dialPoint(page, name, 50, 100);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      const to = await dialPoint(page, name, 70, 100);
      await page.mouse.move(to.x, to.y, { steps: 4 });
      expect(await overflowDuring()).toBe(0);
      await page.mouse.up();
    });
  }
});

test.describe("TimePicker: 24 hours", () => {
  test("has no period selector, 0 to 11 on the outer ring and 12 to 23 on the inner", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    await expect(part(page, "vertical-24", "period")).toBeHidden();
    expect(await shown(page, "vertical-24")).toBe("19:30");
    await expect(number(page, "vertical-24", 19)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    const center = await box(part(page, "vertical-24", "dial"));
    const reach = async (value: number) => {
      const target = await box(number(page, "vertical-24", value));
      return Math.round(
        Math.hypot(
          target.x + 24 - (center.x + 128),
          target.y + 24 - (center.y + 128)
        )
      );
    };
    expect(await reach(0)).toBe(101);
    expect(await reach(12)).toBe(69);
    await expect(number(page, "vertical-24", 0)).toHaveText("00");
    await expect(number(page, "vertical-24", 23)).toHaveAccessibleName(
      "Hour 23"
    );
  });

  test("a tap inside the inner ring picks 12 to 23, outside it 0 to 11", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    const inner = await dialPoint(page, "vertical-24", 90, 60);
    await page.mouse.click(inner.x, inner.y);
    expect(await shown(page, "vertical-24")).toBe("15:30");
    await part(page, "vertical-24", "hour").click();
    const outer = await dialPoint(page, "vertical-24", 90, 100);
    await page.mouse.click(outer.x, outer.y);
    expect(await shown(page, "vertical-24")).toBe("03:30");
    await part(page, "vertical-24", "confirm").click();
    expect(await returnValue(page, "vertical-24")).toBe("03:30");
  });

  test("the selector reaches the inner ring for 12 to 23", async ({ page }) => {
    await open(page, "vertical-24");
    const reach = () =>
      part(page, "vertical-24", "dial").evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--ac-time-picker-reach")
      );
    expect(await reach()).toBe("69px");
    await number(page, "vertical-24", 4).click();
    await part(page, "vertical-24", "hour").click();
    await settled(page);
    expect(await reach()).toBe("101px");
  });
});

test.describe("TimePicker: keyboard", () => {
  test("Tab moves from the hour to the minute, the period, the mode toggle, Cancel and OK; the dial isn't a tab stop until a field's activated, as Compose's", async ({
    page,
  }) => {
    await open(page, "vertical");
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "minute")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(period(page, "vertical", "pm")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "to-input")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "cancel")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "confirm")).toBeFocused();
  });

  test("Enter on a field moves on to its number on the dial; the arrows go round it, Enter picks, and an hour moves on to the minutes, as a tap does", async ({
    page,
  }) => {
    await open(page, "vertical");
    await page.keyboard.press("Enter");
    await expect(number(page, "vertical", 7)).toBeFocused();
    await expect(number(page, "vertical", 7)).toHaveAccessibleName(
      "Hour 7 of 12"
    );
    await page.keyboard.press("ArrowRight");
    await expect(number(page, "vertical", 8)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(number(page, "vertical", 9)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(number(page, "vertical", 6)).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await shown(page, "vertical")).toBe("06:30");
    // After a moment on the hour picked, the minutes show, focus on the minute picked
    await expect(part(page, "vertical", "dial")).toHaveAccessibleName(
      "Select minutes"
    );
    await expect(part(page, "vertical", "minute")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(number(page, "vertical", 30)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    expect(await shown(page, "vertical")).toBe("06:35");
    // A minute picked stays on the minutes
    await expect(number(page, "vertical", 35)).toBeFocused();
    await expect(part(page, "vertical", "dial")).toHaveAccessibleName(
      "Select minutes"
    );
  });

  test("on the dial, Tab goes on as Compose's: from the hours to the minute field, from the minutes to the period, and Shift+Tab back to the field shown", async ({
    page,
  }) => {
    await open(page, "vertical");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "minute")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(number(page, "vertical", 7)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(part(page, "vertical", "hour")).toBeFocused();
    // An hour then a minute picked, Tab goes on to the period, then the buttons, the dial out
    // of the way
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(number(page, "vertical", 30)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(period(page, "vertical", "pm")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "to-input")).toBeFocused();
    expect(await shown(page, "vertical")).toBe("08:35");
    // Shift+Tab from the minutes goes back to the minute field
    await part(page, "vertical", "minute").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Shift+Tab");
    await expect(part(page, "vertical", "minute")).toBeFocused();
  });

  test("on a 24-hour dial, with no period, Tab from the minutes goes on to the buttons", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    await part(page, "vertical-24", "minute").focus();
    await page.keyboard.press("Enter");
    await expect(number(page, "vertical-24", 30)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical-24", "to-input")).toBeFocused();
  });

  test("round the ends: 11 goes on to 12, and Home and End to the first and last", async ({
    page,
  }) => {
    await open(page, "vertical");
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await expect(number(page, "vertical", 11)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(number(page, "vertical", 12)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Home");
    await expect(number(page, "vertical", 12)).toBeFocused();
  });

  test("Space on the minute field moves to the minutes; a minute picked, Space confirms it", async ({
    page,
  }) => {
    await open(page, "vertical");
    await part(page, "vertical", "minute").focus();
    await page.keyboard.press("Space");
    await expect(number(page, "vertical", 30)).toBeFocused();
    await expect(number(page, "vertical", 30)).toHaveAccessibleName(
      "Minute 30 of 60"
    );
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    expect(await shown(page, "vertical")).toBe("07:35");
  });

  test("the arrow keys move the period, as a radio group's", async ({
    page,
  }) => {
    await open(page, "vertical");
    await period(page, "vertical", "pm").focus();
    await page.keyboard.press("ArrowUp");
    await expect(period(page, "vertical", "am")).toBeChecked();
    expect(await shown(page, "vertical")).toBe("07:30");
    await expect(part(page, "vertical", "period")).toHaveAccessibleName(
      "Select AM or PM"
    );
  });

  test("a 24-hour dial's arrows go on from 11 to the inner ring's 12", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    await page.keyboard.press("Enter");
    await expect(number(page, "vertical-24", 19)).toBeFocused();
    await number(page, "vertical-24", 11).focus();
    await page.keyboard.press("ArrowRight");
    await expect(number(page, "vertical-24", 12)).toBeFocused();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowRight");
    await expect(number(page, "vertical-24", 0)).toBeFocused();
  });

  test("the fields and the dial's numbers show the focus ring", async ({
    page,
  }) => {
    await open(page, "vertical");
    await expectFocusRing(part(page, "vertical", "hour"));
    await page.keyboard.press("Enter");
    const focused = number(page, "vertical", 7);
    const ring = await resolvedColor(
      page,
      "var(--theme-color-focus-ring-on-bg)"
    );
    const lowest = await resolvedColor(
      page,
      "var(--theme-color-surface-container-lowest)"
    );
    await expect
      .poll(() => css(focused, "box-shadow"))
      .toContain(`${lowest} 0px 0px 0px 2px, ${ring} 0px 0px 0px 5px`);
  });
});

test.describe("TimePicker: Specs", () => {
  // The fields are buttons and the separator is drawn, as Compose's, so neither is text to select;
  // nor are the period selector's and the buttons' labels
  test("its fields' numbers, the separator, AM and PM, and Cancel and OK can't be selected as text", async ({
    page,
  }) => {
    await open(page, "vertical");
    await expectUnselectableText(
      page,
      ["hour", "separator", "minute"].map((name) =>
        part(page, "vertical", name)
      )
    );
    await expectUnselectableText(page, [
      period(page, "vertical", "am").locator(".."),
      period(page, "vertical", "pm").locator(".."),
    ]);
    const buttons = dialog(page, "vertical").getByRole("button");
    await expectUnselectableText(
      page,
      [
        buttons.getByText("Cancel", { exact: true }),
        buttons.getByText("OK", { exact: true }),
      ],
      { doubleClick: false }
    );
  });

  test("its container: 28px corners, surface container at elevation 3, in light and dark", async ({
    page,
  }) => {
    await open(page, "vertical");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const container = panel(page, "vertical");
      expect(await radii(container)).toEqual(Array(4).fill("28px"));
      expect(await css(container, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container)")
      );
      expect(await css(container, "box-shadow")).toContain(
        await elevation(page, 3)
      );
      const lowest = await resolvedColor(
        page,
        "var(--theme-color-surface-container-lowest)"
      );
      const primary = await resolvedColor(page, "var(--theme-color-primary)");
      // The fields in surface container lowest; the one chosen outlined in primary, its number
      // in primary, the other's in on-surface
      const hour = part(page, "vertical", "hour");
      const minute = part(page, "vertical", "minute");
      expect(await css(hour, "background-color")).toBe(lowest);
      expect(await css(minute, "background-color")).toBe(lowest);
      expect(await css(hour, "color")).toBe(primary);
      expect(await css(hour, "border-top-color")).toBe(primary);
      expect(await css(hour, "border-top-width")).toBe("2px");
      const onSurface = await resolvedColor(
        page,
        "var(--theme-color-on-surface)"
      );
      expect(await css(minute, "color")).toBe(onSurface);
      expect(await css(part(page, "vertical", "separator"), "color")).toBe(
        onSurface
      );
      // The dial in surface container lowest, its numbers in on-surface, the selector in
      // primary, the number under it in on-primary
      expect(
        await css(part(page, "vertical", "dial"), "background-color")
      ).toBe(lowest);
      expect(await css(number(page, "vertical", 3), "color")).toBe(onSurface);
      for (const name of ["track", "center", "handle-circle"])
        expect(
          await css(part(page, "vertical", name), "background-color"),
          name
        ).toBe(primary);
      expect(await css(part(page, "vertical", "handle-numbers"), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-primary)")
      );
      // The period selector: unselected, on-surface-variant on surface container lowest;
      // selected, on-primary-container on primary container
      const options = part(page, "vertical", "period").locator(
        "[data-ac-button-group-connected-part=option]"
      );
      expect(await css(options.first(), "background-color")).toBe(lowest);
      expect(await css(options.first(), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface-variant)")
      );
      expect(await css(options.last(), "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-primary-container)")
      );
      expect(await css(options.last(), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-primary-container)")
      );
    }
  });

  test("vertical: 12px padding, 100 by 120px fields 16px apart, the period selector 8px beside them, the dial 12px under", async ({
    page,
  }) => {
    await open(page, "vertical");
    const container = await box(panel(page, "vertical"));
    expect([container.width, container.height]).toEqual([304, 464]);
    const hour = await box(part(page, "vertical", "hour"));
    const minute = await box(part(page, "vertical", "minute"));
    expect([hour.width, hour.height]).toEqual([100, 120]);
    expect(hour.x - container.x).toBe(12);
    expect(hour.y - container.y).toBe(12);
    expect(minute.x - (hour.x + hour.width)).toBe(16);
    expect(await radii(part(page, "vertical", "hour"))).toEqual(
      Array(4).fill("16px")
    );
    // Two 56px round buttons, 8px apart, the selected one with 16px corners
    const options = part(page, "vertical", "period").locator(
      "[data-ac-button-group-connected-part=option]"
    );
    const am = await box(options.first());
    const pm = await box(options.last());
    expect([am.width, am.height, pm.width, pm.height]).toEqual([
      56, 56, 56, 56,
    ]);
    expect(am.x - (minute.x + minute.width)).toBe(8);
    expect(pm.y - (am.y + am.height)).toBe(8);
    await settled(page);
    expect(await radii(options.first())).toEqual(Array(4).fill("28px"));
    expect(await radii(options.last())).toEqual(Array(4).fill("16px"));
    // The 256px dial, 12px under the fields, then the buttons 12px under it
    const dial = await box(part(page, "vertical", "dial"));
    expect([dial.width, dial.height]).toEqual([256, 256]);
    expect(dial.y - (hour.y + hour.height)).toBe(12);
    const actions = await box(part(page, "vertical", "actions"));
    expect(actions.y - (dial.y + dial.height)).toBe(12);
    expect(container.y + container.height - (actions.y + actions.height)).toBe(
      12
    );
  });

  test("vertical, 24 hours: the fields are 132px wide, filling the period selector's place", async ({
    page,
  }) => {
    await open(page, "vertical-24");
    const container = await box(panel(page, "vertical-24"));
    expect(container.width).toBe(304);
    expect((await box(part(page, "vertical-24", "hour"))).width).toBe(132);
    expect((await box(part(page, "vertical-24", "minute"))).width).toBe(132);
  });

  test("horizontal: 24px padding, the dial 52px beside the fields, the period selector a 216px row 16px under them", async ({
    page,
  }) => {
    await open(page, "horizontal");
    const container = await box(panel(page, "horizontal"));
    expect([container.width, container.height]).toEqual([572, 368]);
    const hour = await box(part(page, "horizontal", "hour"));
    const dial = await box(part(page, "horizontal", "dial"));
    expect([hour.width, hour.height]).toEqual([100, 120]);
    expect(hour.x - container.x).toBe(24);
    expect(dial.y - container.y).toBe(24);
    const minute = await box(part(page, "horizontal", "minute"));
    expect(dial.x - (minute.x + minute.width)).toBe(52);
    const options = part(page, "horizontal", "period").locator(
      "[data-ac-button-group-connected-part=option]"
    );
    const am = await box(options.first());
    const pm = await box(options.last());
    expect([am.width, am.height, pm.width, pm.height]).toEqual([
      100, 40, 100, 40,
    ]);
    expect(am.y - (hour.y + hour.height)).toBe(16);
    expect(pm.x - (am.x + am.width)).toBe(16);
    await settled(page);
    expect(await radii(options.first())).toEqual(Array(4).fill("12px"));
    expect(await radii(options.last())).toEqual(Array(4).fill("20px"));
    const actions = await box(part(page, "horizontal", "actions"));
    expect(actions.y - (dial.y + dial.height)).toBe(24);
    expect(container.y + container.height - (actions.y + actions.height)).toBe(
      24
    );
  });

  test("horizontal, 24 hours: no period selector, the fields 100px wide", async ({
    page,
  }) => {
    await open(page, "horizontal-24");
    await expect(part(page, "horizontal-24", "period")).toBeHidden();
    expect((await box(part(page, "horizontal-24", "hour"))).width).toBe(100);
    expect((await box(panel(page, "horizontal-24"))).width).toBe(572);
  });

  test("the selector: a 48px handle on the number, a 2px track to an 8px center dot; numbers in 48px targets", async ({
    page,
  }) => {
    await open(page, "vertical");
    // The selector turns, so its parts are measured by their own size, and placed by the
    // centers of their boxes
    const size = (name: string) =>
      part(page, "vertical", name).evaluate((el) => [
        (el as HTMLElement).offsetWidth,
        (el as HTMLElement).offsetHeight,
      ]);
    const centerOf = async (target: Locator) => {
      const { x, y, width, height } = await box(target);
      return [Math.round(x + width / 2), Math.round(y + height / 2)];
    };
    expect(await size("handle-circle")).toEqual([48, 48]);
    expect(await size("center")).toEqual([8, 8]);
    expect(await css(part(page, "vertical", "track"), "width")).toBe("2px");
    const seven = number(page, "vertical", 7);
    expect([(await box(seven)).width, (await box(seven)).height]).toEqual([
      48, 48,
    ]);
    // The handle sits on 7, the dot on the dial's center
    expect(await centerOf(part(page, "vertical", "handle-circle"))).toEqual(
      await centerOf(seven)
    );
    expect(await centerOf(part(page, "vertical", "center"))).toEqual(
      await centerOf(part(page, "vertical", "dial"))
    );
  });

  test("types: the fields Display Large, the numbers Body Large, the period Title Medium, bold selected", async ({
    page,
  }) => {
    await open(page, "vertical");
    const hour = part(page, "vertical", "hour");
    expect(await css(hour, "font-size")).toBe("57px");
    expect(await css(hour, "line-height")).toBe("64px");
    const three = number(page, "vertical", 3);
    expect(await css(three, "font-size")).toBe("16px");
    expect(await css(three, "line-height")).toBe("24px");
    expect(await css(three, "letter-spacing")).toBe("0.5px");
    const options = part(page, "vertical", "period").locator(
      "[data-ac-button-group-connected-part=option]"
    );
    expect(await css(options.first(), "font-size")).toBe("16px");
    expect(await css(options.first(), "font-weight")).toBe("500");
    expect(await css(options.last(), "font-weight")).toBe("700");
  });

  test("auto: beside the fields in a landscape window, below them in a portrait one", async ({
    page,
  }) => {
    await open(page, "default");
    await expect(dialog(page, "default")).toHaveAttribute(
      "data-ac-time-picker-orientation",
      "horizontal"
    );
    expect((await box(panel(page, "default"))).width).toBe(572);
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(dialog(page, "default")).toHaveAttribute(
      "data-ac-time-picker-orientation",
      "vertical"
    );
    expect((await box(panel(page, "default"))).width).toBe(304);
  });
});

test.describe("TimePicker: motion", () => {
  test("the selector turns the shorter way, on fast spatial", async ({
    page,
  }) => {
    await open(page, "vertical");
    const dial = part(page, "vertical", "dial");
    expect(await css(dial, "transition-property")).toBe(
      "--ac-time-picker-turn, --ac-time-picker-reach"
    );
    expect(await css(dial, "transition-duration")).toBe("0.35s, 0.35s");
    expect(await css(dial, "transition-timing-function")).toContain(
      "cubic-bezier(0.42, 1.67, 0.21, 0.9)"
    );
    const turn = async () =>
      parseFloat(
        await part(page, "vertical", "dial").evaluate((el) =>
          (el as HTMLElement).style.getPropertyValue("--ac-time-picker-turn")
        )
      );
    // On the minutes, which a pick from the keyboard stays on: from 30 to 55, 150° forward; from
    // 55 to 5, 60° on through 0, not 300° back round
    await part(page, "vertical", "minute").focus();
    await page.keyboard.press("Enter");
    const atThirty = await turn();
    await number(page, "vertical", 55).focus();
    await page.keyboard.press("Enter");
    expect(await turn()).toBe(atThirty + 150);
    await number(page, "vertical", 5).focus();
    await page.keyboard.press("Enter");
    expect(await turn()).toBe(atThirty + 210);
  });

  test("with reduced motion, the selector doesn't turn", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "vertical");
    expect(
      await css(part(page, "vertical", "dial"), "transition-property")
    ).toBe("all");
    expect(
      await css(part(page, "vertical", "dial"), "transition-duration")
    ).toBe("0s");
  });
});

test.describe("TimePicker: locale", () => {
  test("follows its page's language: its clock, its words and its digits", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(part(page, "locale", "period")).toBeHidden();
    expect(await shown(page, "locale")).toBe("14:20");
    await expect(dialog(page, "locale")).toHaveAccessibleName(
      "Sélectionner l'heure"
    );
    await expect(part(page, "locale", "cancel")).toHaveText("Annuler");
    await expect(part(page, "locale", "hour")).toHaveAccessibleName("Heure 14");
    await expect(number(page, "locale", 14)).toHaveAccessibleName("Heure 14");
    await expect(part(page, "locale", "dial")).toHaveAccessibleName(
      "Sélectionner une heure"
    );
  });
});

test.describe("TimePicker: right to left", () => {
  test("mirrors its layout but not the clock: the hour stays left of the minutes, 3 on the right", async ({
    page,
  }) => {
    await open(page, "rtl");
    const container = await box(panel(page, "rtl"));
    const hour = await box(part(page, "rtl", "hour"));
    const minute = await box(part(page, "rtl", "minute"));
    expect(hour.x).toBeLessThan(minute.x);
    // The period selector at the fields' end, on the left
    const periodBox = await box(part(page, "rtl", "period"));
    expect(periodBox.x - container.x).toBe(12);
    const dial = await box(part(page, "rtl", "dial"));
    const three = await box(number(page, "rtl", 3));
    expect(three.x).toBeGreaterThan(dial.x + dial.width / 2);
    // The buttons at the end, on the left, OK first
    const cancel = await box(part(page, "rtl", "cancel"));
    const ok = await box(part(page, "rtl", "confirm"));
    expect(ok.x).toBeLessThan(cancel.x);
    await expect(part(page, "rtl", "cancel")).toHaveText("ביטול");
    // The arrows still go clockwise
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await expect(number(page, "rtl", 8)).toBeFocused();
  });
});

test.describe("TimePicker: input", () => {
  const input = (page: Page, caseId: CaseId, field: "hour" | "minute") =>
    part(page, caseId, `${field}-input`);
  const error = (page: Page, caseId: CaseId, field: "hour" | "minute") =>
    part(page, caseId, `${field}-error`);
  const toggle = (page: Page, caseId: CaseId) =>
    dialog(page, caseId).locator(
      '[data-ac-time-picker-part="to-input"]:visible, [data-ac-time-picker-part="to-dial"]:visible'
    );

  test("opens in the input, named Enter Time: two text fields named Hour and Minute, the hour focused, no dial", async ({
    page,
  }) => {
    await open(page, "input");
    await expect(dialog(page, "input")).toHaveAccessibleName("Enter Time");
    const hour = input(page, "input", "hour");
    await expect(hour).toBeFocused();
    await expect(hour).toHaveAccessibleName("Hour");
    await expect(input(page, "input", "minute")).toHaveAccessibleName("Minute");
    await expect(hour).toHaveValue("07");
    await expect(input(page, "input", "minute")).toHaveValue("30");
    await expect(part(page, "input", "dial")).toBeHidden();
    await expect(part(page, "input", "hour")).toBeHidden();
    await expect(toggle(page, "input")).toHaveAccessibleName(
      "Switch to clock mode"
    );
    // What's there is chosen, so typing replaces it
    await expect
      .poll(() =>
        hour.evaluate(
          (el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!
        )
      )
      .toBe(2);
  });

  test("typing picks: Enter moves from the hour to the minute, and OK closes with the time, in the period chosen", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("8");
    await page.keyboard.press("Enter");
    await expect(input(page, "input", "hour")).toHaveValue("08");
    await expect(input(page, "input", "minute")).toBeFocused();
    await page.keyboard.type("45");
    await part(page, "input", "confirm").click();
    expect(await isOpen(dialog(page, "input"))).toBe(false);
    expect(await returnValue(page, "input")).toBe("20:45");
    await expect(opener(page, "input")).toBeFocused();
  });

  test("12 is noon in the afternoon and midnight in the morning", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("12");
    await expect(part(page, "input", "confirm")).toHaveAttribute(
      "value",
      "12:30"
    );
    await part(page, "input", "period")
      .locator("[data-ac-button-group-connected-part=option]")
      .first()
      .click();
    await expect(input(page, "input", "hour")).toHaveValue("12");
    await expect(part(page, "input", "confirm")).toHaveAttribute(
      "value",
      "00:30"
    );
  });

  test("the text selected in a field is highlighted in primary at 30%, in light and dark, in error too", async ({
    page,
    browserName,
  }) => {
    await open(page, "input");
    const hour = input(page, "input", "hour");
    await expect(hour).toBeFocused();
    await expectSelectionHighlight(page, browserName, hour);
    await expectSelectionHighlight(
      page,
      browserName,
      input(page, "input", "minute")
    );
    await page.keyboard.type("13");
    await expect(hour).toHaveAttribute("aria-invalid", "true");
    await expectSelectionHighlight(page, browserName, hour);
  });

  test("an hour or minute that isn't one shows Compose's error, and OK keeps the dialog open on it", async ({
    page,
  }) => {
    await open(page, "input");
    const hour = input(page, "input", "hour");
    await page.keyboard.type("13");
    await expect(hour).toHaveAttribute("aria-invalid", "true");
    await expect(error(page, "input", "hour")).toHaveText("Hour must be 1–12");
    await expect(hour).toHaveAccessibleDescription("Hour must be 1–12");
    await expect(error(page, "input", "hour")).toHaveAttribute(
      "aria-live",
      "polite"
    );
    // Leaving it keeps what's typed and the error
    await page.keyboard.press("Tab");
    await expect(hour).toHaveValue("13");
    await part(page, "input", "confirm").click();
    expect(await isOpen(dialog(page, "input"))).toBe(true);
    await expect(hour).toBeFocused();
    // Put right, the error goes at once
    await page.keyboard.type("11");
    await expect(hour).not.toHaveAttribute("aria-invalid");
    await expect(error(page, "input", "hour")).toHaveText("");
    await input(page, "input", "minute").focus();
    await page.keyboard.type("75");
    await expect(error(page, "input", "minute")).toHaveText(
      "Minute must be 0–59"
    );
    await page.keyboard.press("Backspace");
    await part(page, "input", "confirm").click();
    expect(await returnValue(page, "input")).toBe("23:07");
  });

  test("a 0 starting an hour on a 12-hour clock isn't an error yet, but it is left alone", async ({
    page,
  }) => {
    await open(page, "input");
    const hour = input(page, "input", "hour");
    await page.keyboard.type("0");
    await expect(hour).not.toHaveAttribute("aria-invalid");
    await expect(error(page, "input", "hour")).toHaveText("");
    await page.keyboard.type("9");
    await expect(part(page, "input", "confirm")).toHaveAttribute(
      "value",
      "21:30"
    );
    await hour.fill("");
    await page.keyboard.type("0");
    await page.keyboard.press("Tab");
    await expect(hour).toHaveAttribute("aria-invalid", "true");
    await expect(error(page, "input", "hour")).toHaveText("Hour must be 1–12");
  });

  test("on a 24-hour clock, hours are 0 to 23", async ({ page }) => {
    await open(page, "input-24");
    await page.keyboard.type("24");
    await expect(error(page, "input-24", "hour")).toHaveText(
      "Hour must be 0–23"
    );
    await input(page, "input-24", "hour").fill("");
    await page.keyboard.type("0");
    await part(page, "input-24", "confirm").click();
    expect(await returnValue(page, "input-24")).toBe("00:30");
  });

  test("only digits are typed", async ({ page }) => {
    await open(page, "input");
    await page.keyboard.type("a");
    await expect(input(page, "input", "hour")).toHaveValue("07");
    await page.keyboard.type("9");
    await page.keyboard.type("-");
    await expect(input(page, "input", "hour")).toHaveValue("9");
  });

  test("a digit typed into a full field starts it afresh, wherever the caret is", async ({
    page,
  }) => {
    await open(page, "input");
    const hour = input(page, "input", "hour");
    await hour.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2));
    await page.keyboard.type("4");
    await expect(hour).toHaveValue("4");
    await expect(part(page, "input", "confirm")).toHaveAttribute(
      "value",
      "16:30"
    );
  });

  test("the language's own digits are shown and read, and Latin ones too", async ({
    page,
  }) => {
    await open(page, "input-locale");
    await expect(input(page, "input-locale", "hour")).toHaveValue("٠٨");
    await page.keyboard.type("٩");
    await page.keyboard.press("Enter");
    await expect(input(page, "input-locale", "hour")).toHaveValue("٠٩");
    await page.keyboard.type("10");
    await part(page, "input-locale", "confirm").click();
    expect(await returnValue(page, "input-locale")).toBe("09:10");
  });

  test("a field emptied one digit at a time and left takes back the time it had, not the digit on the way", async ({
    page,
  }) => {
    await open(page, "input");
    const minute = input(page, "input", "minute");
    await minute.focus();
    await minute.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2));
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Tab");
    await expect(minute).toHaveValue("30");
    await expect(part(page, "input", "confirm")).toHaveAttribute(
      "value",
      "19:30"
    );
  });

  test("Enter that ends a composition, as a Japanese keyboard's, doesn't move on", async ({
    page,
  }) => {
    await open(page, "input");
    await input(page, "input", "hour").evaluate((el) =>
      el.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          isComposing: true,
          bubbles: true,
          cancelable: true,
        })
      )
    );
    await expect(input(page, "input", "hour")).toBeFocused();
  });

  test("a field emptied and left is written back with the time it had", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.press("Backspace");
    await expect(input(page, "input", "hour")).toHaveValue("");
    await expect(error(page, "input", "hour")).toHaveText("");
    await page.keyboard.press("Tab");
    await expect(input(page, "input", "hour")).toHaveValue("07");
  });

  test("switching to the dial keeps the time typed, on the hours, and back to the input keeps the one picked", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("9");
    await toggle(page, "input").click();
    await expect(part(page, "input", "dial")).toBeVisible();
    await expect(input(page, "input", "hour")).toBeHidden();
    await expect(dialog(page, "input")).toHaveAccessibleName("Select Time");
    await expect(part(page, "input", "hour")).toBeFocused();
    await expect(part(page, "input", "hour")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(await shown(page, "input")).toBe("09:30");
    await expect(period(page, "input", "pm")).toBeChecked();
    await number(page, "input", 4).click();
    await expect(part(page, "input", "hour-value")).toHaveText("04");
    await toggle(page, "input").click();
    await expect(input(page, "input", "hour")).toBeFocused();
    await expect(input(page, "input", "hour")).toHaveValue("04");
  });

  test("an hour typed that isn't one is dropped on switching, with its error", async ({
    page,
  }) => {
    await open(page, "input");
    // The 1 is picked as it's typed, as Compose's, but 13 isn't an hour: the field goes back to
    // the time it had as it took focus
    await page.keyboard.type("13");
    await toggle(page, "input").click();
    expect(await shown(page, "input")).toBe("07:30");
    await toggle(page, "input").click();
    await expect(input(page, "input", "hour")).toHaveValue("07");
    await expect(input(page, "input", "hour")).not.toHaveAttribute(
      "aria-invalid"
    );
    await expect(error(page, "input", "hour")).toHaveText("");
  });

  test("cancelling puts back the mode it opens in, and the time confirmed", async ({
    page,
  }) => {
    await open(page, "vertical");
    await toggle(page, "vertical").click();
    await page.keyboard.type("4");
    await page.keyboard.press("Escape");
    await expect(dialog(page, "vertical")).toBeHidden();
    await open(page, "vertical");
    await expect(part(page, "vertical", "dial")).toBeVisible();
    await expect(part(page, "vertical", "hour")).toBeFocused();
    expect(await shown(page, "vertical")).toBe("07:30");
  });

  test("closing with Escape leaves an emptied field empty as it fades out", async ({
    page,
  }) => {
    const hour = part(page, "input", "hour-input");
    await open(page, "input");
    await page.keyboard.press("Backspace");
    await expect(hour).toHaveValue("");
    await page.keyboard.press("Escape");
    await expect(dialog(page, "input")).toBeHidden();
    await expect(hour).toHaveValue("");
    await open(page, "input");
    await expect(hour).toHaveValue("07");
  });

  test("closing with Escape on a 0 starting an hour shows no error as it fades out", async ({
    page,
  }) => {
    const hour = part(page, "input", "hour-input");
    await open(page, "input");
    await page.keyboard.type("0");
    await page.keyboard.press("Escape");
    await expect(dialog(page, "input")).toBeHidden();
    await expect(hour).toHaveValue("0");
    await expect(hour).not.toHaveAttribute("aria-invalid");
    await expect(error(page, "input", "hour")).toHaveText("");
  });

  test("Tab goes from the hour to the minute, the period, the toggle, Cancel and OK", async ({
    page,
  }) => {
    await open(page, "input");
    const order = [
      input(page, "input", "minute"),
      period(page, "input", "pm"),
      toggle(page, "input"),
      part(page, "input", "cancel"),
      part(page, "input", "confirm"),
    ];
    for (const target of order) {
      await page.keyboard.press("Tab");
      await expect(target).toBeFocused();
    }
  });

  test("Specs: the dial's fields and period selector without the dial, 304 by 196px, or 240px wide on a 24-hour clock", async ({
    page,
  }) => {
    await open(page, "input");
    const container = await box(panel(page, "input"));
    expect([container.width, container.height]).toEqual([304, 196]);
    const hour = await box(input(page, "input", "hour"));
    const minute = await box(input(page, "input", "minute"));
    expect([hour.width, hour.height]).toEqual([100, 120]);
    expect(hour.x - container.x).toBe(12);
    expect(hour.y - container.y).toBe(12);
    expect(minute.x - (hour.x + hour.width)).toBe(16);
    expect(await radii(input(page, "input", "hour"))).toEqual(
      Array(4).fill("16px")
    );
    const options = part(page, "input", "period").locator(
      "[data-ac-button-group-connected-part=option]"
    );
    const am = await box(options.first());
    expect(am.x - (minute.x + minute.width)).toBe(8);
    expect(am.y).toBe(hour.y);
    // The toggle starts the buttons' row, 12px under the fields
    const actions = await box(part(page, "input", "actions"));
    expect(actions.y - (hour.y + hour.height)).toBe(12);
    const toggleBox = await box(toggle(page, "input"));
    expect(toggleBox.x - container.x).toBeLessThan(
      (await box(part(page, "input", "cancel"))).x - container.x
    );
    expect(toggleBox.x - container.x).toBe(12);
    await page.keyboard.press("Escape");
    // 24 hours: the fields stay 100px wide, as Compose's input's, and its horizontal layout is
    // the dial's only
    await open(page, "input-24");
    const container24 = await box(panel(page, "input-24"));
    expect([container24.width, container24.height]).toEqual([240, 196]);
    expect((await box(input(page, "input-24", "hour"))).width).toBe(100);
    await expect(part(page, "input-24", "period")).toBeHidden();
  });

  test("Specs: colors in light and dark, focused, not, and with an error; Display Large, the error Body Small", async ({
    page,
  }) => {
    await open(page, "input");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await input(page, "input", "minute").fill("30");
      await input(page, "input", "hour").focus();
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      const hour = input(page, "input", "hour");
      const minute = input(page, "input", "minute");
      // Focused: a 2px primary outline, the number and caret primary
      expect(await css(hour, "background-color")).toBe(
        await color("surface-container-lowest")
      );
      expect(await css(hour, "border-top-color")).toBe(await color("primary"));
      expect(await css(hour, "border-top-width")).toBe("2px");
      expect(await css(hour, "color")).toBe(await color("primary"));
      expect(await css(hour, "caret-color")).toBe(await color("primary"));
      // Not focused: no outline, the number on-surface
      expect(await css(minute, "border-top-color")).toBe("rgba(0, 0, 0, 0)");
      expect(await css(minute, "color")).toBe(await color("on-surface"));
      expect(await css(minute, "background-color")).toBe(
        await color("surface-container-lowest")
      );
      // Display Large's size; Firefox keeps a text input's line height at least "normal", and
      // the 120px field centers its number either way
      expect(await css(minute, "font-size")).toBe("57px");
      expect(await css(toggle(page, "input"), "color")).toBe(
        await color("on-surface-variant")
      );
      // With an error: its outline, number and container error's, its message Body Small in
      // error
      await minute.fill("75");
      await settled(page);
      expect(await css(minute, "border-top-color")).toBe(await color("error"));
      expect(await css(minute, "background-color")).toBe(
        await color("error-container")
      );
      expect(await css(minute, "color")).toBe(await color("error"));
      const message = error(page, "input", "minute");
      expect(await css(message, "color")).toBe(await color("error"));
      expect(await css(message, "font-size")).toBe("12px");
      expect(await css(message, "line-height")).toBe("16px");
    }
  });

  test("switching slides the new content in and moves the dialog's size, on fast spatial and fast effects", async ({
    page,
  }) => {
    await open(page, "vertical");
    // Each animation as it starts, as the fade on fast effects can end before it's read
    await page.evaluate(() => {
      const started: string[] = [];
      (window as unknown as { started: string[] }).started = started;
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        const first =
          (Array.isArray(keyframes) ? keyframes[0] : keyframes) ?? {};
        started.push(
          Object.keys(first)
            .filter((key) => !["offset", "easing", "composite"].includes(key))
            .sort()
            .join(",")
        );
        return animate.call(this, keyframes, options);
      };
    });
    await toggle(page, "vertical").click();
    const timings = await page.evaluate(
      () => (window as unknown as { started: string[] }).started
    );
    expect(timings).toEqual(
      expect.arrayContaining(["height,width", "opacity", "translate"])
    );
  });

  test("with reduced motion, switching doesn't animate", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "vertical");
    await toggle(page, "vertical").click();
    expect(
      await dialog(page, "vertical").evaluate(
        (el) => el.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
  });

  test("right to left, the period selector and the toggle mirror, but the hour stays left of the minute", async ({
    page,
  }) => {
    await open(page, "input-rtl");
    const hour = await box(input(page, "input-rtl", "hour"));
    const minute = await box(input(page, "input-rtl", "minute"));
    expect(hour.x).toBeLessThan(minute.x);
    const am = await box(
      part(page, "input-rtl", "period")
        .locator("[data-ac-button-group-connected-part=option]")
        .first()
    );
    expect(am.x).toBeLessThan(hour.x);
    const toggleBox = await box(toggle(page, "input-rtl"));
    const cancel = await box(part(page, "input-rtl", "cancel"));
    expect(toggleBox.x).toBeGreaterThan(cancel.x);
    await expect(toggle(page, "input-rtl")).toHaveAccessibleName(
      "לעבור למצב שעון"
    );
  });
});
