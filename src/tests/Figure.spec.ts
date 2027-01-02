import { test, expect } from "./support/a11y-fixture";
import { resolvedColor } from "./support/helpers";

// Figure is BaseWrapper with `as` fixed to <figure>; BaseWrapper.spec.ts covers every background
// role. This file keeps only what's Figure's own: the element it renders, its caption and passing
// props through.
test("Figure renders a native <figure> with its caption, and passes bgColor through", async ({
  page,
}) => {
  await page.goto("/tests/figure");
  const figure = page
    .getByTestId("figure-background-and-caption")
    .getByRole("figure");

  await expect(figure).toHaveJSProperty("tagName", "FIGURE");
  await expect(figure).not.toHaveAttribute("as");
  await expect(figure.locator("> figcaption")).toHaveText(
    "Starting the server"
  );
  await expect(figure).toHaveCSS(
    "background-color",
    await resolvedColor(page, "var(--theme-color-surface-container)")
  );
});
