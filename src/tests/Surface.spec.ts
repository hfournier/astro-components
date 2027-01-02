import { test, expect } from "./support/a11y-fixture";
import { resolvedColor } from "./support/helpers";

// Surface is BaseWrapper with `as` fixed to <div>; BaseWrapper.spec.ts covers every background role.
// This file keeps only what's Surface's own: the element it renders and passing bgColor through.
// ComponentProps.spec.ts covers the background it needs.
test("Surface renders a <div> with no role, and its background sets the colors inside it", async ({
  page,
}) => {
  await page.goto("/tests/surface");
  const surface = page
    .getByTestId("surface-background")
    .locator("[data-ac-wrapper=primary-container]");

  await expect(surface).toHaveJSProperty("tagName", "DIV");
  await expect(surface).not.toHaveAttribute("as");
  await expect(surface).not.toHaveAttribute("role");
  await expect(surface).toHaveCSS(
    "background-color",
    await resolvedColor(page, "var(--theme-color-primary-container)")
  );
  await expect(surface.getByRole("link")).toHaveCSS(
    "color",
    await resolvedColor(page, "var(--theme-color-on-primary-container)")
  );
});
