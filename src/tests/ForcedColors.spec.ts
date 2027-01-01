import type { Locator, Page } from "@playwright/test";
import { test, expect } from "./support/a11y-fixture";
import { resolvedColor } from "./support/helpers";

// What's selected, and the edges of surfaces, in Windows contrast themes, which replace the
// container colors that mark them (ADR-0055). The selection controls, whose fills are in their own <style> blocks, are checked in
// their own specs.
//
// Without the axe scan, which each page has in normal colors: it takes a text's color from
// -webkit-text-fill-color, which Chromium reports as the theme's while it paints the forced one.
test.use({
  contextOptions: { forcedColors: "active", reducedMotion: "reduce" },
  skipA11yCheck: true,
});

const main = (page: Page) => page.locator("main");

// A fill that says the element is selected, with everything in it in the fill's text color. It
// has to opt out of the browser's colors, as Chromium puts the page's background behind text,
// which would hide it.
const expectFilled = async (
  target: Locator,
  [fill, text]: readonly [string, string] = ["Highlight", "HighlightText"]
) => {
  const page = target.page();
  const expected = [
    await resolvedColor(page, fill),
    await resolvedColor(page, text),
  ];
  await expect
    .poll(() =>
      target.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.backgroundColor, style.color];
      })
    )
    .toEqual(expected);
  const contents = await target.evaluate((el) =>
    [
      el,
      ...el.querySelectorAll("*:not([data-ac-badge], [data-ac-badge] *)"),
    ].map((part) => getComputedStyle(part).color)
  );
  expect([...new Set(contents)]).toEqual([expected[1]]);
  // WebKit has no such property, and doesn't replace colors
  const adjust = await target.evaluate((el) =>
    getComputedStyle(el).getPropertyValue("forced-color-adjust")
  );
  expect(["none", ""]).toContain(adjust);
};

const expectNotFilled = async (target: Locator) =>
  expect(
    await target.evaluate((el) => getComputedStyle(el).backgroundColor)
  ).not.toBe(await resolvedColor(target.page(), "Highlight"));

const disabledFill = ["GrayText", "Canvas"] as const;

test("Button and ButtonIcon: a selected toggle is filled", async ({ page }) => {
  for (const url of ["/tests/button", "/tests/button-icon"]) {
    await page.goto(url);
    await expectFilled(
      main(page).locator("[aria-pressed=true]:enabled").first()
    );
    await expectNotFilled(
      main(page).locator("[aria-pressed=false]:enabled").first()
    );
  }
});

test("ButtonGroupConnected: the selected option is filled", async ({
  page,
}) => {
  await page.goto("/tests/button-group-connected");
  const option = main(page).locator(
    "[data-ac-button-group-connected-part=option]"
  );
  await expectFilled(
    option.filter({ has: page.locator("input:checked:enabled") }).first()
  );
  await expectNotFilled(
    option.filter({ has: page.locator("input:not(:checked):enabled") }).first()
  );
});

test("ChipFilter and ChipInput: a selected chip is filled, disabled or not", async ({
  page,
}) => {
  await page.goto("/tests/chip-filter");
  const chip = main(page).locator("label[data-ac-chip-filter]");
  await expectFilled(
    chip.filter({ has: page.locator("input:checked:enabled") }).first()
  );
  await expectFilled(
    chip.filter({ has: page.locator("input:checked:disabled") }).first(),
    disabledFill
  );
  await expectNotFilled(
    chip.filter({ has: page.locator("input:not(:checked)") }).first()
  );

  await page.goto("/tests/chip-input");
  const body = main(page).locator("[data-ac-chip-input-part=body]");
  for (const [state, colors] of [
    [":enabled", ["Highlight", "HighlightText"]],
    [":disabled", disabledFill],
  ] as const) {
    const selected = body
      .and(page.locator(`[aria-pressed=true]${state}`))
      .first();
    await expectFilled(selected, colors);
    // the remove button is over the chip, not in it
    expect(
      await selected
        .locator(
          "xpath=following-sibling::*[@data-ac-chip-input-part='remove']"
        )
        .evaluate((el) => getComputedStyle(el).color)
    ).toBe(await resolvedColor(page, colors[1]));
  }
  await expectNotFilled(
    body.and(page.locator("[aria-pressed=false]:enabled")).first()
  );
});

test("Menu: a checked item is filled, and its focus ring shows over the fill", async ({
  page,
}) => {
  await page.goto("/tests/menu");
  await page.getByRole("button", { name: "Format" }).click();
  const menu = page.locator("#selection-menu");
  const checked = menu.locator("[aria-checked=true]").first();
  await expectFilled(checked);
  await expectNotFilled(menu.locator("[aria-checked=false]").first());
  await page.keyboard.press("End");
  await page.keyboard.press("Home");
  await expect(checked).toBeFocused();
  expect(
    await checked.evaluate((el) => getComputedStyle(el).outlineColor)
  ).toBe(await resolvedColor(page, "HighlightText"));
});

test("List: a selected item is outlined, its control still telling it's selected", async ({
  page,
}) => {
  await page.goto("/tests/list");
  const item = main(page).locator("label[data-ac-list-item]");
  const outline = (target: Locator) =>
    target.evaluate((el) => {
      const { content, borderTopWidth, borderTopColor } = getComputedStyle(
        el,
        "::after"
      );
      return content === "none" ? null : [borderTopWidth, borderTopColor];
    });
  const withInput = (state: string) =>
    item.filter({ has: page.locator(`input${state}`) }).first();
  expect(await outline(withInput(":checked:enabled"))).toEqual([
    "1px",
    await resolvedColor(page, "Highlight"),
  ]);
  expect(await outline(withInput(":checked:disabled"))).toEqual([
    "1px",
    await resolvedColor(page, "GrayText"),
  ]);
  expect(await outline(withInput(":not(:checked)"))).toBeNull();
});

test("Tabs: the indicator shows under the selected tab", async ({ page }) => {
  await page.goto("/tests/tabs");
  const indicator = main(page).locator("[data-ac-tab-indicator]").first();
  expect(
    await indicator.evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe(await resolvedColor(page, "Highlight"));
});

for (const [size, width] of [
  ["compact", 500],
  ["medium", 800],
] as const) {
  test(`NavBarItem: the current page's indicator is filled, ${size}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/tests/nav-bar");
    // the whole item's indicator from medium up, the icon's below it
    const indicator = (item: Locator) =>
      size === "medium"
        ? item.locator("> span").first()
        : item.locator("> span > span").first();
    await expectFilled(
      indicator(main(page).locator("a[aria-current=page]").first())
    );
    await expectNotFilled(
      indicator(
        main(page)
          .locator("a[data-ac-nav-bar-item]:not([aria-current])")
          .first()
      )
    );
  });
}

for (const [state, width] of [
  ["collapsed", 800],
  ["expanded", 1300],
] as const) {
  test(`NavRailItem: the current page's indicator is filled, ${state}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/tests/nav-rail-expandable");
    // the whole item expanded, and the icon's collapsed
    const indicator = (item: Locator) =>
      state === "expanded" ? item : item.locator("> span").first();
    const item = page.locator("a[data-ac-nav-rail-item]");
    await expectFilled(
      indicator(item.and(page.locator("[aria-current=page]")).first())
    );
    await expectNotFilled(
      indicator(item.and(page.locator(":not([aria-current])")).first())
    );
  });
}

test("NavDrawerItem: the current page's item is filled", async ({ page }) => {
  await page.goto("/tests/nav-drawer");
  const drawerItem = page.locator("a.h-14");
  await expectFilled(
    drawerItem.and(page.locator("[aria-current=page]")).first()
  );
  await expectNotFilled(
    drawerItem.and(page.locator(":not([aria-current])")).first()
  );
});

test("the date pickers: the date picked is filled, and only today is outlined", async ({
  page,
}) => {
  await page.goto("/tests/date-picker-modal");
  await page.getByRole("button", { name: "Change the date" }).click();
  const grid = page.locator("dialog[open] [role=grid]");
  await expectFilled(grid.locator("td[aria-selected=true] button"));
  const other = grid.locator("td[aria-selected=false] button").first();
  await expectNotFilled(other);
  const border = (target: Locator) =>
    target.evaluate((el) => getComputedStyle(el).borderTopColor);
  const canvas = await resolvedColor(page, "Canvas");
  expect(await border(other)).toBe(canvas);
  await other.evaluate((el) => el.setAttribute("aria-current", "date"));
  await expect.poll(() => border(other)).not.toBe(canvas);
});

test("DatePickerRange: the ends are filled, and lines join them", async ({
  page,
}) => {
  await page.goto("/tests/date-picker-range");
  await page.getByRole("button", { name: "Change the dates" }).click();
  const day = (part: string) =>
    page
      .locator(`dialog[open] [data-ac-date-picker-range-day=${part}]`)
      .first();
  await expectFilled(day("start").locator("button"));
  await expectFilled(day("end").locator("button"));
  await expectNotFilled(day("middle").locator("button"));
  expect(
    await day("middle").evaluate((el) => {
      const { borderTopWidth, borderTopColor } = getComputedStyle(
        el,
        "::before"
      );
      return [borderTopWidth, borderTopColor];
    })
  ).toEqual(["2px", await resolvedColor(page, "Highlight")]);
});

test("TimePicker: the field and period chosen, and the dial's handle, are filled", async ({
  page,
}) => {
  await page.goto("/tests/time-picker");
  await page.getByRole("button", { name: "Change the time" }).click();
  const part = (name: string) =>
    page.locator(`dialog[open] [data-ac-time-picker-part="${name}"]`);
  await expectFilled(part("hour"));
  await expectNotFilled(part("minute"));
  await expectFilled(
    part("period")
      .locator("label")
      .filter({ has: page.locator("input:checked") })
  );
  const highlight = await resolvedColor(page, "Highlight");
  for (const name of ["track", "center", "handle-circle"])
    expect(
      await part(name).evaluate((el) => getComputedStyle(el).backgroundColor)
    ).toBe(highlight);
  expect(
    await part("handle-numbers").evaluate((el) => getComputedStyle(el).color)
  ).toBe(await resolvedColor(page, "HighlightText"));
});

test("Badge: a dot shows", async ({ page }) => {
  await page.goto("/tests/badge");
  const badge = main(page).locator("[data-ac-badge]").first();
  expect(
    await badge.evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe(await resolvedColor(page, "CanvasText"));
});

// A 1px line around a surface or a button, which its color and shadow set apart otherwise
const expectEdge = async (
  target: Locator,
  line: "outline" | "border" = "outline"
) => {
  const color = await resolvedColor(target.page(), "CanvasText");
  await expect
    .poll(() =>
      target.evaluate((el, name) => {
        const style = getComputedStyle(el);
        return name === "outline"
          ? [style.outlineStyle, style.outlineWidth, style.outlineColor]
          : [style.borderTopStyle, style.borderTopWidth];
      }, line)
    )
    .toEqual(line === "outline" ? ["solid", "1px", color] : ["solid", "1px"]);
};

const backgroundOf = (target: Locator) =>
  target.evaluate((el) => getComputedStyle(el).backgroundColor);

for (const [name, url, selector] of [
  ["Fab", "fab", "[data-ac-fab]"],
  ["Card, elevated", "card", "div:has(> h3)"],
  ["NavBar", "nav-bar", "[data-ac-nav-bar]"],
  ["ToolbarDocked", "toolbar-docked", "[data-ac-toolbar-docked]"],
  ["ToolbarFloating", "toolbar-floating", "[role=toolbar]"],
  ["Search", "search", "[data-ac-search-part=bar]"],
] as const) {
  test(`${name} has an edge`, async ({ page }) => {
    await page.goto(`/tests/${url}`);
    await expectEdge(main(page).locator(selector).first());
  });
}

for (const [name, url, selector] of [
  ["Dialog", "dialog", "dialog[open] > *"],
  ["Menu", "menu", "[data-ac-menu]:popover-open > *"],
  ["Popover", "popover", ":popover-open > *, dialog[open] > *"],
  ["DatePickerModal", "date-picker-modal", "dialog[open] > *"],
  ["TimePicker", "time-picker", "dialog[open] > *"],
  ["SheetBottom", "sheet-bottom", "dialog[open] > *"],
  ["SheetSide", "sheet-side", "dialog[open] > *"],
  ["Snackbar", "snackbar", "[popover=manual]:popover-open"],
] as const) {
  test(`${name}, open, has an edge`, async ({ page }) => {
    await page.goto(`/tests/${url}`);
    await main(page).getByRole("button").first().click();
    await expectEdge(page.locator(selector).first());
  });
}

test("FabMenu's button and items have an edge, which a focus ring replaces", async ({
  page,
}) => {
  await page.goto("/tests/fab-menu");
  const menu = main(page).locator("[data-ac-fab-menu]").first();
  const button = menu.getByRole("button").first();
  await expectEdge(button);
  await button.click();
  await expectEdge(menu.locator("[popover] [data-ac-base-button]").last());
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(button).toBeFocused();
  expect(await button.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe(
    "3px"
  );
});

test("DialogFullscreen and the open Search have a border, which their headers don't cover", async ({
  page,
}) => {
  await page.goto("/tests/dialog-fullscreen");
  await main(page).getByRole("button").first().click();
  await expectEdge(page.locator("dialog[open] > *").first(), "border");
  await page.goto("/tests/search");
  await main(page).locator("[data-ac-search-part=bar]").first().click();
  await expectEdge(
    page.locator("dialog[open] [data-ac-search-part=results]"),
    "border"
  );
});

test("TextField: a filled field's line shows", async ({ page }) => {
  await page.goto("/tests/text-field");
  const line = (disabled: boolean) =>
    main(page)
      .locator(
        `[data-ac-text-field]${disabled ? "[aria-disabled=true]" : ":not([aria-disabled])"}`
      )
      .locator("[data-ac-text-field-part=active-indicator]")
      .first();
  expect(await backgroundOf(line(false))).toBe(
    await resolvedColor(page, "ButtonText")
  );
  expect(await backgroundOf(line(true))).toBe(
    await resolvedColor(page, "GrayText")
  );
});

test("ProgressLoading and ProgressCircular: the active indicator shows", async ({
  page,
}) => {
  const highlight = await resolvedColor(page, "Highlight");
  await page.goto("/tests/progress-loading");
  expect(
    await backgroundOf(
      main(page)
        .locator("[data-ac-progress-loading-part=active-indicator]")
        .first()
    )
  ).toBe(highlight);
  await page.goto("/tests/progress-circular");
  expect(
    await main(page)
      .locator("[data-ac-progress-circular-part=active-indicator]")
      .first()
      .evaluate((el) => getComputedStyle(el).stroke)
  ).toBe(highlight);
});

test("dividers and a bottom sheet's drag handle show", async ({ page }) => {
  await page.goto("/tests/list");
  expect(
    await backgroundOf(
      main(page)
        .locator("[data-ac-list-divider] [data-ac-list-item-part=divider]")
        .first()
    )
  ).toBe(await resolvedColor(page, "CanvasText"));
  await page.goto("/tests/sheet-bottom");
  expect(
    await backgroundOf(
      page.locator("[data-ac-sheet-bottom-handle] > span").first()
    )
  ).toBe(await resolvedColor(page, "ButtonText"));
});
