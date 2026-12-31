import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import {
  box,
  closeAndReopen,
  css,
  elevation,
  expectFocusRing,
  radii,
  resolvedColor,
  settled,
} from "./support/helpers";

// Each case on /tests/date-picker-modal is a Section with data-testid="date-picker-modal-<caseId>"
// holding a button that opens one DatePickerModal: default (nothing picked), value (August 17,
// 2023 picked), range (August 17 picked, August 10 to September 20, 2023 allowed), years (nothing
// picked, November 15, 2023 to February 10, 2024 allowed, so today is outside it), input (opening
// in the date input, nothing picked, August 10 to September 20, 2023 allowed), locale (in
// French, August 17 picked) and rtl (in Hebrew, right to left, August 17 picked). The clock is
// fixed at August 20, 2023, so today is a Sunday in August.
type CaseId =
  "default" | "value" | "range" | "years" | "input" | "locale" | "rtl";

const TODAY = new Date("2023-08-20T10:00:00");

const section = (page: Page, caseId: CaseId) =>
  page.getByTestId(`date-picker-modal-${caseId}`);
const opener = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("[command=show-modal]");
const dialog = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("dialog");
const panel = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).locator("> *");
const part = (page: Page, caseId: CaseId, name: string) =>
  dialog(page, caseId).locator(`[data-ac-date-picker-modal-part="${name}"]`);
const day = (page: Page, caseId: CaseId, iso: string) =>
  dialog(page, caseId).locator(`[data-ac-date-picker-modal-date="${iso}"]`);
const year = (page: Page, caseId: CaseId, value: number) =>
  dialog(page, caseId).locator(`[data-ac-date-picker-modal-year="${value}"]`);
const focusedDate = (page: Page) =>
  page.evaluate(
    () => (document.activeElement as HTMLElement).dataset.acDatePickerModalDate
  );
const returnValue = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).evaluate((el) => (el as HTMLDialogElement).returnValue);
// A button pressed from the keyboard, so it has focus in every browser
const press = async (page: Page, button: Locator) => {
  await button.focus();
  await page.keyboard.press("Enter");
};
const isOpen = (target: Locator) =>
  target.evaluate((el) => (el as HTMLDialogElement).open);

// Opened from the keyboard, as WebKit doesn't focus a button that's clicked, so focus would have
// nowhere to return to
const open = async (page: Page, caseId: CaseId) => {
  await opener(page, caseId).focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page, caseId)).toBeVisible();
  await settled(page);
};

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto("/tests/date-picker-modal");
});

test.describe("DatePickerModal: opening and closing", () => {
  test("opens from its button as a modal dialog named by its supporting text, the date picked focused", async ({
    page,
  }) => {
    await open(page, "value");
    await expect(dialog(page, "value")).toHaveAccessibleName("Select date");
    expect(
      await dialog(page, "value").evaluate((el) => el.matches(":modal"))
    ).toBe(true);
    expect(await focusedDate(page)).toBe("2023-08-17");
  });

  test("with nothing picked, opens on today, focused, and shows the empty headline", async ({
    page,
  }) => {
    await open(page, "default");
    expect(await focusedDate(page)).toBe("2023-08-20");
    await expect(part(page, "default", "headline")).toHaveText("Selected date");
    await expect(part(page, "default", "month-year")).toHaveText("August 2023");
  });

  test("picking a day shows it in the headline; OK closes with it and returns focus", async ({
    page,
  }) => {
    await open(page, "default");
    await day(page, "default", "2023-08-24").click();
    await expect(part(page, "default", "headline")).toHaveText("Aug 24, 2023");
    await expect(
      day(page, "default", "2023-08-24").locator("..")
    ).toHaveAttribute("aria-selected", "true");
    await part(page, "default", "confirm").click();
    expect(await isOpen(dialog(page, "default"))).toBe(false);
    expect(await returnValue(page, "default")).toBe("2023-08-24");
    await expect(opener(page, "default")).toBeFocused();

    // It opens again on the date confirmed
    await open(page, "default");
    expect(await focusedDate(page)).toBe("2023-08-24");
    await expect(part(page, "default", "headline")).toHaveText("Aug 24, 2023");
  });

  test("Cancel closes with no returnValue and puts the last date confirmed back", async ({
    page,
  }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-03").click();
    await part(page, "value", "cancel").click();
    expect(await isOpen(dialog(page, "value"))).toBe(false);
    expect(await returnValue(page, "value")).toBe("");
    await expect(opener(page, "value")).toBeFocused();
    await open(page, "value");
    await expect(part(page, "value", "headline")).toHaveText("Aug 17, 2023");
    expect(await focusedDate(page)).toBe("2023-08-17");
  });

  test("Escape cancels too, even after an earlier confirm", async ({
    page,
  }) => {
    await open(page, "value");
    await part(page, "value", "confirm").click();
    expect(await returnValue(page, "value")).toBe("2023-08-17");
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await page.keyboard.press("Escape");
    expect(await isOpen(dialog(page, "value"))).toBe(false);
    expect(await returnValue(page, "value")).toBe("");
    await open(page, "value");
    await expect(part(page, "value", "headline")).toHaveText("Aug 17, 2023");
  });

  test("closed and opened again straight away, it opens on the last date confirmed, focused", async ({
    page,
  }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-03").click();
    await closeAndReopen(part(page, "value", "cancel"));
    expect(await focusedDate(page)).toBe("2023-08-17");
    await expect(part(page, "value", "headline")).toHaveText("Aug 17, 2023");

    await day(page, "value", "2023-08-24").click();
    await closeAndReopen(part(page, "value", "confirm"));
    expect(await focusedDate(page)).toBe("2023-08-24");
    await expect(part(page, "value", "headline")).toHaveText("Aug 24, 2023");
  });

  test("closing leaves the date and the year view shown as it fades out", async ({
    page,
  }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-03").click();
    await part(page, "value", "year-button").click();
    await part(page, "value", "cancel").click();
    await expect(dialog(page, "value")).toBeHidden();
    // Nothing snapped back while the dialog faded
    await expect(part(page, "value", "headline")).toHaveText("Aug 3, 2023");
    await expect(part(page, "value", "years")).not.toHaveAttribute("hidden");
    await open(page, "value");
    await expect(part(page, "value", "headline")).toHaveText("Aug 17, 2023");
    await expect(part(page, "value", "years")).toBeHidden();
    expect(await focusedDate(page)).toBe("2023-08-17");
  });

  test("Space picks a day and keeps focus on it, so the keys go on working", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await expect(part(page, "value", "headline")).toHaveText("Aug 18, 2023");
    expect(await focusedDate(page)).toBe("2023-08-18");
    await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-08-19");
  });

  test("moving through a month leaves its live regions alone", async ({
    page,
  }) => {
    await open(page, "value");
    // The headline and the month and year, the two polite live regions
    await page.evaluate(() => {
      const count = { value: 0 };
      const observer = new MutationObserver(
        (records) => (count.value += records.length)
      );
      document
        .querySelectorAll("#date-picker-value [aria-live]")
        .forEach((region) =>
          observer.observe(region, {
            childList: true,
            characterData: true,
            subtree: true,
          })
        );
      (window as unknown as { liveChanges: typeof count }).liveChanges = count;
    });
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { liveChanges: { value: number } }).liveChanges
            .value
      )
    ).toBe(0);
  });

  test("Enter on a day picks it and closes the picker with it", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    expect(await isOpen(dialog(page, "value"))).toBe(false);
    expect(await returnValue(page, "value")).toBe("2023-08-24");
  });

  test("Tab moves from the menu button to the month buttons, the grid's one day, Cancel and OK", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(part(page, "value", "year-button")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "value", "previous")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "value", "next")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await focusedDate(page)).toBe("2023-08-17");
    await page.keyboard.press("Tab");
    await expect(part(page, "value", "cancel")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(part(page, "value", "confirm")).toBeFocused();
  });
});

test.describe("DatePickerModal: Specs", () => {
  test("is 360px wide, with 28px corners, in surface-container-high at elevation 3, in light and dark", async ({
    page,
  }) => {
    await open(page, "value");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const container = panel(page, "value");
      expect((await box(container)).width).toBe(360);
      expect(await radii(container)).toEqual(Array(4).fill("28px"));
      expect(await css(container, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      expect(await css(container, "box-shadow")).toContain(
        await elevation(page, 3)
      );
      // The header's text in on-surface-variant, the divider under it in outline-variant
      for (const name of ["supporting-text", "headline", "month-year"])
        expect(await css(part(page, "value", name), "color"), name).toBe(
          await resolvedColor(page, "var(--theme-color-on-surface-variant)")
        );
      // Weekdays and days in on-surface, today in primary and outlined, the date picked filled
      // in primary, in on-primary
      expect(
        await css(
          part(page, "value", "weekdays").locator("th").first(),
          "color"
        )
      ).toBe(await resolvedColor(page, "var(--theme-color-on-surface)"));
      expect(await css(day(page, "value", "2023-08-16"), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface)")
      );
      const today = day(page, "value", "2023-08-20");
      const primary = await resolvedColor(page, "var(--theme-color-primary)");
      expect(await css(today, "color")).toBe(primary);
      expect(await css(today, "border-top-color")).toBe(primary);
      expect(await css(today, "border-top-width")).toBe("1px");
      const picked = day(page, "value", "2023-08-17");
      expect(await css(picked, "background-color")).toBe(primary);
      expect(await css(picked, "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-primary)")
      );
    }
  });

  test("lays out a 120px header, a 56px navigation row, a 48px weekday row and six 48px weeks", async ({
    page,
  }) => {
    await open(page, "value");
    const container = await box(panel(page, "value"));
    const headline = part(page, "value", "headline");
    const supporting = part(page, "value", "supporting-text");
    // Compose's padding: 16px above the supporting text, 12px below the headline, 24px at the
    // start and 12px at the end
    expect(await css(supporting, "padding-top")).toBe("16px");
    expect(await css(supporting, "padding-inline-start")).toBe("24px");
    // The headline shares its row with the mode toggle, which ends it
    const headlineRow = headline.locator("..");
    expect(await css(headlineRow, "padding-bottom")).toBe("12px");
    expect(await css(headlineRow, "padding-inline-end")).toBe("12px");
    const rowBox = await box(headlineRow);
    expect(rowBox.y + rowBox.height - container.y).toBe(120);
    const grid = await box(part(page, "value", "grid"));
    expect(grid.y - container.y).toBe(120 + 1 + 56);
    expect(grid.height).toBe(48 * 7);
    expect(grid.x - container.x).toBe(12);
    expect(grid.width).toBe(336);
    const cell = await box(day(page, "value", "2023-08-16"));
    expect(cell.width).toBe(40);
    expect(cell.height).toBe(40);
    // Fully round: at least half its size at every corner
    for (const radius of await radii(day(page, "value", "2023-08-16")))
      expect(parseFloat(radius)).toBeGreaterThanOrEqual(20);
    // Its target is M3's 48px
    const target = await day(page, "value", "2023-08-16").evaluate((el) => {
      const style = getComputedStyle(el, "::after");
      return [style.width, style.height];
    });
    expect(target).toEqual(["48px", "48px"]);
    // and its state layer the whole 40px circle
    const stateLayer = await day(page, "value", "2023-08-16").evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      return [style.width, style.height];
    });
    expect(stateLayer).toEqual(["40px", "40px"]);
  });

  test("types its header in Label Large and Headline Large, and its days in Body Large", async ({
    page,
  }) => {
    await open(page, "value");
    const type = (target: Locator) =>
      target.evaluate((el) => {
        const style = getComputedStyle(el);
        return [
          style.fontSize,
          style.lineHeight,
          style.fontWeight,
          style.letterSpacing,
        ];
      });
    expect(await type(part(page, "value", "supporting-text"))).toEqual([
      "14px",
      "20px",
      "500",
      "0.1px",
    ]);
    expect(await type(part(page, "value", "headline"))).toEqual([
      "32px",
      "40px",
      "400",
      "normal",
    ]);
    expect(await type(day(page, "value", "2023-08-16"))).toEqual([
      "16px",
      "24px",
      "400",
      "0.5px",
    ]);
  });

  test("a focused day shows the focus ring", async ({ page }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowRight");
    await expectFocusRing(day(page, "value", "2023-08-18"));
  });
});

test.describe("DatePickerModal: the grid", () => {
  test("is a grid named by its month, its weekdays column headers named in full", async ({
    page,
  }) => {
    await open(page, "value");
    const grid = part(page, "value", "grid");
    await expect(grid).toHaveAttribute("role", "grid");
    await expect(grid).toHaveAccessibleName("August 2023");
    const headers = page.getByRole("columnheader");
    await expect(headers).toHaveCount(7);
    await expect(headers.first()).toHaveAccessibleName("Sunday");
    await expect(headers.first()).toHaveText("S");
    await expect(headers.first()).toHaveAttribute("title", "Sunday");
    await expect(headers.last()).toHaveAccessibleName("Saturday");
  });

  test("lays the month out in six weeks from Sunday, each day named in full, today marked", async ({
    page,
  }) => {
    await open(page, "value");
    const rows = part(page, "value", "weeks").locator("tr");
    await expect(rows).toHaveCount(6);
    // August 1, 2023 was a Tuesday
    await expect(rows.first().locator("td").nth(2)).toHaveText("1");
    await expect(rows.first().locator("td").nth(1)).toHaveText("");
    await expect(day(page, "value", "2023-08-17")).toHaveAccessibleName(
      "Thursday, August 17, 2023"
    );
    await expect(day(page, "value", "2023-08-20")).toHaveAttribute(
      "aria-current",
      "date"
    );
    await expect(
      part(page, "value", "weeks").locator("[aria-current=date]")
    ).toHaveCount(1);
  });

  test("the arrow keys move a day or a week, into the next month", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("ArrowLeft");
    expect(await focusedDate(page)).toBe("2023-08-16");
    await page.keyboard.press("ArrowUp");
    expect(await focusedDate(page)).toBe("2023-08-09");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
    expect(await focusedDate(page)).toBe("2023-09-06");
    await expect(part(page, "value", "month-year")).toHaveText(
      "September 2023"
    );
    // Only one day is a tab stop
    await expect(
      part(page, "value", "weeks").locator("[tabindex='0']")
    ).toHaveCount(1);
  });

  test("Home and End move to the month's ends, Page Up and Down a month, with Shift a year", async ({
    page,
  }) => {
    await open(page, "value");
    await page.keyboard.press("End");
    expect(await focusedDate(page)).toBe("2023-08-31");
    await page.keyboard.press("Home");
    expect(await focusedDate(page)).toBe("2023-08-01");
    await page.keyboard.press("PageDown");
    expect(await focusedDate(page)).toBe("2023-09-01");
    await page.keyboard.press("PageUp");
    await page.keyboard.press("PageUp");
    expect(await focusedDate(page)).toBe("2023-07-01");
    await page.keyboard.press("Shift+PageDown");
    expect(await focusedDate(page)).toBe("2024-07-01");
    await expect(part(page, "value", "month-year")).toHaveText("July 2024");
    await page.keyboard.press("Shift+PageUp");
    expect(await focusedDate(page)).toBe("2023-07-01");
  });

  test("the month buttons move a month, keeping focus", async ({ page }) => {
    await open(page, "value");
    await press(page, part(page, "value", "next"));
    await expect(part(page, "value", "month-year")).toHaveText(
      "September 2023"
    );
    await expect(part(page, "value", "next")).toBeFocused();
    await press(page, part(page, "value", "previous"));
    await press(page, part(page, "value", "previous"));
    await expect(part(page, "value", "month-year")).toHaveText("July 2023");
    // The day that takes focus is the same day of the shown month
    await expect(day(page, "value", "2023-07-17")).toHaveAttribute(
      "tabindex",
      "0"
    );
    await expect(part(page, "value", "previous")).toHaveAccessibleName(
      "Change to previous month"
    );
    await expect(part(page, "value", "previous")).toHaveAttribute(
      "aria-keyshortcuts",
      "PageUp"
    );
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
          '#date-picker-value [data-ac-date-picker-modal-part="next"]'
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

  test("with reduced motion, a new month shows at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "value");
    await part(page, "value", "next").click();
    expect(
      await part(page, "value", "weeks").evaluate(
        (el) => el.getAnimations().length
      )
    ).toBe(0);
  });
});

test.describe("DatePickerModal: the allowed range", () => {
  test("disables the days outside it, which can't be picked", async ({
    page,
  }) => {
    await open(page, "range");
    const before = day(page, "range", "2023-08-09");
    await expect(before).toHaveAttribute("aria-disabled", "true");
    expect(Number(await css(before, "opacity"))).toBeCloseTo(0.38);
    // Forced, as Playwright waits for an aria-disabled element to be enabled
    await before.click({ force: true });
    await expect(part(page, "range", "headline")).toHaveText("Aug 17, 2023");
    await expect(day(page, "range", "2023-08-10")).not.toHaveAttribute(
      "aria-disabled"
    );
  });

  test("turns the month buttons off at its ends", async ({ page }) => {
    await open(page, "range");
    await expect(part(page, "range", "previous")).toBeDisabled();
    await press(page, part(page, "range", "next"));
    await expect(part(page, "range", "month-year")).toHaveText(
      "September 2023"
    );
    await expect(part(page, "range", "next")).toBeDisabled();
    // Focus moves to the other month button, rather than being lost
    await expect(part(page, "range", "previous")).toBeFocused();
  });

  test("keeps the keys inside it", async ({ page }) => {
    await open(page, "range");
    await page.keyboard.press("Home");
    expect(await focusedDate(page)).toBe("2023-08-10");
    await page.keyboard.press("Shift+PageDown");
    expect(await focusedDate(page)).toBe("2023-09-20");
  });

  test("the keys move from the day with focus, also a disabled one a click focused", async ({
    page,
  }) => {
    await open(page, "range");
    // A click focuses a button in Chromium and Firefox, but not WebKit, so focus it directly
    await day(page, "range", "2023-08-09").focus();
    await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-08-10");
  });

  test("with today outside it, opens on its nearest end", async ({ page }) => {
    await open(page, "years");
    expect(await focusedDate(page)).toBe("2023-11-15");
    await expect(part(page, "years", "month-year")).toHaveText("November 2023");
  });

  test("across two years, the year view offers both, and a year keeps the day within it", async ({
    page,
  }) => {
    await open(page, "years");
    await press(page, part(page, "years", "year-button"));
    await expect(part(page, "years", "years").getByRole("option")).toHaveText([
      "2023",
      "2024",
    ]);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    // November 15, 2024 is after the range, so its last day takes focus
    expect(await focusedDate(page)).toBe("2024-02-10");
    await expect(part(page, "years", "next")).toBeDisabled();
    await page.keyboard.press("Enter");
    expect(await returnValue(page, "years")).toBe("2024-02-10");
  });

  test("offers only its years", async ({ page }) => {
    await open(page, "range");
    await part(page, "range", "year-button").click();
    await expect(part(page, "range", "years").getByRole("option")).toHaveText([
      "2023",
    ]);
  });
});

test.describe("DatePickerModal: the year view", () => {
  test("the menu button opens it in the grid's place, the year shown selected and focused", async ({
    page,
  }) => {
    await open(page, "value");
    const button = part(page, "value", "year-button");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const years = part(page, "value", "years");
    await expect(years).toBeVisible();
    await expect(years).toHaveAttribute("role", "listbox");
    await expect(years.getByRole("option")).toHaveCount(201);
    await expect(years.getByRole("option").first()).toHaveText("1900");
    await expect(year(page, "value", 2023)).toBeFocused();
    await expect(year(page, "value", 2023)).toHaveAttribute(
      "aria-selected",
      "true"
    );
    // The month buttons go while it's open
    await expect(part(page, "value", "previous")).toBeHidden();
    // M3's Specs: 72 by 36px years, the one shown in primary, on-primary
    const pill = await box(year(page, "value", 2024));
    expect([pill.width, pill.height]).toEqual([72, 36]);
    // in a 48px tall target
    expect(
      await year(page, "value", 2024).evaluate(
        (el) => getComputedStyle(el, "::after").height
      )
    ).toBe("48px");
    expect(await css(year(page, "value", 2023), "background-color")).toBe(
      await resolvedColor(page, "var(--theme-color-primary)")
    );
    expect(await css(year(page, "value", 2023), "color")).toBe(
      await resolvedColor(page, "var(--theme-color-on-primary)")
    );
    expect(await css(year(page, "value", 2024), "color")).toBe(
      await resolvedColor(page, "var(--theme-color-on-surface-variant)")
    );
    await settled(page);
  });

  test("the arrow keys move through the years; Enter picks one, back on the same month and day", async ({
    page,
  }) => {
    await open(page, "value");
    await part(page, "value", "year-button").click();
    await page.keyboard.press("ArrowDown");
    await expect(year(page, "value", 2026)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(year(page, "value", 2025)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(part(page, "value", "years")).toBeHidden();
    await expect(part(page, "value", "month-year")).toHaveText("August 2025");
    expect(await focusedDate(page)).toBe("2025-08-17");
    await expect(part(page, "value", "year-button")).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  test("the grid it covers leaves the tab order: Tab goes from the year to Cancel", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "year-button"));
    await expect(year(page, "value", 2023)).toBeFocused();
    expect(
      await part(page, "value", "grid").evaluate(
        (el) => (el as HTMLElement).inert
      )
    ).toBe(true);
    await page.keyboard.press("Tab");
    await expect(part(page, "value", "cancel")).toBeFocused();
    await page.keyboard.press("Enter");
    await open(page, "value");
    expect(
      await part(page, "value", "grid").evaluate(
        (el) => (el as HTMLElement).inert
      )
    ).toBe(false);
  });

  test("Shift+Y in the grid opens it", async ({ page }) => {
    await open(page, "value");
    await page.keyboard.press("Shift+Y");
    await expect(part(page, "value", "years")).toBeVisible();
    await expect(year(page, "value", 2023)).toBeFocused();
  });
});

test.describe("DatePickerModal: locale", () => {
  test("follows its page's language: names, numbers and the first day of the week", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(part(page, "locale", "month-year")).toHaveText("août 2023");
    await expect(part(page, "locale", "headline")).toHaveText("17 août 2023");
    const headers = part(page, "locale", "weekdays").locator("th");
    await expect(headers.first()).toHaveAccessibleName("lundi");
    await expect(headers.first()).toHaveText("L");
    // August 1, 2023 was a Tuesday, the second day of a French week
    await expect(
      part(page, "locale", "weeks").locator("tr").first().locator("td").nth(1)
    ).toHaveText("1");
    await expect(day(page, "locale", "2023-08-17")).toHaveAccessibleName(
      "jeudi 17 août 2023"
    );
    await expect(dialog(page, "locale")).toHaveAccessibleName(
      "Sélectionner une date"
    );
    await expect(part(page, "locale", "cancel")).toHaveText("Annuler");
  });

  test("its words are its page's language's, from its translation, though built in English", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(part(page, "locale", "previous")).toHaveAccessibleName(
      "Passer au mois précédent"
    );
    const toInput = part(page, "locale", "to-input");
    await expect(toInput).toHaveAccessibleName(
      "Passer au mode de saisie Texte"
    );
    await expect(toInput.locator("[data-ac-tooltip]")).toHaveText(
      "Passer au mode de saisie Texte"
    );
    await expect(part(page, "locale", "confirm")).toHaveText("OK");
    await press(page, toInput);
    await expect(part(page, "locale", "supporting-text")).toHaveText(
      "Saisir une date"
    );
    await expect(part(page, "locale", "field")).toHaveAccessibleName("Date");
    await expect(part(page, "locale", "to-calendar")).toHaveAccessibleName(
      "Passer au mode de saisie Agenda"
    );
  });
});

test.describe("DatePickerModal: right to left", () => {
  test("mirrors its layout and the left and right arrow keys", async ({
    page,
  }) => {
    await open(page, "rtl");
    // The supporting text 24px from the right
    const supporting = part(page, "rtl", "supporting-text");
    expect(await css(supporting, "padding-right")).toBe("24px");
    expect(await css(supporting, "text-align")).toBe("start");
    expect(await css(supporting, "direction")).toBe("rtl");
    // The week runs from the right
    const first = await box(
      part(page, "rtl", "weekdays").locator("th").first()
    );
    const last = await box(part(page, "rtl", "weekdays").locator("th").last());
    expect(first.x).toBeGreaterThan(last.x);
    // The month buttons' chevrons point the way they move
    expect(
      await part(page, "rtl", "previous")
        .locator("svg")
        .evaluate((el) => getComputedStyle(el).scale)
    ).toBe("-1 1");
    await page.keyboard.press("ArrowLeft");
    expect(await focusedDate(page)).toBe("2023-08-18");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-08-16");
  });
});

test.describe("DatePickerModal: the date input", () => {
  test("OK with a date typed that can't be picked says why, rather than closing", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("08/01/2023");
    await press(page, part(page, "input", "confirm"));
    expect(await isOpen(dialog(page, "input"))).toBe(true);
    await expect(part(page, "input", "helper")).toHaveText(
      "Date not allowed: Aug 1, 2023"
    );
    await expect(part(page, "input", "field")).toBeFocused();
  });

  test("its colors, in light and dark: the outline, the label and the error", async ({
    page,
  }) => {
    await open(page, "input");
    const input = part(page, "input", "field");
    const textField = input.locator(
      "xpath=ancestor::*[@data-ac-text-field][1]"
    );
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      // Focused: the caret and the label in primary
      expect(await css(input, "caret-color")).toBe(await color("primary"));
      expect(await css(input, "color")).toBe(await color("on-surface"));
      expect(await css(part(page, "input", "to-calendar"), "color")).toBe(
        await color("on-surface-variant")
      );
      await expect(textField).toBeVisible();
    }
  });

  test("right to left, the toggle ends the headline on the left and the field runs from the right", async ({
    page,
  }) => {
    await open(page, "rtl");
    await press(page, part(page, "rtl", "to-input"));
    const toggle = await box(part(page, "rtl", "to-calendar"));
    const headline = await box(part(page, "rtl", "headline"));
    expect(toggle.x).toBeLessThan(headline.x);
    expect(await css(part(page, "rtl", "field"), "direction")).toBe("rtl");
  });

  test("with reduced motion, switching modes doesn't animate", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    expect(
      await dialog(page, "value").evaluate(
        (el) => el.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
  });

  const field = (page: Page, caseId: CaseId) => part(page, caseId, "field");
  const error = (page: Page, caseId: CaseId) => part(page, caseId, "helper");

  test("the edit icon switches to an outlined text field with the locale's pattern as its hint, keeping the date", async ({
    page,
  }) => {
    await open(page, "value");
    const toInput = part(page, "value", "to-input");
    await expect(toInput).toHaveAccessibleName("Switch to text input mode");
    await press(page, toInput);
    await expect(part(page, "value", "calendar")).toBeHidden();
    await expect(field(page, "value")).toBeFocused();
    // Its name says what it's for and its pattern, as Compose's
    await expect(field(page, "value")).toHaveAccessibleName("Date");
    // M3's Accessibility page: the helper text, its supporting text, gives the pattern and
    // describes the field
    await expect(error(page, "value")).toHaveText("MM/DD/YYYY");
    await expect(field(page, "value")).toHaveAccessibleDescription(
      "MM/DD/YYYY"
    );
    await expect(field(page, "value")).toHaveValue("08/17/2023");
    await expect(field(page, "value")).toHaveAttribute(
      "placeholder",
      "MM/DD/YYYY"
    );
    await expect(part(page, "value", "supporting-text")).toHaveText(
      "Enter date"
    );
    await expect(dialog(page, "value")).toHaveAccessibleName("Enter date");
    await expect(part(page, "value", "to-calendar")).toHaveAccessibleName(
      "Switch to calendar input mode"
    );
  });

  test("a date typed is picked, shown in the headline and kept back in the calendar", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await field(page, "value").fill("9-3-2023");
    await expect(part(page, "value", "headline")).toHaveText("Sep 3, 2023");
    await page.keyboard.press("Enter");
    // Formatted to the pattern after Enter, not while typing
    await expect(field(page, "value")).toHaveValue("09/03/2023");
    await press(page, part(page, "value", "to-calendar"));
    await expect(part(page, "value", "grid")).toBeVisible();
    expect(await focusedDate(page)).toBe("2023-09-03");
    await expect(part(page, "value", "month-year")).toHaveText(
      "September 2023"
    );
  });

  test("confirming closes with the date typed as its returnValue", async ({
    page,
  }) => {
    await open(page, "input");
    await expect(field(page, "input")).toBeFocused();
    await page.keyboard.type("08/15/2023");
    await press(page, part(page, "input", "confirm"));
    expect(await returnValue(page, "input")).toBe("2023-08-15");
    // It reopens in the date input, with the date confirmed
    await open(page, "input");
    await expect(field(page, "input")).toHaveValue("08/15/2023");
  });

  test("a date that doesn't match the pattern, or isn't allowed, is an error in the supporting text", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("15/08/2023");
    await page.keyboard.press("Enter");
    await expect(field(page, "input")).toHaveAttribute("aria-invalid", "true");
    await expect(error(page, "input")).toHaveText(
      "Date does not match expected pattern: MM/DD/YYYY"
    );
    await expect(field(page, "input")).toHaveAccessibleDescription(
      "Date does not match expected pattern: MM/DD/YYYY"
    );
    expect(await css(field(page, "input"), "caret-color")).toBe(
      await resolvedColor(page, "var(--theme-color-error)")
    );
    await field(page, "input").fill("08/01/2023");
    await page.keyboard.press("Enter");
    await expect(error(page, "input")).toHaveText(
      "Date not allowed: Aug 1, 2023"
    );
    await expect(part(page, "input", "headline")).toHaveText("Selected date");
    // Put right, the error goes as it's typed
    await field(page, "input").fill("08/11/2023");
    await expect(field(page, "input")).not.toHaveAttribute("aria-invalid");
    await expect(error(page, "input")).toHaveText("MM/DD/YYYY");
  });

  test("no error while typing, before Enter or leaving the field", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("08/1");
    await expect(field(page, "input")).not.toHaveAttribute("aria-invalid");
    await page.keyboard.press("Tab");
    await expect(field(page, "input")).toHaveAttribute("aria-invalid", "true");
  });

  test("cancelling puts back the mode it opens in and the date confirmed last", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await field(page, "value").fill("09/03/2023");
    await page.keyboard.press("Escape");
    await open(page, "value");
    await expect(part(page, "value", "grid")).toBeVisible();
    expect(await focusedDate(page)).toBe("2023-08-17");
  });

  test("closed from the input and opened again straight away, it's back in the calendar, focused", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await field(page, "value").fill("09/03/2023");
    await closeAndReopen(part(page, "value", "cancel"));
    expect(await focusedDate(page)).toBe("2023-08-17");

    await press(page, part(page, "value", "to-input"));
    await field(page, "value").fill("09/03/2023");
    await closeAndReopen(part(page, "value", "confirm"));
    expect(await focusedDate(page)).toBe("2023-09-03");
  });

  test("cancelling with a date half typed shows no error as it fades out", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("08/1");
    await page.keyboard.press("Escape");
    await expect(dialog(page, "input")).toBeHidden();
    await expect(field(page, "input")).not.toHaveAttribute("aria-invalid");
  });

  test("in French, the hint and the date are day first", async ({ page }) => {
    await open(page, "locale");
    await press(page, part(page, "locale", "to-input"));
    await expect(field(page, "locale")).toHaveValue("17/08/2023");
    await expect(field(page, "locale")).toHaveAttribute(
      "placeholder",
      "DD/MM/YYYY"
    );
  });

  test("the toggle is a 48px target with the focus ring, in on-surface-variant", async ({
    page,
  }) => {
    await open(page, "value");
    const toggle = part(page, "value", "to-input");
    await toggle.focus();
    await expectFocusRing(toggle);
    expect(await css(toggle, "color")).toBe(
      await resolvedColor(page, "var(--theme-color-on-surface-variant)")
    );
    // M3's 48px target, around its 40px icon button
    const target = await toggle.evaluate((el) => {
      const style = getComputedStyle(el, "::after");
      return Math.max(
        el.getBoundingClientRect().width,
        parseFloat(style.width) || 0
      );
    });
    expect(target).toBeGreaterThanOrEqual(48);
  });
});

test.describe("DatePickerModal: a Canadian browser on a page in English", () => {
  test.use({ locale: "en-CA" });

  test("takes the browser's region: dates are written as Canada does", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await expect(part(page, "value", "field")).toHaveAttribute(
      "placeholder",
      "YYYY-MM-DD"
    );
    await expect(part(page, "value", "field")).toHaveValue("2023-08-17");
  });

  test("a section in French stays French, as the browser has no French", async ({
    page,
  }) => {
    await open(page, "locale");
    await press(page, part(page, "locale", "to-input"));
    await expect(part(page, "locale", "field")).toHaveAttribute(
      "placeholder",
      "DD/MM/YYYY"
    );
  });
});
