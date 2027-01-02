import { test, expect } from "./support/a11y-fixture";
import { settled } from "./support/helpers";

// The page stays put behind an open modal overlay (ADR-0056). Only Chromium: Playwright's Firefox
// and WebKit don't hold a scroll on a container with nothing to scroll.
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "only Chromium holds the scroll"
);
// The overlays' own specs scan them
test.use({
  viewport: { width: 900, height: 500 },
  contextOptions: { reducedMotion: "reduce" },
  skipA11yCheck: true,
});

for (const [name, url, opener] of [
  ["Dialog", "dialog", "main button"],
  ["DialogFullscreen", "dialog-fullscreen", "main button"],
  ["SheetBottom", "sheet-bottom", "[data-testid=sheet-bottom-modal] button"],
  ["SheetSide", "sheet-side", "[data-testid=sheet-side-modal] button"],
  [
    "SheetSide at the start",
    "sheet-side",
    "[data-testid=sheet-side-modal-start] button",
  ],
  [
    "SheetSide, detached",
    "sheet-side",
    "[data-testid=sheet-side-modal-detached] button",
  ],
  ["DatePickerModal", "date-picker-modal", "main button"],
  ["DatePickerRange", "date-picker-range", "main button"],
  ["TimePicker", "time-picker", "main button"],
  ["Search", "search", "[data-ac-search-part=bar-input]"],
] as const) {
  test(`${name}: the page doesn't scroll behind it`, async ({ page }) => {
    await page.goto(`/tests/${url}`);
    await page.locator(opener).first().click();
    const dialog = page.locator("dialog:modal");
    await expect(dialog).toBeVisible();
    await settled(page);
    const scrollTop = () => page.evaluate(() => scrollY);
    const before = await scrollTop();
    // there's page left to scroll, or this would prove nothing
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight - scrollY
      )
    ).toBeGreaterThan(50);

    const { x, y, width, height } = (await dialog.boundingBox())!;
    const bottom = Math.min(y + height, 500);
    // a corner of the window the overlay leaves to its scrim
    const corner = [
      [5, 5],
      [895, 5],
      [5, 495],
    ].find(
      ([left, top]) =>
        left < x || left > x + width || top < y || top > y + height
    )!;
    for (const [left, top] of [corner, [x + width / 2, (y + bottom) / 2]]) {
      await page.mouse.move(left, top);
      // twice, as the first can be spent scrolling the overlay's own content to its end
      for (let i = 0; i < 2; i++) {
        await page.mouse.wheel(0, 3000);
        // long enough for a scroll to have started
        await page.waitForTimeout(200);
      }
      expect(await scrollTop()).toBe(before);
    }
  });
}
