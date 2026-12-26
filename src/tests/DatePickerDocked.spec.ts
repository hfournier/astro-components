import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import {
  alpha,
  box,
  css,
  elevation,
  expectFocusRing,
  radii,
  resolvedColor,
  settled,
} from "./support/helpers";

// Each case on /tests/date-picker-docked is a Section with data-testid="date-picker-docked-<caseId>"
// holding one DatePickerDocked: default (no date), value (August 17, 2023, in a form, named
// "departure", labelled "Departure date"), range (August 17, August 10 to September 20, 2023
// allowed), years (no date, November 15, 2023 to February 10, 2024 allowed, so today is outside
// it), disabled (named "disabled-date"), locale (in French, August 17) and rtl (in Hebrew, right
// to left, August 17), the last two with the default label. The clock is fixed at August 20, 2023, a Sunday.
type CaseId =
  "default" | "value" | "range" | "years" | "disabled" | "locale" | "rtl";

const TODAY = new Date("2023-08-20T10:00:00");

// Tall enough that the 458px calendar fits above or below any field: in a window where it fits on
// neither side, it opens below and runs off the bottom, and where the field lands as it scrolls
// into view varies in Firefox, so a click on a day or on OK could miss. Opening above is tested
// in a 720px window of its own.
test.use({ viewport: { width: 1280, height: 1100 } });

// A box to the hundredth of a pixel, as Firefox places the calendar a fraction off its anchor
const roundedBox = async (target: Locator) => {
  const { x, y, width, height } = await box(target);
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    x: round(x),
    y: round(y),
    width: round(width),
    height: round(height),
  };
};

const section = (page: Page, caseId: CaseId) =>
  page.getByTestId(`date-picker-docked-${caseId}`);
const part = (page: Page, caseId: CaseId, name: string) =>
  section(page, caseId).locator(`[data-ac-date-picker-docked-part="${name}"]`);
const calendar = (page: Page, caseId: CaseId) => part(page, caseId, "calendar");
const panel = (page: Page, caseId: CaseId) =>
  calendar(page, caseId).locator("> *");
const field = (page: Page, caseId: CaseId) => part(page, caseId, "field");
const day = (page: Page, caseId: CaseId, iso: string) =>
  section(page, caseId).locator(`[data-ac-date-picker-docked-date="${iso}"]`);
const option = (page: Page, caseId: CaseId, list: string, value: number) =>
  part(page, caseId, list).locator(
    `[data-ac-date-picker-docked-option="${value}"]`
  );
const focusedDate = (page: Page) =>
  page.evaluate(
    () => (document.activeElement as HTMLElement).dataset.acDatePickerDockedDate
  );
const isOpen = (target: Locator) =>
  target.evaluate((el) => el.matches(":popover-open"));
// A button pressed from the keyboard, so it has focus in every browser
const press = async (page: Page, button: Locator) => {
  await button.focus();
  await page.keyboard.press("Enter");
};
const open = async (page: Page, caseId: CaseId) => {
  await press(page, part(page, caseId, "opener"));
  await expect(calendar(page, caseId)).toBeVisible();
  await settled(page);
};

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto("/tests/date-picker-docked");
});

test.describe("DatePickerDocked: the field", () => {
  test("is an outlined text field with the date in the locale's pattern, which its helper text gives", async ({
    page,
  }) => {
    await expect(field(page, "value")).toHaveValue("08/17/2023");
    await expect(field(page, "value")).toHaveAccessibleName("Departure date");
    await expect(field(page, "value")).toHaveAccessibleDescription(
      "MM/DD/YYYY"
    );
    await expect(field(page, "default")).toHaveAccessibleName("Date");
    await expect(field(page, "default")).toHaveValue("");
    expect(
      await field(page, "value")
        .locator("xpath=ancestor::*[@data-ac-text-field][1]")
        .getAttribute("data-ac-text-field")
    ).toBe("outlined");
    await expect(field(page, "locale")).toHaveValue("17/08/2023");
  });

  test("gives its form the date as YYYY-MM-DD", async ({ page }) => {
    const form = section(page, "value").locator("form");
    const data = () =>
      form.evaluate((el) =>
        Object.fromEntries(new FormData(el as HTMLFormElement))
      );
    expect(await data()).toEqual({ departure: "2023-08-17" });
    await field(page, "value").fill("9/1/2023");
    expect(await data()).toEqual({ departure: "2023-09-01" });
    await field(page, "value").fill("not a date");
    expect(await data()).toEqual({ departure: "" });
  });

  test("formats a date typed after Enter, not while it's typed, and shows an error in the helper text", async ({
    page,
  }) => {
    const input = field(page, "range");
    await input.fill("");
    await input.pressSequentially("8-18-2023");
    await expect(input).toHaveValue("8-18-2023");
    await page.keyboard.press("Enter");
    await expect(input).toHaveValue("08/18/2023");
    await input.fill("08/01/2023");
    await page.keyboard.press("Tab");
    await expect(part(page, "range", "helper")).toHaveText(
      "Date not allowed: Aug 1, 2023"
    );
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.fill("08/11/2023");
    await expect(part(page, "range", "helper")).toHaveText("MM/DD/YYYY");
  });

  test("the calendar icon button is its own tab stop after the field, named and with a 48px target", async ({
    page,
  }) => {
    await field(page, "value").focus();
    await page.keyboard.press("Tab");
    const opener = part(page, "value", "opener");
    await expect(opener).toBeFocused();
    await expect(opener).toHaveAccessibleName("Open calendar");
    await expect(opener).toHaveAttribute("aria-haspopup", "dialog");
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await expectFocusRing(opener);
  });

  test("disabled, the calendar icon button is too", async ({ page }) => {
    await expect(field(page, "disabled")).toBeDisabled();
    await expect(part(page, "disabled", "opener")).toBeDisabled();
  });

  test("disabled, its form doesn't get its date", async ({ page }) => {
    await expect(part(page, "disabled", "value")).toHaveAttribute(
      "name",
      "disabled-date"
    );
    await expect(part(page, "disabled", "value")).toBeDisabled();
  });
});

test.describe("DatePickerDocked: opening and closing", () => {
  test("the calendar icon button opens the calendar beneath the field, a dialog named by its label, the date focused", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1600 });
    await open(page, "value");
    await expect(calendar(page, "value")).toHaveAttribute("role", "dialog");
    await expect(calendar(page, "value")).toHaveAccessibleName(
      "Departure date"
    );
    await expect(part(page, "value", "opener")).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(await focusedDate(page)).toBe("2023-08-17");
    // Not modal: the page around it stays reachable
    expect(
      await calendar(page, "value").evaluate((el) => el.matches(":modal"))
    ).toBe(false);
    // Beneath the field and its supporting text, 8px below, lined up with its start
    const textField = await roundedBox(
      field(page, "value").locator("xpath=ancestor::*[@data-ac-text-field][1]")
    );
    const container = await roundedBox(panel(page, "value"));
    expect(
      Math.round(container.y - (textField.y + textField.height))
    ).toBeCloseTo(8, 2);
    expect(Math.round(container.x)).toBe(Math.round(textField.x));
  });

  test("without room beneath the field, opens above it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await field(page, "rtl").scrollIntoViewIfNeeded();
    await open(page, "rtl");
    const textField = await roundedBox(
      field(page, "rtl").locator("xpath=ancestor::*[@data-ac-text-field][1]")
    );
    const container = await roundedBox(panel(page, "rtl"));
    expect(
      Math.round(textField.y - (container.y + container.height))
    ).toBeCloseTo(8, 2);
  });

  test("with no date, opens on today, focused", async ({ page }) => {
    await open(page, "default");
    expect(await focusedDate(page)).toBe("2023-08-20");
  });

  test("picking a day and OK writes it into the field, which fires change, and returns focus", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const input = document.querySelector(
        '#docked-value [data-ac-date-picker-docked-part="field"]'
      )!;
      (window as unknown as { changes: string[] }).changes = [];
      input.addEventListener("change", (event) =>
        (window as unknown as { changes: string[] }).changes.push(
          (event.target as HTMLInputElement).value
        )
      );
    });
    await open(page, "value");
    await day(page, "value", "2023-08-24").click();
    await expect(
      day(page, "value", "2023-08-24").locator("..")
    ).toHaveAttribute("aria-selected", "true");
    // Not yet in the field
    await expect(field(page, "value")).toHaveValue("08/17/2023");
    await press(page, part(page, "value", "confirm"));
    expect(await isOpen(calendar(page, "value"))).toBe(false);
    await expect(field(page, "value")).toHaveValue("08/24/2023");
    await expect(part(page, "value", "value")).toHaveValue("2023-08-24");
    expect(
      await page.evaluate(
        () => (window as unknown as { changes: string[] }).changes
      )
    ).toEqual(["08/24/2023"]);
    await expect(part(page, "value", "opener")).toBeFocused();
  });

  test("Enter on a day picks it, closes the calendar and saves it", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    expect(await isOpen(calendar(page, "value"))).toBe(false);
    await expect(field(page, "value")).toHaveValue("08/18/2023");
    await expect(part(page, "value", "opener")).toBeFocused();
  });

  test("Escape and Cancel close without a change and return focus to the calendar icon button", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await page.keyboard.press("Escape");
    expect(await isOpen(calendar(page, "value"))).toBe(false);
    await expect(field(page, "value")).toHaveValue("08/17/2023");
    await expect(part(page, "value", "opener")).toBeFocused();
    await open(page, "value");
    // The day picked before Escape is gone
    expect(await focusedDate(page)).toBe("2023-08-17");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await press(page, part(page, "value", "cancel"));
    expect(await isOpen(calendar(page, "value"))).toBe(false);
    await expect(field(page, "value")).toHaveValue("08/17/2023");
    await expect(part(page, "value", "opener")).toBeFocused();
  });

  test("a date typed is the one the calendar opens on", async ({ page }) => {
    await field(page, "value").fill("03/05/2024");
    await open(page, "value");
    expect(await focusedDate(page)).toBe("2024-03-05");
    await expect(
      day(page, "value", "2024-03-05").locator("..")
    ).toHaveAttribute("aria-selected", "true");
    await expect(part(page, "value", "month")).toHaveText("Mar");
    await expect(part(page, "value", "year")).toHaveText("2024");
  });

  test("a date typed with the calendar open is picked in it, and one emptied or put wrong leaves none picked", async ({
    page,
  }) => {
    await open(page, "value");
    await field(page, "value").fill("08/24/2023");
    await expect(
      day(page, "value", "2023-08-24").locator("..")
    ).toHaveAttribute("aria-selected", "true");
    await field(page, "value").fill("13/45");
    await expect(
      section(page, "value").locator("td[aria-selected=true]")
    ).toHaveCount(0);
    await expect(calendar(page, "value")).toBeVisible();
    await part(page, "value", "confirm").click();
    await expect(field(page, "value")).toHaveValue("13/45");
    await expect(part(page, "value", "value")).toHaveValue("");
  });

  test("a click outside closes it", async ({ page }) => {
    await open(page, "value");
    await page.mouse.click(5, 5);
    expect(await isOpen(calendar(page, "value"))).toBe(false);
  });
});

test.describe("DatePickerDocked: Specs", () => {
  test("is 360px wide, with 16px corners, in surface-container-high at elevation 3, in light and dark", async ({
    page,
  }) => {
    await open(page, "value");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      const container = panel(page, "value");
      expect((await roundedBox(container)).width).toBe(360);
      expect(await radii(container)).toEqual(Array(4).fill("16px"));
      expect(await css(container, "background-color")).toBe(
        await color("surface-container-high")
      );
      expect(await css(container, "box-shadow")).toContain(
        await elevation(page, 3)
      );
      // The menu buttons and the month and year buttons in on-surface-variant
      for (const name of ["month-button", "year-button", "previous-month"])
        expect(await css(part(page, "value", name), "color"), name).toBe(
          await color("on-surface-variant")
        );
      // Weekdays and days in on-surface, today in primary and outlined, the date picked filled
      // in primary, in on-primary
      expect(
        await css(
          part(page, "value", "weekdays").locator("th").first(),
          "color"
        )
      ).toBe(await color("on-surface"));
      expect(await css(day(page, "value", "2023-08-16"), "color")).toBe(
        await color("on-surface")
      );
      const today = day(page, "value", "2023-08-20");
      expect(await css(today, "color")).toBe(await color("primary"));
      expect(await css(today, "border-top-color")).toBe(await color("primary"));
      const picked = day(page, "value", "2023-08-17");
      expect(await css(picked, "background-color")).toBe(
        await color("primary")
      );
      expect(await css(picked, "color")).toBe(await color("on-primary"));
      // The days of the months around it in on-surface-variant at 38%
      const outside = part(page, "value", "weeks").locator("td > span").first();
      expect(await css(outside, "color")).toBe(
        await color("on-surface-variant")
      );
      expect(await css(outside, "opacity")).toBe("0.38");
      // The text buttons in primary
      expect(await css(part(page, "value", "confirm"), "color")).toBe(
        await color("primary")
      );
    }
  });

  test("lays out the header, the weekdays and six 48px weeks, then the buttons, 12px from the sides", async ({
    page,
  }) => {
    await open(page, "value");
    const container = await roundedBox(panel(page, "value"));
    // The header's icons centred 32px down, 12px from the sides
    const previous = await roundedBox(part(page, "value", "previous-month"));
    expect(previous.y + previous.height / 2 - container.y).toBeCloseTo(32, 2);
    expect(previous.x - container.x).toBeCloseTo(12, 2);
    const next = await roundedBox(part(page, "value", "next-year"));
    expect(container.x + container.width - (next.x + next.width)).toBeCloseTo(
      12,
      2
    );
    // The menu buttons are 40px tall
    expect((await roundedBox(part(page, "value", "month-button"))).height).toBe(
      40
    );
    // The weekdays 74px down, 24px tall, the weeks 16px below them
    const weekday = await roundedBox(
      part(page, "value", "weekdays").locator("th").first()
    );
    expect(weekday.y + 8 - container.y).toBeCloseTo(74, 2);
    const weeks = await roundedBox(part(page, "value", "weeks"));
    expect(weeks.y - container.y).toBeCloseTo(74 + 24 + 16, 2);
    expect(weeks.height).toBe(48 * 6);
    expect(weeks.x - container.x).toBeCloseTo(12, 2);
    expect(weeks.width).toBe(336);
    // Each day a 40px circle with a 48px target
    const cell = await roundedBox(day(page, "value", "2023-08-16"));
    expect([cell.width, cell.height]).toEqual([40, 40]);
    const target = await day(page, "value", "2023-08-16").evaluate((el) => {
      const style = getComputedStyle(el, "::after");
      return [style.width, style.height];
    });
    expect(target).toEqual(["48px", "48px"]);
    // The 40px buttons centred in the Specs' 36px row, 8px below the weeks and 12px above the
    // bottom, 12px from the end
    const ok = await roundedBox(part(page, "value", "confirm"));
    expect(container.x + container.width - (ok.x + ok.width)).toBeCloseTo(
      12,
      2
    );
    expect(container.y + container.height - (ok.y + ok.height)).toBeCloseTo(
      10,
      2
    );
    expect(ok.y - (weeks.y + weeks.height)).toBeCloseTo(6, 2);
    // 458px in all, where the Specs give 456
    expect(container.height).toBe(458);
  });

  test("types the menu buttons in Label Large, and the weekdays and days in Body Large", async ({
    page,
  }) => {
    await open(page, "value");
    const type = (target: Locator) =>
      target.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.fontSize, style.lineHeight, style.fontWeight];
      });
    expect(await type(part(page, "value", "month-button"))).toEqual([
      "14px",
      "20px",
      "500",
    ]);
    expect(await type(day(page, "value", "2023-08-16"))).toEqual([
      "16px",
      "24px",
      "400",
    ]);
  });

  test("a focused day shows the focus ring", async ({ page }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await expectFocusRing(day(page, "value", "2023-08-18"));
  });
});

test.describe("DatePickerDocked: the grid", () => {
  test("is a grid named by its month and year, weekdays named in full, the months around it filling its weeks", async ({
    page,
  }) => {
    await open(page, "value");
    const grid = part(page, "value", "grid");
    await expect(grid).toHaveAttribute("role", "grid");
    await expect(grid).toHaveAccessibleName("August 2023");
    const weekdays = part(page, "value", "weekdays").locator("th");
    await expect(weekdays.first()).toHaveAccessibleName("Sunday");
    await expect(weekdays.first()).toHaveAttribute("title", "Sunday");
    // August 2023 starts on a Tuesday: July 30 and 31 before it, September 1 to 9 after
    const cells = part(page, "value", "weeks").locator("td");
    await expect(cells).toHaveCount(42);
    await expect(cells.nth(0)).toHaveText("30");
    await expect(cells.nth(41)).toHaveText("9");
    // which aren't buttons, and are hidden from screen readers
    await expect(cells.nth(0).locator("button")).toHaveCount(0);
    await expect(cells.nth(0).locator("span")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    await expect(day(page, "value", "2023-08-17")).toHaveAccessibleName(
      "Thursday, August 17, 2023"
    );
    await expect(day(page, "value", "2023-08-20")).toHaveAttribute(
      "aria-current",
      "date"
    );
  });

  test("the keys: arrows a day or a week, Home and End, Page Up and Down a month, with Shift a year", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowDown");
    expect(await focusedDate(page)).toBe("2023-08-24");
    await page.keyboard.press("End");
    expect(await focusedDate(page)).toBe("2023-08-31");
    await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-09-01");
    await expect(part(page, "value", "month")).toHaveText("Sep");
    await page.keyboard.press("Home");
    await page.keyboard.press("PageUp");
    expect(await focusedDate(page)).toBe("2023-08-01");
    await page.keyboard.press("Shift+PageDown");
    expect(await focusedDate(page)).toBe("2024-08-01");
    await expect(part(page, "value", "year")).toHaveText("2024");
  });

  test("the month and year buttons move a month or a year, saying their shortcuts", async ({
    page,
  }) => {
    await open(page, "value");
    await expect(part(page, "value", "previous-month")).toHaveAccessibleName(
      "Change to previous month"
    );
    await expect(part(page, "value", "next-year")).toHaveAttribute(
      "aria-keyshortcuts",
      "Shift+PageDown"
    );
    await press(page, part(page, "value", "next-month"));
    await expect(part(page, "value", "month")).toHaveText("Sep");
    await expect(part(page, "value", "next-month")).toBeFocused();
    await press(page, part(page, "value", "next-year"));
    await expect(part(page, "value", "year")).toHaveText("2024");
    await expect(part(page, "value", "grid")).toHaveAccessibleName(
      "September 2024"
    );
    await press(page, part(page, "value", "previous-year"));
    await press(page, part(page, "value", "previous-month"));
    await expect(part(page, "value", "grid")).toHaveAccessibleName(
      "August 2023"
    );
  });

  test("the header's buttons take the shortcuts they say they have", async ({
    page,
  }) => {
    await open(page, "value");
    await part(page, "value", "next-month").focus();
    await page.keyboard.press("PageDown");
    await expect(part(page, "value", "month")).toHaveText("Sep");
    await page.keyboard.press("Shift+PageDown");
    await expect(part(page, "value", "year")).toHaveText("2024");
    await page.keyboard.press("Shift+M");
    await expect(option(page, "value", "months", 9)).toBeFocused();
  });

  test("a new month slides in on fast spatial and fades in on fast effects", async ({
    page,
  }) => {
    await open(page, "value");
    const timings = await page.evaluate(() => {
      const recorded: { duration: unknown; easing: unknown }[] = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        const timing = options as KeyframeAnimationOptions;
        recorded.push({ duration: timing.duration, easing: timing.easing });
        return animate.call(this, keyframes, options);
      };
      (
        document.querySelector(
          '#docked-value [data-ac-date-picker-docked-part="next-month"]'
        ) as HTMLElement
      ).click();
      return recorded;
    });
    const root = (name: string) =>
      page.evaluate(
        (n) =>
          getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
        name
      );
    expect(timings).toEqual([
      {
        duration: parseFloat(
          await root("--theme-duration-spring-fast-spatial")
        ),
        easing: await root("--ease-spring-fast-spatial"),
      },
      {
        duration: parseFloat(
          await root("--theme-duration-spring-fast-effects")
        ),
        easing: await root("--ease-spring-fast-effects"),
      },
    ]);
  });

  test("with reduced motion, nothing animates", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "value");
    await part(page, "value", "next-month").click();
    await part(page, "value", "year-button").click();
    expect(
      await panel(page, "value").evaluate(
        (el) => el.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
  });
});

test.describe("DatePickerDocked: the month and year menus", () => {
  test("the month's menu button shows the months in the days' place, the one shown checked and focused", async ({
    page,
  }) => {
    await open(page, "value");
    const button = part(page, "value", "month-button");
    await expect(button).toHaveAccessibleName("August");
    await expect(button).toHaveAttribute("aria-haspopup", "listbox");
    await press(page, button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const months = part(page, "value", "months");
    await expect(months).toBeVisible();
    await expect(part(page, "value", "days")).toBeHidden();
    await expect(months).toHaveAttribute("role", "listbox");
    await expect(months).toHaveAccessibleName("August");
    await expect(months.locator("[role=option]")).toHaveCount(12);
    const august = option(page, "value", "months", 8);
    await expect(august).toBeFocused();
    await expect(august).toHaveAttribute("aria-selected", "true");
    await expect(august.locator("svg")).toHaveCount(1);
    await expect(option(page, "value", "months", 7).locator("svg")).toHaveCount(
      0
    );
    // The year's menu button is off, and the month and year buttons go
    await expect(part(page, "value", "year-button")).toBeDisabled();
    await expect(part(page, "value", "next-month")).toBeHidden();
  });

  test("its Specs: 48px items in on-surface, the one shown in surface variant, a divider above", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "month-button"));
    await settled(page);
    const color = (token: string) =>
      resolvedColor(page, `var(--theme-color-${token})`);
    const august = option(page, "value", "months", 8);
    expect((await roundedBox(august)).height).toBe(48);
    expect(await css(august, "color")).toBe(await color("on-surface"));
    expect(await css(august, "font-size")).toBe("16px");
    expect(await css(august, "background-color")).toBe(
      await color("surface-container-highest")
    );
    const check = await roundedBox(august.locator("svg"));
    expect(check.width).toBe(24);
    expect(check.x - (await roundedBox(august)).x).toBeCloseTo(16, 2);
    const months = part(page, "value", "months");
    expect(await css(months, "border-top-color")).toBe(
      await color("outline-variant")
    );
    expect(alpha(await css(part(page, "value", "year-button"), "color"))).toBe(
      0.38
    );
    // A focused option's focus ring is inset, as a menu item's
    expect(await css(august, "box-shadow")).toContain("3px inset");
  });

  test("the arrows move through the months; Enter picks one, back on the same day of it", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "month-button"));
    await page.keyboard.press("ArrowDown");
    await expect(option(page, "value", "months", 9)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(option(page, "value", "months", 1)).toBeFocused();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(part(page, "value", "days")).toBeVisible();
    expect(await focusedDate(page)).toBe("2023-12-17");
    await expect(part(page, "value", "month-button")).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  test("the year's menu button lists the years, and a click on one shows it", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "year-button"));
    const years = part(page, "value", "years");
    await expect(years).toBeVisible();
    await expect(years.locator("[role=option]")).toHaveCount(201);
    await expect(option(page, "value", "years", 2023)).toBeFocused();
    await expect(part(page, "value", "month-button")).toBeDisabled();
    await option(page, "value", "years", 2025).click();
    expect(await focusedDate(page)).toBe("2025-08-17");
  });

  test("Shift+M and Shift+Y in the grid open the lists; Escape closes one, not the calendar", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("Shift+M");
    await expect(option(page, "value", "months", 8)).toBeFocused();
    await page.keyboard.press("Escape");
    expect(await isOpen(calendar(page, "value"))).toBe(true);
    await expect(part(page, "value", "days")).toBeVisible();
    await expect(part(page, "value", "month-button")).toBeFocused();
    await day(page, "value", "2023-08-17").focus();
    await page.keyboard.press("Shift+Y");
    await expect(option(page, "value", "years", 2023)).toBeFocused();
  });

  test("the calendar's height moves to fit a list on fast spatial", async ({
    page,
  }) => {
    await open(page, "value");
    const easings = await page.evaluate(() => {
      const recorded: unknown[] = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        if (JSON.stringify(keyframes).includes("height"))
          recorded.push((options as KeyframeAnimationOptions).easing);
        return animate.call(this, keyframes, options);
      };
      (
        document.querySelector(
          '#docked-value [data-ac-date-picker-docked-part="month-button"]'
        ) as HTMLElement
      ).click();
      return recorded;
    });
    expect(easings).toEqual([
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--ease-spring-fast-spatial")
          .trim()
      ),
    ]);
  });
});

test.describe("DatePickerDocked: the allowed range", () => {
  test("disables the days outside it, the buttons and months at its ends", async ({
    page,
  }) => {
    await open(page, "range");
    await expect(day(page, "range", "2023-08-09")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await expect(part(page, "range", "previous-month")).toBeDisabled();
    await expect(part(page, "range", "previous-year")).toBeDisabled();
    await expect(part(page, "range", "next-year")).toBeDisabled();
    // Forced, as Playwright waits for an aria-disabled element to be enabled
    await day(page, "range", "2023-08-09").click({ force: true });
    await expect(
      day(page, "range", "2023-08-17").locator("..")
    ).toHaveAttribute("aria-selected", "true");
    await press(page, part(page, "range", "month-button"));
    await expect(option(page, "range", "months", 7)).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    // October is off, so focus stays on September
    await expect(option(page, "range", "months", 9)).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await focusedDate(page)).toBe("2023-09-17");
  });

  test("across two years, opens on its nearest end, and the years list offers both", async ({
    page,
  }) => {
    await open(page, "years");
    expect(await focusedDate(page)).toBe("2023-11-15");
    await press(page, part(page, "years", "next-year"));
    expect(
      await section(page, "years")
        .locator("[data-ac-date-picker-docked-date][tabindex='0']")
        .getAttribute("data-ac-date-picker-docked-date")
    ).toBe("2024-02-10");
    await press(page, part(page, "years", "year-button"));
    await expect(
      part(page, "years", "years").locator("[role=option]")
    ).toHaveText(["2023", "2024"]);
  });
});

test.describe("DatePickerDocked: locale", () => {
  test("follows its page's language: names, the first day of the week, the pattern", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(part(page, "locale", "month")).toHaveText("août");
    await expect(
      part(page, "locale", "weekdays").locator("th").first()
    ).toHaveAccessibleName("lundi");
    await expect(field(page, "locale")).toHaveAccessibleDescription(
      "DD/MM/YYYY"
    );
    await press(page, part(page, "locale", "month-button"));
    await expect(option(page, "locale", "months", 8)).toHaveText("août");
  });

  test("its words are its page's language's, from its translation, though built in English", async ({
    page,
  }) => {
    await expect(field(page, "locale")).toHaveAccessibleName("Date");
    const opener = part(page, "locale", "opener");
    await expect(opener).toHaveAccessibleName("Ouvrir le calendrier");
    await expect(opener.locator("[data-ac-tooltip]")).toHaveText(
      "Ouvrir le calendrier"
    );
    // In the calendar, closed, so by its attribute
    await expect(part(page, "locale", "previous-month")).toHaveAttribute(
      "aria-label",
      "Passer au mois précédent"
    );
    // In the calendar, closed, so by its attribute
    await expect(part(page, "locale", "next-year")).toHaveAttribute(
      "aria-label",
      "Passer à l'année suivante"
    );
    await expect(part(page, "locale", "cancel")).toHaveText("Annuler");
    await expect(part(page, "locale", "confirm")).toHaveText("OK");
    await field(page, "locale").fill("99/99/2023");
    await field(page, "locale").press("Enter");
    await expect(part(page, "locale", "helper")).toHaveText(
      "La date ne correspond pas au format attendu : DD/MM/YYYY"
    );
  });
});

test.describe("DatePickerDocked: right to left", () => {
  test("mirrors its layout and the left and right arrow keys", async ({
    page,
  }) => {
    await open(page, "rtl");
    const container = await roundedBox(panel(page, "rtl"));
    const textField = await roundedBox(
      field(page, "rtl").locator("xpath=ancestor::*[@data-ac-text-field][1]")
    );
    // Lined up with the field's right edge
    expect(Math.round(container.x + container.width)).toBe(
      Math.round(textField.x + textField.width)
    );
    const first = await roundedBox(
      part(page, "rtl", "weekdays").locator("th").first()
    );
    const last = await roundedBox(
      part(page, "rtl", "weekdays").locator("th").last()
    );
    expect(first.x).toBeGreaterThan(last.x);
    expect(
      await part(page, "rtl", "previous-month")
        .locator("svg")
        .evaluate((el) => getComputedStyle(el).scale)
    ).toBe("-1 1");
    await page.keyboard.press("ArrowLeft");
    expect(await focusedDate(page)).toBe("2023-08-18");
  });

  test("its words are Hebrew's", async ({ page }) => {
    await expect(field(page, "rtl")).toHaveAccessibleName("תאריך");
    await expect(part(page, "rtl", "opener")).toHaveAccessibleName(
      "פתיחת היומן"
    );
    // In the calendar, closed, so by its attribute
    await expect(part(page, "rtl", "next-month")).toHaveAttribute(
      "aria-label",
      "מעבר לחודש הבא"
    );
    await expect(part(page, "rtl", "cancel")).toHaveText("ביטול");
    await expect(part(page, "rtl", "confirm")).toHaveText("אישור");
  });
});
