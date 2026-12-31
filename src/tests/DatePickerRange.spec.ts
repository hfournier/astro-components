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

// Each case on /tests/date-picker-range is a Section with data-testid="date-picker-range-<caseId>"
// holding a button that opens one DatePickerRange: default (nothing picked), value (August 17 to
// September 5, 2023 picked), allowed (nothing picked, November 15, 2023 to February 10, 2024
// allowed), input (opening in the date input, nothing picked, August 10 to September 20, 2023
// allowed), locale (in French, August 17 to 24 picked) and rtl (in Hebrew, right to left, August
// 17 to 24 picked). The clock is fixed at August 20, 2023, a Sunday.
//
// Only default lists every month from 1900 to 2100, once it's opened; value, locale and rtl allow
// 2023 alone. Each full list adds about 7,000 elements to the page, and four of them made each axe
// scan with a dialog open take over 20 seconds, when lists were built as the page loaded.
type CaseId = "default" | "value" | "allowed" | "input" | "locale" | "rtl";

const TODAY = new Date("2023-08-20T10:00:00");

const section = (page: Page, caseId: CaseId) =>
  page.getByTestId(`date-picker-range-${caseId}`);
const opener = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("[command=show-modal]");
const dialog = (page: Page, caseId: CaseId) =>
  section(page, caseId).locator("dialog");
const part = (page: Page, caseId: CaseId, name: string) =>
  dialog(page, caseId).locator(`[data-ac-date-picker-range-part="${name}"]`);
const visiblePart = (page: Page, caseId: CaseId, name: string) =>
  part(page, caseId, name).filter({ visible: true });
const field = (page: Page, caseId: CaseId, which: "start" | "end") =>
  part(page, caseId, `${which}-field`);
const day = (page: Page, caseId: CaseId, iso: string) =>
  dialog(page, caseId).locator(`[data-ac-date-picker-range-date="${iso}"]`);
const cell = (page: Page, caseId: CaseId, iso: string) =>
  day(page, caseId, iso).locator("..");
const focusedDate = (page: Page) =>
  page.evaluate(
    () => (document.activeElement as HTMLElement).dataset.acDatePickerRangeDate
  );
const returnValue = (page: Page, caseId: CaseId) =>
  dialog(page, caseId).evaluate((el) => (el as HTMLDialogElement).returnValue);
const isOpen = (target: Locator) =>
  target.evaluate((el) => (el as HTMLDialogElement).open);
const press = async (page: Page, button: Locator) => {
  await button.focus();
  await page.keyboard.press("Enter");
};
// Opened from the keyboard, as WebKit doesn't focus a button that's clicked
const open = async (page: Page, caseId: CaseId) => {
  await opener(page, caseId).focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page, caseId)).toBeVisible();
  await settled(page);
};
const headline = (page: Page, caseId: CaseId) =>
  part(page, caseId, "headline").evaluate((el) =>
    el.textContent!.replace(/\s/g, " ")
  );
// How far a month is from the top of the list, in px
const distanceFromTop = async (page: Page, caseId: CaseId, month: string) => {
  const list = await box(part(page, caseId, "months"));
  const section = await box(
    dialog(page, caseId).locator(`[data-ac-date-picker-range-month="${month}"]`)
  );
  return Math.abs(section.y - list.y);
};
// The band behind a cell, its ::before, as [left, right] from the cell's left edge
const band = (target: Locator) =>
  target.evaluate((el) => {
    const style = getComputedStyle(el, "::before");
    return {
      opacity: style.opacity,
      color: style.backgroundColor,
      left: parseFloat(style.left),
      right: parseFloat(style.right),
      height: parseFloat(style.height),
    };
  });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto("/tests/date-picker-range");
});

test.describe("DatePickerRange: opening and closing", () => {
  test("opens as a modal dialog named by its supporting text, the range's start focused", async ({
    page,
  }) => {
    await open(page, "value");
    await expect(dialog(page, "value")).toHaveAccessibleName("Select dates");
    expect(
      await dialog(page, "value").evaluate((el) => el.matches(":modal"))
    ).toBe(true);
    expect(await focusedDate(page)).toBe("2023-08-17");
    expect(await distanceFromTop(page, "value", "2023-08")).toBeLessThan(2);
  });

  test("with nothing picked, opens on today, and the headline asks for both dates", async ({
    page,
  }) => {
    await open(page, "default");
    expect(await focusedDate(page)).toBe("2023-08-20");
    // Its month is at the top, also of a list with no limits, which starts in 1900
    await expect(part(page, "default", "subhead").first()).toHaveText(
      "January 1900"
    );
    expect(await distanceFromTop(page, "default", "2023-08")).toBeLessThan(2);
    expect(await headline(page, "default")).toBe("Start date – End date");
    await expect(visiblePart(page, "default", "confirm")).toBeDisabled();
  });

  test("saving closes it with the range as its returnValue, and it reopens on it", async ({
    page,
  }) => {
    await open(page, "default");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await press(page, visiblePart(page, "default", "confirm"));
    expect(await isOpen(dialog(page, "default"))).toBe(false);
    expect(await returnValue(page, "default")).toBe("2023-08-20/2023-08-22");
    await expect(opener(page, "default")).toBeFocused();
    await open(page, "default");
    expect(await focusedDate(page)).toBe("2023-08-20");
    expect(await headline(page, "default")).toBe("Aug 20 – 22, 2023");
  });

  test("cancelling, with Escape or its button, puts the last range saved back", async ({
    page,
  }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-25").click();
    await page.keyboard.press("Escape");
    expect(await isOpen(dialog(page, "value"))).toBe(false);
    expect(await returnValue(page, "value")).toBe("");
    await open(page, "value");
    expect(await headline(page, "value")).toBe("Aug 17 – Sep 5, 2023");
  });

  test("closed and opened again straight away, it opens on the last range saved, its start focused", async ({
    page,
  }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-25").click();
    await closeAndReopen(visiblePart(page, "value", "cancel"));
    expect(await focusedDate(page)).toBe("2023-08-17");
    expect(await headline(page, "value")).toBe("Aug 17 – Sep 5, 2023");

    await day(page, "value", "2023-08-22").click();
    await day(page, "value", "2023-08-24").click();
    await closeAndReopen(visiblePart(page, "value", "confirm"));
    expect(await focusedDate(page)).toBe("2023-08-22");
    expect(await headline(page, "value")).toBe("Aug 22 – 24, 2023");
  });

  test("closing leaves the range shown as it fades out", async ({ page }) => {
    await open(page, "value");
    await day(page, "value", "2023-08-25").click();
    await visiblePart(page, "value", "cancel").click();
    await expect(dialog(page, "value")).toBeHidden();
    // Nothing snapped back while the dialog faded
    expect(await headline(page, "value")).toBe("Aug 25, 2023 – End date");
  });
});

test.describe("DatePickerRange: picking a range", () => {
  test("the first day starts it, a later one ends it, an earlier one starts it again", async ({
    page,
  }) => {
    await open(page, "default");
    await day(page, "default", "2023-08-22").click();
    expect(await headline(page, "default")).toBe("Aug 22, 2023 – End date");
    await expect(visiblePart(page, "default", "confirm")).toBeDisabled();
    await day(page, "default", "2023-08-10").click();
    expect(await headline(page, "default")).toBe("Aug 10, 2023 – End date");
    await day(page, "default", "2023-08-28").click();
    expect(await headline(page, "default")).toBe("Aug 10 – 28, 2023");
    await expect(visiblePart(page, "default", "confirm")).toBeEnabled();
  });

  test("as it opens, the range picked describes the dialog", async ({
    page,
  }) => {
    await open(page, "value");
    await expect(dialog(page, "value")).toHaveAccessibleDescription(
      "Start date: Thursday, August 17, 2023, End date: Tuesday, September 5, 2023"
    );
  });

  test("the range is heard: its ends in the status, and in their days' names", async ({
    page,
  }) => {
    await open(page, "value");
    await expect(part(page, "value", "status")).toHaveText(
      "Start date: Thursday, August 17, 2023, End date: Tuesday, September 5, 2023"
    );
    await expect(day(page, "value", "2023-08-17")).toHaveAccessibleName(
      "Start date, Thursday, August 17, 2023"
    );
    await expect(day(page, "value", "2023-09-05")).toHaveAccessibleName(
      "End date, Tuesday, September 5, 2023"
    );
    await expect(day(page, "value", "2023-08-20")).toHaveAccessibleName(
      "Sunday, August 20, 2023"
    );
    for (const iso of ["2023-08-17", "2023-08-31", "2023-09-01", "2023-09-05"])
      await expect(cell(page, "value", iso)).toHaveAttribute(
        "aria-selected",
        "true"
      );
    await expect(cell(page, "value", "2023-09-06")).toHaveAttribute(
      "aria-selected",
      "false"
    );
  });

  test("the ends are filled in primary, and the band in secondary-container runs across weeks and months", async ({
    page,
  }) => {
    await open(page, "value");
    const primary = await resolvedColor(page, "var(--theme-color-primary)");
    const container = await resolvedColor(
      page,
      "var(--theme-color-secondary-container)"
    );
    const start = day(page, "value", "2023-08-17");
    expect(
      await start.evaluate((el) => getComputedStyle(el).backgroundColor)
    ).toBe(primary);
    // The start's band runs from its middle to the cell's end; the end's from the cell's start
    // to its middle; the days between, across the whole cell, to the grid's sides
    const width = (await box(cell(page, "value", "2023-08-17"))).width;
    const startBand = await band(cell(page, "value", "2023-08-17"));
    expect(startBand.opacity).toBe("1");
    expect(startBand.color).toBe(container);
    expect(startBand.height).toBe(40);
    expect(startBand.left).toBeCloseTo(width / 2, 0);
    expect(startBand.right).toBe(0);
    const endBand = await band(cell(page, "value", "2023-09-05"));
    expect(endBand.left).toBe(0);
    expect(endBand.right).toBeCloseTo(width / 2, 0);
    for (const iso of ["2023-08-19", "2023-08-31", "2023-09-01"]) {
      const middle = await band(cell(page, "value", iso));
      expect(middle).toMatchObject({ opacity: "1", left: 0, right: 0 });
    }
    // Outside the range, no band
    expect((await band(cell(page, "value", "2023-09-06"))).opacity).toBe("0");
  });

  test("a range of one day is a single circle, with no band", async ({
    page,
  }) => {
    await open(page, "default");
    await day(page, "default", "2023-08-22").click();
    await day(page, "default", "2023-08-22").click();
    expect(await headline(page, "default")).toBe("Aug 22, 2023");
    expect((await band(cell(page, "default", "2023-08-22"))).opacity).toBe("0");
  });

  test("today is outlined in primary, also in the band, as only the ends are selected", async ({
    page,
  }) => {
    await open(page, "default");
    const primary = await resolvedColor(page, "var(--theme-color-primary)");
    const today = day(page, "default", "2023-08-20");
    await expect(today).toHaveAttribute("aria-current", "date");
    expect(await today.evaluate((el) => getComputedStyle(el).borderColor)).toBe(
      primary
    );
    // August 20 is between August 17 and September 5
    await press(
      page,
      visiblePart(page, "default", "close").or(
        visiblePart(page, "default", "cancel")
      )
    );
    await open(page, "value");
    expect(await css(day(page, "value", "2023-08-20"), "border-color")).toBe(
      primary
    );
  });
});

test.describe("DatePickerRange: the list of months", () => {
  test("lists no months until it first opens, then keeps them", async ({
    page,
  }) => {
    const months = part(page, "default", "months").locator("> *");
    // Its script has run, as the weekdays are written
    await expect(
      part(page, "default", "weekdays").locator("span").first()
    ).toHaveText("S");
    await expect(months).toHaveCount(0);
    await open(page, "default");
    // January 1900 to December 2100
    await expect(months).toHaveCount(2412);
    await page.keyboard.press("Escape");
    await expect(dialog(page, "default")).toBeHidden();
    await open(page, "default");
    await expect(months).toHaveCount(2412);
    expect(await distanceFromTop(page, "default", "2023-08")).toBeLessThan(2);
  });

  test("first opened in the date input, the calendar it switches to is on today, its month at the top", async ({
    page,
  }) => {
    await open(page, "input");
    await expect(field(page, "input", "start")).toBeFocused();
    await press(page, part(page, "input", "to-calendar"));
    await settled(page);
    expect(await focusedDate(page)).toBe("2023-08-20");
    expect(await distanceFromTop(page, "input", "2023-08")).toBeLessThan(2);
  });

  test("opened before its script runs, it lists its months once it does", async ({
    page,
  }) => {
    let runScript = () => {};
    const held = new Promise<void>((resolve) => (runScript = resolve));
    await page.route(/DatePickerRange\.astro\?.*type=script/, async (route) => {
      await held;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await dialog(page, "value").evaluate((el) =>
      (el as HTMLDialogElement).showModal()
    );
    await expect(part(page, "value", "subhead")).toHaveCount(0);
    runScript();
    await expect(part(page, "value", "subhead")).toHaveCount(12);
    await expect(day(page, "value", "2023-08-17")).toBeAttached();
  });

  test("lists each allowed month under its subhead, across the new year", async ({
    page,
  }) => {
    await open(page, "allowed");
    await expect(part(page, "allowed", "subhead")).toHaveText([
      "November 2023",
      "December 2023",
      "January 2024",
      "February 2024",
    ]);
    // Each month's grid is named by its subhead
    await expect(
      dialog(page, "allowed").getByRole("grid", { name: "January 2024" })
    ).toBeAttached();
    // Opens on the first allowed day, as today is before them
    expect(await focusedDate(page)).toBe("2023-11-15");
    await expect(day(page, "allowed", "2023-11-14")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  test("the keys move from the day with focus, also a disabled one a click focused", async ({
    page,
  }) => {
    await open(page, "allowed");
    // A click focuses a button in Chromium and Firefox, but not WebKit, so focus it directly
    await day(page, "allowed", "2023-11-14").focus();
    await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-11-15");
  });

  test("a month takes only the rows its weeks need", async ({ page }) => {
    await open(page, "allowed");
    // February 2024 runs from a Thursday to a Thursday: five weeks
    for (let i = 0; i < 3; i++) await page.keyboard.press("PageDown");
    await expect(
      dialog(page, "allowed")
        .getByRole("grid", { name: "February 2024" })
        .locator("tr")
    ).toHaveCount(5);
  });

  test("the arrow keys move across months, scrolling the day into view, never past the allowed range", async ({
    page,
  }) => {
    await open(page, "allowed");
    for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowRight");
    expect(await focusedDate(page)).toBe("2023-12-01");
    await page.keyboard.press("PageDown");
    await page.keyboard.press("PageDown");
    await page.keyboard.press("PageDown");
    expect(await focusedDate(page)).toBe("2024-02-10");
    await expect(day(page, "allowed", "2024-02-10")).toBeInViewport();
    await page.keyboard.press("ArrowDown");
    expect(await focusedDate(page)).toBe("2024-02-10");
  });

  test("Tab leaves the days for the buttons, with one stop in them", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "value");
    await page.keyboard.press("Tab");
    await expect(visiblePart(page, "value", "cancel")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    expect(await focusedDate(page)).toBe("2023-08-17");
  });
});

test.describe("DatePickerRange: layout", () => {
  test("its header is M3's 128px, in a compact window and from medium up", async ({
    page,
  }) => {
    for (const width of [400, 900]) {
      await page.setViewportSize({ width, height: 800 });
      await page.reload();
      await open(page, "value");
      const panel = await box(dialog(page, "value").locator("> *"));
      const weekdays = await box(part(page, "value", "weekdays"));
      // The header, then the 1px divider, then the weekdays
      expect(weekdays.y - panel.y, String(width)).toBe(129);
    }
  });

  test("in a compact window, its colors in light and dark", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await open(page, "value");
    const panel = dialog(page, "value").locator("> *");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      expect(await css(panel, "background-color")).toBe(
        await color("surface-container-high")
      );
      expect(await css(part(page, "value", "headline"), "color")).toBe(
        await color("on-surface-variant")
      );
      expect(await css(visiblePart(page, "value", "close"), "color")).toBe(
        await color("on-surface")
      );
      expect(
        await css(day(page, "value", "2023-08-17"), "background-color")
      ).toBe(await color("primary"));
    }
  });

  test("with reduced motion, the band and the days change without a transition", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "value");
    const target = cell(page, "value", "2023-08-25");
    expect(
      await target.evaluate(
        (el) => getComputedStyle(el, "::before").transitionDuration
      )
    ).toBe("0s");
    expect(
      await css(day(page, "value", "2023-08-25"), "transition-duration")
    ).toBe("0s");
  });

  test("in a compact window it fills the window, with close and Save at its top", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await open(page, "value");
    const panel = await box(dialog(page, "value").locator("> *"));
    expect(panel).toMatchObject({ x: 0, y: 0, width: 400, height: 800 });
    await expect(visiblePart(page, "value", "close")).toHaveAccessibleName(
      "Cancel"
    );
    await expect(visiblePart(page, "value", "cancel")).toHaveCount(0);
    await expect(visiblePart(page, "value", "confirm")).toHaveCount(1);
    // The headline lines up 64px from the start, after the close button
    expect(
      await css(part(page, "value", "headline"), "padding-inline-start")
    ).toBe("64px");
  });

  test("from medium up it's a 360px dialog with Cancel and Save at its foot", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "value");
    const panel = await box(dialog(page, "value").locator("> *"));
    expect(panel.width).toBe(360);
    await expect(visiblePart(page, "value", "close")).toHaveCount(0);
    await expect(visiblePart(page, "value", "cancel")).toHaveText("Cancel");
    const save = await box(visiblePart(page, "value", "confirm"));
    expect(save.y).toBeGreaterThan(panel.y + panel.height - 60);
  });

  test("from medium up, 28px corners in surface-container-high at elevation 3, its colors in light and dark", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "value");
    const panel = dialog(page, "value").locator("> *");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      expect(await radii(panel)).toEqual(Array(4).fill("28px"));
      expect(await css(panel, "background-color")).toBe(
        await color("surface-container-high")
      );
      expect(await css(panel, "box-shadow")).toContain(
        await elevation(page, 3)
      );
      for (const name of ["supporting-text", "headline", "subhead"])
        expect(
          await css(part(page, "value", name).first(), "color"),
          name
        ).toBe(await color("on-surface-variant"));
      expect(await css(part(page, "value", "weekdays"), "color")).toBe(
        await color("on-surface")
      );
      // The ends in on-primary on primary, the days between in on-secondary-container on the band
      const start = day(page, "value", "2023-08-17");
      expect(await css(start, "background-color")).toBe(await color("primary"));
      expect(await css(start, "color")).toBe(await color("on-primary"));
      expect(await css(day(page, "value", "2023-08-25"), "color")).toBe(
        await color("on-secondary-container")
      );
      expect((await band(cell(page, "value", "2023-08-25"))).color).toBe(
        await color("secondary-container")
      );
    }
  });

  test("each day is a 48px target with a 40px circle, and shows the focus ring", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "value");
    const button = day(page, "value", "2023-08-17");
    const circle = await box(button);
    expect(circle).toMatchObject({ width: 40, height: 40 });
    const target = await button.evaluate((el) => {
      const style = getComputedStyle(el, "::after");
      return parseFloat(style.width);
    });
    expect(target).toBe(48);
    await expectFocusRing(button);
  });
});

test.describe("DatePickerRange: languages and direction", () => {
  test("in French, the week starts on Monday and dates are written in French", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(
      part(page, "locale", "weekdays").locator("span").first()
    ).toHaveAttribute("title", "lundi");
    expect(await headline(page, "locale")).toBe("17–24 août 2023");
    await expect(part(page, "locale", "subhead").first()).toHaveText(
      "janvier 2023"
    );
  });

  test("its words are its page's language's, from its translation, though built in English", async ({
    page,
  }) => {
    await open(page, "locale");
    await expect(dialog(page, "locale")).toHaveAccessibleName(
      "Sélectionner des dates"
    );
    await expect(visiblePart(page, "locale", "cancel")).toHaveText("Annuler");
    await expect(visiblePart(page, "locale", "confirm")).toHaveText(
      "Enregistrer"
    );
    await expect(part(page, "locale", "to-input")).toHaveAccessibleName(
      "Passer au mode de saisie Texte"
    );
    await press(page, part(page, "locale", "to-input"));
    await expect(part(page, "locale", "start-field")).toHaveAccessibleName(
      "Date de début"
    );
    await expect(part(page, "locale", "end-field")).toHaveAccessibleName(
      "Date de fin"
    );
  });

  test("in Hebrew, its words are Hebrew's", async ({ page }) => {
    await open(page, "rtl");
    await expect(dialog(page, "rtl")).toHaveAccessibleName("בחירת תאריכים");
    await expect(visiblePart(page, "rtl", "confirm")).toHaveText("שמירה");
  });

  test("right to left, the band runs from the start's middle to its left", async ({
    page,
  }) => {
    await open(page, "rtl");
    const width = (await box(cell(page, "rtl", "2023-08-17"))).width;
    const start = await band(cell(page, "rtl", "2023-08-17"));
    expect(start.left).toBe(0);
    expect(start.right).toBeCloseTo(width / 2, 0);
    // The 18th is to the 17th's left
    const [a, b] = await Promise.all([
      box(day(page, "rtl", "2023-08-17")),
      box(day(page, "rtl", "2023-08-18")),
    ]);
    expect(b.x).toBeLessThan(a.x);
    await page.keyboard.press("ArrowLeft");
    expect(await focusedDate(page)).toBe("2023-08-18");
  });
});

test.describe("DatePickerRange: the date input", () => {
  const error = (page: Page, caseId: CaseId, which: "start" | "end") =>
    part(page, caseId, `${which}-helper`);

  test("the edit icon switches to start and end fields, keeping the range", async ({
    page,
  }) => {
    await open(page, "value");
    const toInput = part(page, "value", "to-input");
    await expect(toInput).toHaveAccessibleName("Switch to text input mode");
    await press(page, toInput);
    await expect(part(page, "value", "calendar")).toBeHidden();
    await expect(field(page, "value", "start")).toBeFocused();
    await expect(field(page, "value", "start")).toHaveAccessibleName(
      "Start date"
    );
    await expect(field(page, "value", "end")).toHaveAccessibleName("End date");
    await expect(field(page, "value", "start")).toHaveValue("08/17/2023");
    await expect(field(page, "value", "end")).toHaveValue("09/05/2023");
    await expect(field(page, "value", "end")).toHaveAttribute(
      "placeholder",
      "MM/DD/YYYY"
    );
    await expect(dialog(page, "value")).toHaveAccessibleName("Enter dates");
  });

  test("the fields sit side by side, 8px apart, 24px from the sides", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "input");
    const panel = await box(dialog(page, "input").locator("> *"));
    const start = await box(
      field(page, "input", "start").locator(
        "xpath=ancestor::*[@data-ac-text-field][1]"
      )
    );
    const end = await box(
      field(page, "input", "end").locator(
        "xpath=ancestor::*[@data-ac-text-field][1]"
      )
    );
    expect(start.x - panel.x).toBe(24);
    expect(end.x - (start.x + start.width)).toBe(8);
    expect(panel.x + panel.width - (end.x + end.width)).toBe(24);
    expect(start.y).toBe(end.y);
    // In the date input, the dialog is only as tall as its content
    expect(panel.height).toBeLessThan(400);
  });

  test("a range typed is picked, shown in the headline, saved, and kept back in the calendar", async ({
    page,
  }) => {
    await open(page, "input");
    await expect(field(page, "input", "start")).toBeFocused();
    await page.keyboard.type("8/12/2023");
    await expect(visiblePart(page, "input", "confirm")).toBeDisabled();
    await page.keyboard.press("Tab");
    await expect(field(page, "input", "start")).toHaveValue("08/12/2023");
    await expect(field(page, "input", "end")).toBeFocused();
    await page.keyboard.type("8.20.2023");
    expect(await headline(page, "input")).toBe("Aug 12 – 20, 2023");
    await expect(visiblePart(page, "input", "confirm")).toBeEnabled();
    await press(page, part(page, "input", "to-calendar"));
    expect(await focusedDate(page)).toBe("2023-08-12");
    await expect(cell(page, "input", "2023-08-15")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await press(page, visiblePart(page, "input", "confirm"));
    expect(await returnValue(page, "input")).toBe("2023-08-12/2023-08-20");
  });

  test("a start after the end is an error, as is a date not allowed or not matching the pattern", async ({
    page,
  }) => {
    await open(page, "input");
    await field(page, "input", "end").fill("08/15/2023");
    await field(page, "input", "start").fill("08/18/2023");
    await page.keyboard.press("Enter");
    await expect(field(page, "input", "start")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    await expect(error(page, "input", "start")).toHaveText(
      "Invalid date range input"
    );
    await expect(visiblePart(page, "input", "confirm")).toBeDisabled();
    // Put right, the error goes
    await field(page, "input", "start").fill("08/11/2023");
    await expect(error(page, "input", "start")).toHaveText("MM/DD/YYYY");
    await field(page, "input", "end").fill("10/01/2023");
    await page.keyboard.press("Enter");
    await expect(error(page, "input", "end")).toHaveText(
      "Date not allowed: Oct 1, 2023"
    );
    await field(page, "input", "end").fill("2023/31/12");
    await page.keyboard.press("Enter");
    await expect(error(page, "input", "end")).toHaveText(
      "Date does not match expected pattern: MM/DD/YYYY"
    );
  });

  test("an end typed before the start is the end's error, and the start keeps its date", async ({
    page,
  }) => {
    await open(page, "input");
    await field(page, "input", "start").fill("08/20/2023");
    await field(page, "input", "end").fill("08/12/2023");
    await page.keyboard.press("Enter");
    await expect(error(page, "input", "end")).toHaveText(
      "Invalid date range input"
    );
    await expect(field(page, "input", "start")).not.toHaveAttribute(
      "aria-invalid"
    );
    expect(await headline(page, "input")).toBe("Aug 20, 2023 – End date");
  });

  test("its fields' colors, in light and dark, and the toggle's 48px target", async ({
    page,
  }) => {
    await open(page, "input");
    const input = field(page, "input", "start");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await settled(page);
      const color = (token: string) =>
        resolvedColor(page, `var(--theme-color-${token})`);
      expect(await css(input, "caret-color")).toBe(await color("primary"));
      expect(await css(input, "color")).toBe(await color("on-surface"));
      expect(await css(error(page, "input", "end"), "color")).toBe(
        await color("on-surface-variant")
      );
      expect(await css(part(page, "input", "to-calendar"), "color")).toBe(
        await color("on-surface-variant")
      );
    }
    const toggle = part(page, "input", "to-calendar");
    const target = await toggle.evaluate((el) =>
      Math.max(
        el.getBoundingClientRect().width,
        parseFloat(getComputedStyle(el, "::after").width) || 0
      )
    );
    expect(target).toBeGreaterThanOrEqual(48);
    await toggle.focus();
    await expectFocusRing(toggle);
  });

  test("right to left, the start field is on the right", async ({ page }) => {
    await open(page, "rtl");
    await press(page, part(page, "rtl", "to-input"));
    const start = await box(field(page, "rtl", "start"));
    const end = await box(field(page, "rtl", "end"));
    expect(start.x).toBeGreaterThan(end.x);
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

  test("cancelling puts back the mode it opens in and the range saved last", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await field(page, "value", "end").fill("09/10/2023");
    await page.keyboard.press("Escape");
    await open(page, "value");
    await expect(part(page, "value", "months")).toBeVisible();
    expect(await headline(page, "value")).toBe("Aug 17 – Sep 5, 2023");
  });

  test("closed from the input and opened again straight away, it's back in the calendar, focused", async ({
    page,
  }) => {
    await open(page, "value");
    await press(page, part(page, "value", "to-input"));
    await field(page, "value", "end").fill("09/10/2023");
    await closeAndReopen(visiblePart(page, "value", "cancel"));
    expect(await focusedDate(page)).toBe("2023-08-17");
    expect(await headline(page, "value")).toBe("Aug 17 – Sep 5, 2023");

    await press(page, part(page, "value", "to-input"));
    await field(page, "value", "start").fill("08/22/2023");
    await closeAndReopen(visiblePart(page, "value", "confirm"));
    expect(await focusedDate(page)).toBe("2023-08-22");
    expect(await headline(page, "value")).toBe("Aug 22 – Sep 5, 2023");
  });

  test("cancelling with a date half typed shows no error as it fades out", async ({
    page,
  }) => {
    await open(page, "input");
    await page.keyboard.type("08/1");
    await page.keyboard.press("Escape");
    await expect(dialog(page, "input")).toBeHidden();
    await expect(field(page, "input", "start")).not.toHaveAttribute(
      "aria-invalid"
    );
  });

  test("its header is still 128px, the toggle at the headline's end", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await open(page, "value");
    const panel = await box(dialog(page, "value").locator("> *"));
    const toggle = await box(part(page, "value", "to-input"));
    const headlineBox = await box(part(page, "value", "headline"));
    expect(toggle.x + toggle.width).toBeGreaterThan(
      headlineBox.x + headlineBox.width
    );
    expect(panel.y + 128).toBeGreaterThanOrEqual(toggle.y + toggle.height);
  });
});
