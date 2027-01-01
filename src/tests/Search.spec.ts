import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import {
  box,
  css,
  expectSelectionHighlight,
  radii,
  resolvedColor,
  settled,
} from "./support/helpers";

// Each case on /tests/search is a Section with data-testid="search-<caseId>" holding one Search:
// contained ("Search messages", a trailing mic button, its view a segmented List of recent
// searches and a List of contacts), divided ("Search files", two trailing icon buttons), navigation
// (a leading menu button and an avatar image, starting with "invoice"), avatar-button (a mic button
// and an avatar link), filter (fruit filtered by what's typed, by the page's own script) and rtl
// (right to left, in Arabic).
type SearchCaseId =
  "contained" | "divided" | "navigation" | "avatar-button" | "filter" | "rtl";

const searchCase = (page: Page, caseId: SearchCaseId) =>
  page.getByTestId(`search-${caseId}`);
const part = (page: Page, caseId: SearchCaseId, name: string) =>
  searchCase(page, caseId).locator(`[data-ac-search-part="${name}"]`);
const bar = (page: Page, caseId: SearchCaseId) => part(page, caseId, "bar");
const barInput = (page: Page, caseId: SearchCaseId) =>
  part(page, caseId, "bar-input");
const view = (page: Page, caseId: SearchCaseId) => part(page, caseId, "view");
const viewInput = (page: Page, caseId: SearchCaseId) =>
  part(page, caseId, "input");
const isOpen = (dialog: Locator) =>
  dialog.evaluate((el) => (el as HTMLDialogElement).open);
const focusedName = (page: Page) =>
  page.evaluate(
    () =>
      document.activeElement?.getAttribute("aria-label") ??
      document.activeElement?.textContent?.trim()
  );

// A compact window (M3's phones), where the view fills the window, and a medium one, where it's
// docked over the bar
// Records each animation as it starts, its part, timing and first keyframe, as the shorter ones
// can end before they're read
const recordAnimations = (page: Page) =>
  page.evaluate(() => {
    const timings: unknown[] = [];
    (window as unknown as { timings: unknown[] }).timings = timings;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const [from] = keyframes as Keyframe[];
      const timing = options as KeyframeAnimationOptions;
      timings.push({
        part: (this as HTMLElement).dataset.acSearchPart,
        duration: timing.duration,
        easing: timing.easing,
        ...from,
      });
      return animate.call(this, keyframes, options);
    };
  });
const recordedAnimations = (page: Page) =>
  page.evaluate(() => (window as unknown as { timings: unknown[] }).timings);
const fastSpatial = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--ease-spring-fast-spatial")
      .trim()
  );

const COMPACT = { width: 412, height: 800 };
const MEDIUM = { width: 1000, height: 800 };

test.describe("Search bar", () => {
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/search");
  });

  test("is a 56px pill in surface-container-high, 24px from its pane's sides, in light and dark", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      // the colors transition to the new scheme
      await settled(page);
      const section = await box(searchCase(page, "contained"));
      const pill = await box(bar(page, "contained"));
      expect(pill.height).toBe(56);
      expect(pill.x - section.x).toBe(24);
      expect(section.x + section.width - (pill.x + pill.width)).toBe(24);
      expect(await radii(bar(page, "contained"))).toEqual(
        Array(4).fill("28px")
      );
      expect(await css(bar(page, "contained"), "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      // M3's color roles: the leading icon on-surface, the trailing icon and the hinted text
      // on-surface-variant, the input text on-surface
      expect(await css(part(page, "contained", "leading"), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface)")
      );
      expect(
        await part(page, "contained", "trailing")
          .getByRole("button")
          .evaluate((el) => getComputedStyle(el).color)
      ).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface-variant)")
      );
      expect(
        await barInput(page, "contained").evaluate(
          (el) => getComputedStyle(el, "::placeholder").color
        )
      ).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface-variant)")
      );
      expect(await css(barInput(page, "contained"), "color")).toBe(
        await resolvedColor(page, "var(--theme-color-on-surface)")
      );
    }
  });

  test("hints and types in Body Large", async ({ page }) => {
    const input = barInput(page, "contained");
    expect(await css(input, "font-size")).toBe("16px");
    expect(await css(input, "line-height")).toBe("24px");
    expect(await css(input, "letter-spacing")).toBe("0.5px");
    expect(await css(input, "font-weight")).toBe("400");
  });

  test("divided, it has no margins", async ({ page }) => {
    const section = await box(searchCase(page, "divided"));
    const pill = await box(bar(page, "divided"));
    expect(pill.x).toBe(section.x);
    expect(pill.width).toBe(section.width);
  });

  test("spaces its icons' 48px targets 4px from its ends and its text", async ({
    page,
  }) => {
    const pill = await box(bar(page, "contained"));
    const leading = await box(part(page, "contained", "leading"));
    const input = await box(barInput(page, "contained"));
    const trailing = await box(part(page, "contained", "trailing"));
    expect(leading).toMatchObject({ x: pill.x + 4, width: 48, height: 48 });
    expect(input.x).toBe(leading.x + 48 + 4);
    expect(trailing.x).toBe(input.x + input.width + 4);
    expect(trailing.x + trailing.width).toBe(pill.x + pill.width - 4);
    expect(trailing.width).toBe(48);

    // Without trailing icons, its text ends 16px from its end
    const filterPill = await box(bar(page, "filter"));
    const filterInput = await box(barInput(page, "filter"));
    expect(filterInput.x + filterInput.width).toBe(
      filterPill.x + filterPill.width - 16
    );
  });

  test("holds two trailing icon buttons side by side", async ({ page }) => {
    const pill = await box(bar(page, "divided"));
    const buttons = part(page, "divided", "trailing").getByRole("button");
    await expect(buttons).toHaveCount(2);
    const trailing = await box(part(page, "divided", "trailing"));
    expect(trailing.width).toBe(96);
    expect(trailing.x + trailing.width).toBe(pill.x + pill.width - 4);
  });

  test("shows an avatar at 30px, round, in a 48px target, alone or as a link", async ({
    page,
  }) => {
    for (const caseId of ["navigation", "avatar-button"] as const) {
      const image = part(page, caseId, "trailing").locator("img");
      const imageBox = await box(image);
      expect(imageBox.width).toBe(30);
      expect(imageBox.height).toBe(30);
      // fully rounded: at least half its size
      expect(
        parseFloat(await css(image, "border-top-left-radius"))
      ).toBeGreaterThanOrEqual(15);
      const pill = await box(bar(page, caseId));
      // centered in a 48px target that ends 4px from the bar's end
      expect(imageBox.x + 15).toBe(pill.x + pill.width - 4 - 24);
      expect(imageBox.y + 15).toBe(pill.y + 28);
    }
    const link = part(page, "avatar-button", "trailing").getByRole("link", {
      name: "Account",
    });
    expect(await box(link)).toMatchObject({ width: 48, height: 48 });
  });

  test("takes a navigation icon button in place of its search icon", async ({
    page,
  }) => {
    const leading = part(page, "navigation", "leading");
    await expect(
      leading.getByRole("button", { name: "Main menu" })
    ).toBeVisible();
    await expect(leading.locator("svg")).toHaveCount(1);
  });

  test("text selected in it is highlighted in primary at 30%, in light and dark", async ({
    page,
    browserName,
  }) => {
    await expectSelectionHighlight(
      page,
      browserName,
      barInput(page, "contained")
    );
  });

  test("is a combobox named by its hinted text, whose popup is the view", async ({
    page,
  }) => {
    const input = barInput(page, "contained");
    await expect(
      searchCase(page, "contained").getByRole("combobox", {
        name: "Search messages",
      })
    ).toBeVisible();
    await expect(input).toHaveAttribute("aria-haspopup", "dialog");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    const viewId = await view(page, "contained").getAttribute("id");
    await expect(input).toHaveAttribute("aria-controls", viewId!);
    await expect(searchCase(page, "contained").getByRole("search")).toHaveCount(
      1
    );
  });

  test("shows its state layer hovered and pressed", async ({ page }) => {
    const layer = () =>
      bar(page, "contained").evaluate(
        (el) => getComputedStyle(el, "::before").opacity
      );
    expect(await layer()).toBe("0");
    await barInput(page, "contained").hover();
    await expect.poll(layer).toBe("0.08");
    await page.mouse.down();
    await expect.poll(layer).toBe("0.1");
    await page.mouse.up();
  });

  test("shows M3's focus indicator when Tab reaches it, without opening the view", async ({
    page,
  }) => {
    await page.getByTestId("search-contained").locator("h2").click();
    await page.keyboard.press("Tab");
    await expect(barInput(page, "contained")).toBeFocused();
    const pill = bar(page, "contained");
    expect(await css(pill, "outline-width")).toBe("3px");
    expect(await css(pill, "outline-offset")).toBe("2px");
    expect(await css(pill, "outline-color")).toBe(
      await resolvedColor(page, "var(--theme-color-secondary)")
    );
    expect(await isOpen(view(page, "contained"))).toBe(false);
  });

  test("submits only the view's field with a form, not the bar's", async ({
    page,
  }) => {
    expect(
      await barInput(page, "contained").evaluate(
        (el) => (el as HTMLInputElement).form
      )
    ).toBeNull();
    await expect(viewInput(page, "contained")).toHaveAttribute("name", "q");
    await expect(barInput(page, "contained")).not.toHaveAttribute("name");
  });
});

test.describe("Search view, full-screen in a compact window", () => {
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/search");
  });

  test("opens on a click, filling the window, with its field focused", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    const dialog = view(page, "contained");
    await expect(dialog).toBeVisible();
    await settled(page);
    expect(await box(dialog)).toEqual({ x: 0, y: 0, ...COMPACT });
    expect(await dialog.evaluate((el) => el.matches(":modal"))).toBe(true);
    await expect(viewInput(page, "contained")).toBeFocused();
    await expect(barInput(page, "contained")).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    await expect(
      page.getByRole("dialog", { name: "Search messages" })
    ).toBeVisible();
  });

  test("text selected in its field is highlighted in primary at 30%, in light and dark", async ({
    page,
    browserName,
  }) => {
    await barInput(page, "contained").click();
    await expect(viewInput(page, "contained")).toBeFocused();
    await expectSelectionHighlight(
      page,
      browserName,
      viewInput(page, "contained")
    );
  });

  test("contained: the bar grows into a header 12px from the window's sides, on surface-container-low", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await barInput(page, "contained").click();
      await settled(page);
      const header = part(page, "contained", "header");
      expect(await box(header)).toEqual({
        x: 12,
        y: 8,
        width: 388,
        height: 56,
      });
      expect(await css(header, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      expect(await css(view(page, "contained"), "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-low)")
      );
      // M3: the header's back icon on-surface, its input text on-surface
      expect(
        await header
          .getByRole("button", { name: "Back" })
          .evaluate((el) => getComputedStyle(el).color)
      ).toBe(await resolvedColor(page, "var(--theme-color-on-surface)"));
      // Its List items take its color
      const item = part(page, "contained", "results").getByRole("link", {
        name: /Ana Silva/,
      });
      expect(await css(item, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-low)")
      );
      await page.keyboard.press("Escape");
      await expect(view(page, "contained")).toBeHidden();
    }
  });

  test("divided: a 72px header with a divider in outline, on surface-container-high", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await barInput(page, "divided").click();
      await settled(page);
      const header = part(page, "divided", "header");
      expect(await box(header)).toEqual({ x: 0, y: 0, width: 412, height: 72 });
      expect(await css(header, "border-bottom-width")).toBe("1px");
      expect(await css(header, "border-bottom-color")).toBe(
        await resolvedColor(page, "var(--theme-color-outline)")
      );
      expect(await css(view(page, "divided"), "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      expect(await radii(view(page, "divided"))).toEqual(Array(4).fill("0px"));
      await page.keyboard.press("Escape");
      await expect(view(page, "divided")).toBeHidden();
    }
  });

  test("typing in the bar opens the view with what's typed", async ({
    page,
  }) => {
    await barInput(page, "contained").focus();
    await page.keyboard.type("lun");
    await expect(view(page, "contained")).toBeVisible();
    await expect(viewInput(page, "contained")).toBeFocused();
    await expect(viewInput(page, "contained")).toHaveValue("lun");
    expect(
      await viewInput(page, "contained").evaluate(
        (el) => (el as HTMLInputElement).selectionStart
      )
    ).toBe(3);
  });

  // M3's Accessibility page: Space or Enter activates the field; Compose expands on Down too
  for (const key of ["Space", "Enter", "ArrowDown"]) {
    test(`${key} on the bar opens the view`, async ({ page }) => {
      await barInput(page, "contained").focus();
      await page.keyboard.press(key);
      await expect(view(page, "contained")).toBeVisible();
      await expect(viewInput(page, "contained")).toBeFocused();
      await expect(viewInput(page, "contained")).toHaveValue("");
    });
  }

  test("opens with the bar's text, its clear button showing", async ({
    page,
  }) => {
    await barInput(page, "navigation").click();
    await expect(viewInput(page, "navigation")).toHaveValue("invoice");
    await expect(
      part(page, "navigation", "header").getByRole("button", { name: "Clear" })
    ).toBeVisible();
  });

  test("Escape closes it and returns focus to the bar, which keeps the text", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await page.keyboard.type("bo");
    await page.keyboard.press("Escape");
    await expect(view(page, "contained")).toBeHidden();
    await expect(barInput(page, "contained")).toBeFocused();
    await expect(barInput(page, "contained")).toHaveValue("bo");
    await expect(barInput(page, "contained")).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  test("the back button closes it, mirrored right to left", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await part(page, "contained", "header")
      .getByRole("button", { name: "Back" })
      .click();
    await expect(view(page, "contained")).toBeHidden();
    await expect(barInput(page, "contained")).toBeFocused();

    await barInput(page, "rtl").click();
    const back = part(page, "rtl", "header").getByRole("button", {
      name: "رجوع",
    });
    expect(
      await back.locator("svg").evaluate((el) => getComputedStyle(el).scale)
    ).toBe("-1 1");
  });

  test("the clear button shows with text, and clears it", async ({ page }) => {
    await barInput(page, "contained").click();
    const clear = part(page, "contained", "header").getByRole("button", {
      name: "Clear",
    });
    await expect(clear).toBeHidden();
    await settled(page);
    // Without it, the text ends 16px from the header's end
    const header = await box(part(page, "contained", "header"));
    const input = await box(viewInput(page, "contained"));
    expect(input.x + input.width).toBe(header.x + header.width - 16);

    await page.keyboard.type("ana");
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(viewInput(page, "contained")).toHaveValue("");
    await expect(viewInput(page, "contained")).toBeFocused();
    await expect(clear).toBeHidden();
  });

  test("contained: the results scroll beneath the bar, which stays put", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await settled(page);
    const dialog = view(page, "contained");
    const header = part(page, "contained", "header");
    const before = await box(header);
    // More results than fit, so the view scrolls
    await part(page, "contained", "results").evaluate((results) =>
      results.append(
        Object.assign(document.createElement("div"), {
          style: "height: 2000px",
        })
      )
    );
    await dialog.evaluate((el) => el.scrollBy(0, 200));
    expect(await dialog.evaluate((el) => el.scrollTop)).toBe(200);
    expect(await box(header)).toEqual(before);
    const results = await box(part(page, "contained", "results"));
    expect(results.y).toBeLessThan(before.y);
    // The header paints over them
    const [x, y] = [before.x + before.width / 2, before.y + before.height / 2];
    expect(
      await page.evaluate(
        ([x, y]) =>
          document
            .elementFromPoint(x, y)
            ?.closest("[data-ac-search-part]")
            ?.getAttribute("data-ac-search-part"),
        [x, y]
      )
    ).not.toBe("results");
  });

  test("a result scrolled into view, as by focus, is never hidden under the bar", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await settled(page);
    const dialog = view(page, "contained");
    await part(page, "contained", "results").evaluate((results) =>
      results.append(
        Object.assign(document.createElement("div"), {
          style: "height: 2000px",
        })
      )
    );
    await dialog.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    // Chromium centres what it focuses, so align it to the top, as other browsers can
    const top = await page.evaluate(() => {
      const item = document.querySelector<HTMLElement>(
        "[data-testid=search-contained] [data-ac-list-item]"
      )!;
      item.scrollIntoView({ block: "start" });
      return item.getBoundingClientRect().top;
    });
    const header = await box(part(page, "contained", "header"));
    expect(top).toBeGreaterThanOrEqual(header.y + header.height);
  });

  test("keeps focus inside while it's open", async ({ page }) => {
    await barInput(page, "contained").click();
    for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
    expect(
      await view(page, "contained").evaluate((el) =>
        el.contains(document.activeElement)
      )
    ).toBe(true);
  });
});

test.describe("Search view, docked in a medium window", () => {
  test.use({ viewport: MEDIUM });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/search");
  });

  test("contained: over the bar, as wide, its results 2px below with 12px corners, over a scrim", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const pill = await box(bar(page, "contained"));
      await barInput(page, "contained").click();
      await settled(page);
      const dialog = view(page, "contained");
      const header = await box(part(page, "contained", "header"));
      expect(header).toEqual(pill);
      const results = part(page, "contained", "results");
      const resultsBox = await box(results);
      expect(resultsBox.y).toBe(header.y + 56 + 2);
      expect(resultsBox.x).toBe(pill.x);
      expect(resultsBox.width).toBe(pill.width);
      expect(await radii(results)).toEqual(Array(4).fill("12px"));
      expect(await css(results, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      // M3's scrim: the scrim role at 32%
      const backdrop = await dialog.evaluate(
        (el) => getComputedStyle(el, "::backdrop").backgroundColor
      );
      expect(backdrop).toContain("0.32");
      const height = (await box(dialog)).height;
      expect(height).toBeGreaterThanOrEqual(240);
      expect(height).toBeLessThanOrEqual((MEDIUM.height * 2) / 3);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
  });

  test("divided: one surface over the bar with 28px corners and a divider", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const pill = await box(bar(page, "divided"));
      await barInput(page, "divided").click();
      await settled(page);
      const dialog = view(page, "divided");
      expect(await css(dialog, "background-color")).toBe(
        await resolvedColor(page, "var(--theme-color-surface-container-high)")
      );
      const dialogBox = await box(dialog);
      expect(dialogBox).toMatchObject({
        x: pill.x,
        y: pill.y,
        width: pill.width,
      });
      expect(dialogBox.height).toBe(240);
      expect(await radii(dialog)).toEqual(Array(4).fill("28px"));
      expect(await box(part(page, "divided", "header"))).toMatchObject({
        height: 56,
      });
      const header = part(page, "divided", "header");
      expect(await css(header, "border-bottom-width")).toBe("1px");
      expect(await css(header, "border-bottom-color")).toBe(
        await resolvedColor(page, "var(--theme-color-outline)")
      );
      expect(
        await dialog.evaluate(
          (el) => getComputedStyle(el, "::backdrop").backgroundColor
        )
      ).toBe("rgba(0, 0, 0, 0)");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
  });

  test("a click on the scrim closes it", async ({ page }) => {
    await barInput(page, "contained").click();
    await settled(page);
    await page.mouse.click(10, 790);
    await expect(view(page, "contained")).toBeHidden();
    await expect(barInput(page, "contained")).toBeFocused();
  });

  test("right to left, it's over the bar too", async ({ page }) => {
    await barInput(page, "rtl").scrollIntoViewIfNeeded();
    const section = await box(searchCase(page, "rtl"));
    const pill = await box(bar(page, "rtl"));
    expect(section.x + section.width - (pill.x + pill.width)).toBe(24);
    await barInput(page, "rtl").click();
    await settled(page);
    expect(await box(part(page, "rtl", "header"))).toEqual(pill);
  });
});

test.describe("Search view, its suggestions", () => {
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/search");
  });

  test("the arrow keys move from the field through every group's items and back", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await page.keyboard.press("ArrowDown");
    expect(await focusedName(page)).toBe("Lunch plans");
    await page.keyboard.press("ArrowDown");
    expect(await focusedName(page)).toBe("Flight confirmation");
    // into the next group, the contacts List
    await page.keyboard.press("ArrowDown");
    expect(await focusedName(page)).toMatch(/^Ana Silva/);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    expect(await focusedName(page)).toMatch(/^Cara Diaz/);
    // the last item stays
    await page.keyboard.press("ArrowDown");
    expect(await focusedName(page)).toMatch(/^Cara Diaz/);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    expect(await focusedName(page)).toBe("Lunch plans");
    await page.keyboard.press("ArrowUp");
    await expect(viewInput(page, "contained")).toBeFocused();
  });

  test("Escape from an item closes the view and returns to the bar", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(view(page, "contained")).toBeHidden();
    await expect(barInput(page, "contained")).toBeFocused();
  });

  test("groups are 8px apart", async ({ page }) => {
    await barInput(page, "contained").click();
    await settled(page);
    const lists = part(page, "contained", "results").getByRole("list");
    const first = await box(lists.nth(0));
    const second = await box(lists.nth(1));
    expect(second.y - (first.y + first.height)).toBe(8);
  });

  test("screen readers hear when suggestions appear, and again after they're gone", async ({
    page,
  }) => {
    await barInput(page, "filter").click();
    const status = part(page, "filter", "status");
    await expect(status).toHaveAttribute("role", "status");
    await expect(status).toHaveText("");
    await page.keyboard.type("ap");
    const results = part(page, "filter", "results");
    await expect(results.getByRole("button")).toHaveText(["Apple", "Apricot"]);
    await expect(status).toHaveText("Suggestions below");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await expect(status).toHaveText("");
    await page.keyboard.type("b");
    await expect(status).toHaveText("Suggestions below");
  });

  test("its words are its page's language's, from its translation, though built in English", async ({
    page,
  }) => {
    await barInput(page, "rtl").click();
    const header = part(page, "rtl", "header");
    await expect(header.getByRole("button", { name: "رجوع" })).toBeVisible();
    await page.keyboard.type("خ");
    const clear = header.getByRole("button", { name: "محو" });
    await expect(clear).toBeVisible();
    await expect(clear.locator("[data-ac-tooltip]")).toHaveText("محو");
    await expect(part(page, "rtl", "status")).toHaveText("إليك الاقتراحات");
  });

  test("announces suggestions already showing as the view opens", async ({
    page,
  }) => {
    await barInput(page, "contained").click();
    await expect(part(page, "contained", "status")).toHaveText(
      "Suggestions below"
    );
    await page.keyboard.press("Escape");
    await expect(view(page, "contained")).toBeHidden();
    await expect(part(page, "contained", "status")).toHaveText("");
  });

  test("a picked suggestion the page puts in the field shows in the bar", async ({
    page,
  }) => {
    await barInput(page, "filter").click();
    await page.keyboard.type("ap");
    await part(page, "filter", "results")
      .getByRole("button", { name: "Apricot" })
      .click();
    await expect(view(page, "filter")).toBeHidden();
    await expect(barInput(page, "filter")).toHaveValue("Apricot");
  });
});

test.describe("Search motion", () => {
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/search");
  });

  test("the bar grows into the header on fast spatial, the view and results fade on fast effects", async ({
    page,
  }) => {
    const pill = await box(bar(page, "contained"));
    await recordAnimations(page);
    await barInput(page, "contained").click();
    const timings = await recordedAnimations(page);
    const spatial = await fastSpatial(page);
    expect(timings).toContainEqual(
      expect.objectContaining({
        part: "header",
        duration: 350,
        easing: spatial,
        width: `${pill.width}px`,
      })
    );
    expect(timings).toContainEqual(
      expect.objectContaining({ part: "view", duration: 150 })
    );
    expect(timings).toContainEqual(
      expect.objectContaining({ part: "results", duration: 150 })
    );
    // Closing plays it back, then closes
    await page.keyboard.press("Escape");
    expect(await isOpen(view(page, "contained"))).toBe(true);
    await expect(view(page, "contained")).toBeHidden();
  });

  test.describe("docked", () => {
    test.use({ viewport: MEDIUM });

    test("contained: the results drop from the bar on fast spatial and fade on fast effects", async ({
      page,
    }) => {
      await recordAnimations(page);
      await barInput(page, "contained").click();
      const timings = await recordedAnimations(page);
      expect(timings).toContainEqual(
        expect.objectContaining({
          part: "results",
          duration: 350,
          easing: await fastSpatial(page),
          translate: "0 -50%",
        })
      );
      expect(timings).toContainEqual(
        expect.objectContaining({ part: "results", duration: 150, opacity: 0 })
      );
    });

    test("divided: the surface grows from the bar on fast spatial, the results fade on fast effects", async ({
      page,
    }) => {
      await recordAnimations(page);
      await barInput(page, "divided").click();
      const timings = await recordedAnimations(page);
      expect(timings).toContainEqual(
        expect.objectContaining({
          part: "view",
          duration: 350,
          easing: await fastSpatial(page),
          clipPath: "inset(0 0 calc(100% - 56px) 0 round 28px)",
        })
      );
      expect(timings).toContainEqual(
        expect.objectContaining({ part: "results", duration: 150, opacity: 0 })
      );
    });
  });

  test("with reduced motion, it opens and closes at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await barInput(page, "contained").click();
    expect(
      await view(page, "contained").evaluate(
        (dialog) => dialog.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
    await page.keyboard.press("Escape");
    expect(await isOpen(view(page, "contained"))).toBe(false);
  });
});

test.describe("Search, its bar and field in step", () => {
  test.use({ viewport: { width: 900, height: 700 }, reducedMotion: "reduce" });

  const inForm = (page: Page) =>
    searchCase(page, "contained").evaluate((section) => {
      const root = section.querySelector("[data-ac-search]")!;
      const form = document.createElement("form");
      root.before(form);
      form.append(root);
    });

  test("resetting a form clears the bar and the field", async ({ page }) => {
    await page.goto("/tests/search");
    await inForm(page);
    await barInput(page, "contained").click();
    await page.keyboard.type("lunch");
    await page.keyboard.press("Escape");
    await expect(barInput(page, "contained")).toHaveValue("lunch");
    await searchCase(page, "contained")
      .locator("form")
      .evaluate((form) => (form as HTMLFormElement).reset());
    await expect(barInput(page, "contained")).toHaveValue("");
    await barInput(page, "contained").click();
    await expect(viewInput(page, "contained")).toHaveValue("");
    await expect(part(page, "contained", "clear")).toBeHidden();
  });

  test("text the page sets while it's closed is kept as it opens, and an input event shows it in the bar", async ({
    page,
  }) => {
    await page.goto("/tests/search");
    const field = viewInput(page, "contained");
    await field.evaluate((el) => ((el as HTMLInputElement).value = "flight"));
    await barInput(page, "contained").click();
    await expect(field).toHaveValue("flight");
    await page.keyboard.type("s");
    await expect(field).toHaveValue("flights");
    await page.keyboard.press("Escape");
    await field.evaluate((el) => {
      (el as HTMLInputElement).value = "lunch";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(barInput(page, "contained")).toHaveValue("lunch");
    expect(await isOpen(view(page, "contained"))).toBe(false);
    // and typing in the bar still adds to what it shows
    await page.keyboard.press("End");
    await page.keyboard.type("es");
    await expect(field).toHaveValue("lunches");
  });

  test("Escape closes a popover opened in the view before the view", async ({
    page,
  }) => {
    await page.goto("/tests/search");
    await barInput(page, "contained").click();
    await page.keyboard.type("lunch");
    const dialog = view(page, "contained");
    await dialog.evaluate((el) => {
      const popover = document.createElement("div");
      popover.popover = "auto";
      popover.innerHTML = "<button>In the popover</button>";
      el.append(popover);
      popover.showPopover();
    });
    const popover = dialog.locator("[popover=auto]");
    await popover.getByRole("button").focus();
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
    expect(await isOpen(dialog)).toBe(true);
    await viewInput(page, "contained").focus();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(barInput(page, "contained")).toBeFocused();
    await expect(barInput(page, "contained")).toHaveValue("lunch");
  });
});
