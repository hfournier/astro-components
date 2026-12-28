import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import {
  box,
  css,
  elevation,
  expectFocusRing,
  radii,
  resolvedColor,
  settled,
} from "./support/helpers";

// Each case on /tests/time-picker-dial is a Section with data-testid="time-picker-dial-<caseId>"
// holding a button that opens one TimePickerDial: default (no time, the page's clock and layout,
// so 12-hour in English and horizontal in a wide landscape window), vertical (12-hour, 19:30),
// vertical-24 (24-hour, 19:30), horizontal (12-hour, 09:05), horizontal-24 (24-hour, 09:05),
// named (12-hour, 06:45, named by aria-label), locale (French, 14:20, so 24-hour) and rtl
// (Hebrew, right to left, 12-hour, 19:30).
type CaseId =
  | "default"
  | "vertical"
  | "vertical-24"
  | "horizontal"
  | "horizontal-24"
  | "named"
  | "locale"
  | "rtl";

const section = (page: Page, caseId: CaseId) =>
  page.getByTestId(`time-picker-dial-${caseId}`);
const opener = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("[command=show-modal]");
const dialog = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("dialog");
const panel = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).locator("> *");
const part = (page: Page, caseId: CaseId, name: string) =>
  dialog(page, caseId).locator(`[data-ac-time-picker-dial-part="${name}"]`);
const number = (page: Page, caseId: CaseId, value: number) =>
  part(page, caseId, "numbers").locator(
    `[data-ac-time-picker-dial-number="${value}"]`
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
  await page.goto("/tests/time-picker-dial");
});

test.describe("TimePickerDial: opening and closing", () => {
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

test.describe("TimePickerDial: the dial by pointer", () => {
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
            ?.closest("[data-ac-time-picker-dial-number]")
            ?.getAttribute("data-ac-time-picker-dial-number"),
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
        getComputedStyle(el).getPropertyValue("--ac-time-picker-dial-turn")
      )
    ).toMatch(/^-?\d+(\.\d+)?deg$/);
    const turned = parseFloat(
      await part(page, "vertical", "dial").evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--ac-time-picker-dial-turn")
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

test.describe("TimePickerDial: overflow", () => {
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

test.describe("TimePickerDial: 24 hours", () => {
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
        getComputedStyle(el).getPropertyValue("--ac-time-picker-dial-reach")
      );
    expect(await reach()).toBe("69px");
    await number(page, "vertical-24", 4).click();
    await part(page, "vertical-24", "hour").click();
    await settled(page);
    expect(await reach()).toBe("101px");
  });
});

test.describe("TimePickerDial: keyboard", () => {
  test("Tab moves from the hour to the minute, the period, the dial's one number, Cancel and OK", async ({
    page,
  }) => {
    await open(page, "vertical");
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "minute")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(period(page, "vertical", "pm")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(number(page, "vertical", 7)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "cancel")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "vertical", "confirm")).toBeFocused();
  });

  test("Enter on a field moves on to its number on the dial; the arrows go round it, Enter picks", async ({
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
    // Picking with the keyboard stays on the hours, focus where it is
    await page.keyboard.press("Enter");
    expect(await shown(page, "vertical")).toBe("06:30");
    await expect(number(page, "vertical", 6)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(number(page, "vertical", 6)).toBeFocused();
    await expect(part(page, "vertical", "dial")).toHaveAccessibleName(
      "Select hour"
    );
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

test.describe("TimePickerDial: Specs", () => {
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
      "data-ac-time-picker-dial-orientation",
      "horizontal"
    );
    expect((await box(panel(page, "default"))).width).toBe(572);
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(dialog(page, "default")).toHaveAttribute(
      "data-ac-time-picker-dial-orientation",
      "vertical"
    );
    expect((await box(panel(page, "default"))).width).toBe(304);
  });
});

test.describe("TimePickerDial: motion", () => {
  test("the selector turns the shorter way, on fast spatial", async ({
    page,
  }) => {
    await open(page, "vertical");
    const dial = part(page, "vertical", "dial");
    expect(await css(dial, "transition-property")).toBe(
      "--ac-time-picker-dial-turn, --ac-time-picker-dial-reach"
    );
    expect(await css(dial, "transition-duration")).toBe("0.35s, 0.35s");
    expect(await css(dial, "transition-timing-function")).toContain(
      "cubic-bezier(0.42, 1.67, 0.21, 0.9)"
    );
    const turn = async () =>
      parseFloat(
        await part(page, "vertical", "dial").evaluate((el) =>
          (el as HTMLElement).style.getPropertyValue(
            "--ac-time-picker-dial-turn"
          )
        )
      );
    // From 7 to 11, 120° forward; from 11 to 1, 60° on through 12, not 300° back round
    const atSeven = await turn();
    await page.keyboard.press("Enter");
    await number(page, "vertical", 11).focus();
    await page.keyboard.press("Enter");
    expect(await turn()).toBe(atSeven + 120);
    await number(page, "vertical", 1).focus();
    await page.keyboard.press("Enter");
    expect(await turn()).toBe(atSeven + 180);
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

test.describe("TimePickerDial: locale", () => {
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

test.describe("TimePickerDial: right to left", () => {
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
