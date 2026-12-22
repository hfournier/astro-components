import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import { box, css, resolvedColor } from "./support/helpers";

// Each case on /tests/app-bar-search is a Section with data-testid="app-bar-search-<caseId>"
// holding one AppBarSearch: outside (a menu button, the search with centered text and an avatar
// link outside it, its view a List of suggestions), inside (as outside, with a mic button inside
// the search), two-inside (a menu button and two icon buttons inside the search), two-outside
// (leading-aligned, divided, an icon button and an avatar outside), start (leading-aligned, a mic
// button inside), avatar-inside (an avatar link inside the search), logo (a logo link as the
// leading element, an icon button outside), bare (only the search) and rtl (right to left, in
// Arabic, leading-aligned, a mic button inside and an avatar outside) and rtl-center (right to
// left, centered, a mic button inside). Only the leading-aligned cases leave `align` unset.
// /tests/app-bar-search-page pins one in the page's header as the page scrolls under it: a logo
// link, then centered text with a mic button inside, the page's first ButtonIcon, and an avatar.
type CaseId =
  | "outside"
  | "inside"
  | "two-inside"
  | "two-outside"
  | "start"
  | "avatar-inside"
  | "logo"
  | "bare"
  | "rtl"
  | "rtl-center";

const appBarIn = (page: Page, caseId: CaseId) =>
  page.getByTestId(`app-bar-search-${caseId}`).locator("[data-ac-app-bar]");
const searchPart = (appBar: Locator, name: string) =>
  appBar.locator(`[data-ac-search-part="${name}"]`).first();
const bar = (appBar: Locator) => searchPart(appBar, "bar");
const barInput = (appBar: Locator) => searchPart(appBar, "bar-input");
const view = (appBar: Locator) => searchPart(appBar, "view");
const pinnedBar = (page: Page) =>
  page.getByRole("banner").locator("[data-ac-app-bar]");
const role = (page: Page, name: string) =>
  resolvedColor(page, `var(--theme-color-${name})`);

// The middle of an input's content box, where centered text centers
const textCenter = (input: Locator) =>
  input.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const start = rect.left + parseFloat(style.paddingLeft);
    const end = rect.right - parseFloat(style.paddingRight);
    return (start + end) / 2;
  });

const COMPACT = { width: 412, height: 800 };
const MEDIUM = { width: 1000, height: 800 };
const EXPANDED = { width: 1600, height: 900 };

test.describe("AppBarSearch", () => {
  // Compact, so the search bar fills the space between its neighbours, 8px from each
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/app-bar-search");
  });

  test("is an app bar on surface, 64px high, its search bar 56px and fully rounded", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const appBar = appBarIn(page, "inside");
      // polled, as the colors change on fast effects when the scheme does
      await expect(appBar).toHaveCSS(
        "background-color",
        await role(page, "surface")
      );
      const appBarBox = await box(appBar);
      expect(appBarBox.height).toBe(64);
      const pill = await box(bar(appBar));
      expect(pill.height).toBe(56);
      expect(pill.y).toBe(appBarBox.y + 4);
      expect(await css(bar(appBar), "border-top-left-radius")).toBe("28px");
      // M3's Specs: the search container in surface container, its hinted text in
      // on-surface-variant
      await expect(bar(appBar)).toHaveCSS(
        "background-color",
        await role(page, "surface-container")
      );
      expect(
        await barInput(appBar).evaluate(
          (el) => getComputedStyle(el, "::placeholder").color
        )
      ).toBe(await role(page, "on-surface-variant"));
      // The hinted text is Body Large
      expect(await css(barInput(appBar), "font-size")).toBe("16px");
      expect(await css(barInput(appBar), "line-height")).toBe("24px");
    }
  });

  test("has no search icon inside its search bar", async ({ page }) => {
    for (const caseId of ["outside", "inside", "bare"] as const) {
      await expect(searchPart(appBarIn(page, caseId), "leading")).toBeHidden();
    }
  });

  test("puts its leading element 4px in, 8px before the search bar, on-surface", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "outside");
    const appBarBox = await box(appBar);
    const menu = appBar.getByRole("button", { name: "Main menu" });
    const target = await box(menu.locator(".."));
    expect(target.x).toBe(appBarBox.x + 4);
    expect(target.width).toBe(48);
    expect((await box(bar(appBar))).x).toBe(target.x + 48 + 8);
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await expect(menu).toHaveCSS("color", await role(page, "on-surface"));
    }
  });

  // M3's Guidelines: the leading element can be the product's logo
  test("takes a logo as its leading element, in the same 48px cell", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "logo");
    const appBarBox = await box(appBar);
    const cell = await box(
      appBar.getByRole("link", { name: "Photos home" }).locator("..")
    );
    expect(cell.x).toBe(appBarBox.x + 4);
    expect(cell.width).toBe(48);
    expect((await box(bar(appBar))).x).toBe(cell.x + 48 + 8);
  });

  test("puts its trailing elements 8px after the search bar, 4px from its end, on-surface-variant", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "two-outside");
    const appBarBox = await box(appBar);
    const more = appBar.getByRole("button", { name: "More options" });
    const moreBox = await box(more);
    const account = appBar.getByRole("link", { name: "Account" });
    const accountBox = await box(account);
    const pill = await box(bar(appBar));
    // Each in a 48px target, side by side
    expect(accountBox.width).toBe(48);
    expect(accountBox.x + 48).toBe(appBarBox.x + appBarBox.width - 4);
    expect(moreBox.x + moreBox.width + 4).toBe(accountBox.x);
    expect(moreBox.x - 4).toBe(pill.x + pill.width + 8);
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await expect(more).toHaveCSS(
        "color",
        await role(page, "on-surface-variant")
      );
    }
  });

  test("shows an avatar at 32px, round, in a 48px target", async ({ page }) => {
    const appBar = appBarIn(page, "outside");
    const link = appBar.getByRole("link", { name: "Account" });
    expect(await box(link)).toMatchObject({ width: 48, height: 48 });
    const img = link.locator("img");
    expect(await box(img)).toMatchObject({ width: 32, height: 32 });
    expect(
      parseFloat(await css(img, "border-top-left-radius"))
    ).toBeGreaterThanOrEqual(16);
  });

  test("leading-aligned, starts its text 24px into the search bar", async ({
    page,
  }) => {
    for (const caseId of ["start", "two-outside"] as const) {
      const appBar = appBarIn(page, caseId);
      const pill = await box(bar(appBar));
      const input = barInput(appBar);
      const inputBox = await box(input);
      expect(inputBox.x + parseFloat(await css(input, "padding-left"))).toBe(
        pill.x + 24
      );
      expect(await css(input, "text-align")).toBe("start");
    }
  });

  test("centered, centers its text in the whole search bar, whatever is inside it", async ({
    page,
  }) => {
    for (const caseId of [
      "outside",
      "inside",
      "two-inside",
      "avatar-inside",
      "bare",
    ] as const) {
      const appBar = appBarIn(page, caseId);
      const pill = await box(bar(appBar));
      const input = barInput(appBar);
      expect(await css(input, "text-align")).toBe("center");
      expect(await textCenter(input)).toBeCloseTo(pill.x + pill.width / 2, 0);
    }
  });

  test("keeps an icon button inside the search bar 4px from its end", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "inside");
    const pill = await box(bar(appBar));
    const mic = await box(appBar.getByRole("button", { name: "Voice search" }));
    // a 40px icon button in its 48px target
    expect(mic.x + mic.width + 4).toBe(pill.x + pill.width - 4);
    // M3's Specs: on-surface-variant, as the trailing icons outside it
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await expect(
        appBar.getByRole("button", { name: "Voice search" })
      ).toHaveCSS("color", await role(page, "on-surface-variant"));
    }
  });

  test("shows a 3px focus indicator on an avatar link outside the search bar", async ({
    page,
  }) => {
    const account = appBarIn(page, "outside").getByRole("link", {
      name: "Account",
    });
    await account.focus();
    await expect(account).toHaveCSS("outline-width", "3px");
    expect(await css(account, "outline-color")).toBe(
      await role(page, "secondary")
    );
  });

  // M3's Search Specs: an avatar inside the search bar is 30px, in a 48px target
  test("shows an avatar inside the search bar at 30px, 4px from its end", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "avatar-inside");
    const pill = await box(bar(appBar));
    const link = await box(appBar.getByRole("link", { name: "Account" }));
    expect(link.width).toBe(48);
    expect(link.x + 48).toBe(pill.x + pill.width - 4);
    expect(
      await box(appBar.getByRole("link", { name: "Account" }).locator("img"))
    ).toMatchObject({ width: 30, height: 30 });
  });

  test("shows M3's 3px focus indicator on its search bar when Tab reaches it", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "inside");
    await appBar.getByRole("button", { name: "Main menu" }).focus();
    await page.keyboard.press("Tab");
    await expect(barInput(appBar)).toBeFocused();
    await expect(bar(appBar)).toHaveCSS("outline-width", "3px");
    expect(await css(bar(appBar), "outline-offset")).toBe("2px");
    expect(await css(bar(appBar), "outline-color")).toBe(
      await role(page, "secondary")
    );
  });

  test("opens the search view when its search bar is selected", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "outside");
    await expect(barInput(appBar)).toHaveAttribute("aria-haspopup", "dialog");
    await bar(appBar).click();
    await expect(view(appBar)).toBeVisible();
    await expect(
      view(appBar).getByRole("button", { name: "Running shoes" })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(view(appBar)).toBeHidden();
    await expect(barInput(appBar)).toBeFocused();
  });

  test("opens the view with Space or Enter, and Tab passes through its buttons and field", async ({
    page,
    browserName,
  }) => {
    const appBar = appBarIn(page, "inside");
    await appBar.getByRole("button", { name: "Main menu" }).focus();
    await page.keyboard.press("Tab");
    await expect(barInput(appBar)).toBeFocused();
    await expect(view(appBar)).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(
      appBar.getByRole("button", { name: "Voice search" })
    ).toBeFocused();
    // WebKit, as Safari by default, passes over links with Tab
    if (browserName !== "webkit") {
      await page.keyboard.press("Tab");
      await expect(appBar.getByRole("link", { name: "Account" })).toBeFocused();
    }
    for (const key of ["Space", "Enter"]) {
      await barInput(appBar).focus();
      await page.keyboard.press(key);
      await expect(view(appBar)).toBeVisible();
      await expect(searchPart(appBar, "input")).toHaveValue("");
      await page.keyboard.press("Escape");
      await expect(view(appBar)).toBeHidden();
    }
  });

  test("names its search bar by the hinted text", async ({ page }) => {
    await expect(
      appBarIn(page, "outside").getByRole("combobox", {
        name: "Search product",
      })
    ).toBeVisible();
  });

  test("takes the search's own style, here divided", async ({ page }) => {
    const appBar = appBarIn(page, "two-outside");
    await bar(appBar).click();
    await expect(view(appBar)).toBeVisible();
    expect(await css(searchPart(appBar, "header"), "border-bottom-width")).toBe(
      "1px"
    );
  });

  test("right to left, centers its text in the whole search bar", async ({
    page,
  }) => {
    const appBar = appBarIn(page, "rtl-center");
    const pill = await box(bar(appBar));
    expect(await textCenter(barInput(appBar))).toBeCloseTo(
      pill.x + pill.width / 2,
      0
    );
  });

  test("mirrors right to left", async ({ page }) => {
    const appBar = appBarIn(page, "rtl");
    const appBarBox = await box(appBar);
    const menu = await box(
      appBar.getByRole("button", { name: "القائمة الرئيسية" }).locator("..")
    );
    expect(menu.x + menu.width).toBe(appBarBox.x + appBarBox.width - 4);
    const pill = await box(bar(appBar));
    expect(pill.x + pill.width).toBe(menu.x - 8);
    const account = await box(appBar.getByRole("link", { name: "الحساب" }));
    expect(account.x).toBe(appBarBox.x + 4);
    // the icon button inside the search bar at its end, now its left
    const mic = await box(appBar.getByRole("button", { name: "البحث الصوتي" }));
    expect(mic.x - 4).toBe(pill.x + 4);
    const input = barInput(appBar);
    const inputBox = await box(input);
    expect(
      inputBox.x +
        inputBox.width -
        parseFloat(await css(input, "padding-right"))
    ).toBe(pill.x + pill.width - 24);
  });
});

// M3's Guidelines: the search bar fills the space between the leading and trailing elements up
// to 312dp, then grows to fill half of it, as Compose's adaptive width; never wider than 720dp,
// M3's Specs' widest search bar. It's centered in that space.
test.describe("AppBarSearch, its search bar's width", () => {
  for (const [name, viewport, expected] of [
    // 412 - 4 - 48 - 8 | 8 - 48 - 4: 292 to fill, under 312, so all of it
    ["compact", COMPACT, 292],
    // 1000 - 120 = 880 to fill: half, 440
    ["medium", MEDIUM, 440],
    // 1600 - 120 = 1480: half is 740, past 720
    ["expanded", EXPANDED, 720],
  ] as const) {
    test(`${name}: ${expected}px, centered between its leading and trailing elements`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/tests/app-bar-search-page");
      const appBar = pinnedBar(page);
      const pill = await box(bar(appBar));
      expect(pill.width).toBe(expected);
      const space = { start: 4 + 48 + 8, end: viewport.width - 4 - 48 - 8 };
      expect(pill.x - space.start).toBeCloseTo(
        space.end - (pill.x + pill.width),
        0
      );
    });
  }
});

test.describe("AppBarSearch in the page header", () => {
  test.use({ viewport: COMPACT });
  test.beforeEach(async ({ page }) => {
    await page.goto("/tests/app-bar-search-page");
  });

  test("fills while the page scrolls under it: the app bar with surface container, its search bar with surface container highest", async ({
    page,
  }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const appBar = pinnedBar(page);
      await expect(appBar).toHaveCSS(
        "background-color",
        await role(page, "surface")
      );
      await expect(bar(appBar)).toHaveCSS(
        "background-color",
        await role(page, "surface-container")
      );
      await page.evaluate(() => window.scrollTo({ top: 300 }));
      await expect(appBar).toHaveCSS(
        "background-color",
        await role(page, "surface-container")
      );
      await expect(bar(appBar)).toHaveCSS(
        "background-color",
        await role(page, "surface-container-highest")
      );
      expect((await box(appBar)).y).toBe(0);
      await page.evaluate(() => window.scrollTo({ top: 0 }));
      await expect(bar(appBar)).toHaveCSS(
        "background-color",
        await role(page, "surface-container")
      );
    }
  });

  test("changes its colors on fast effects, and at once with reduced motion", async ({
    page,
  }) => {
    const appBar = pinnedBar(page);
    // M3's fast effects spring, 150ms (ADR-0018)
    for (const element of [appBar, bar(appBar)]) {
      expect(await css(element, "transition-property")).toContain(
        "background-color"
      );
      expect(await css(element, "transition-duration")).toContain("0.15s");
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const element of [appBar, bar(appBar)]) {
      expect(await css(element, "transition-duration")).toBe("0s");
    }
  });

  // Here the mic button is the page's first ButtonIcon, so its <script> renders inside the search
  // bar's trailing slot, which mustn't count as a second icon button
  test("centers its text in the whole search bar when its icon button is the page's first", async ({
    page,
  }) => {
    const appBar = pinnedBar(page);
    const pill = await box(bar(appBar));
    expect(await textCenter(barInput(appBar))).toBeCloseTo(
      pill.x + pill.width / 2,
      0
    );
  });

  test("opens its search view over the page from the pinned bar", async ({
    page,
  }) => {
    await page.evaluate(() => window.scrollTo({ top: 300 }));
    const appBar = pinnedBar(page);
    await bar(appBar).click();
    await expect(view(appBar)).toBeVisible();
    await expect(
      view(appBar).getByRole("button", { name: "Beach" })
    ).toBeVisible();
  });
});
