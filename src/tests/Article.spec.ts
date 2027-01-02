import { test, expect } from "./support/a11y-fixture";
import { resolvedColor } from "./support/helpers";

// Article is BaseWrapper with `as` fixed to <article>; BaseWrapper.spec.ts covers every background
// role. This file keeps only what's Article's own: the element it renders and passing props through.
test("Article renders a native <article>, and passes bgColor and other attributes through", async ({
  page,
}) => {
  await page.goto("/tests/article");
  const article = page
    .getByTestId("article-background-and-label")
    .getByRole("article", { name: "A post" });

  await expect(article).toHaveJSProperty("tagName", "ARTICLE");
  await expect(article).not.toHaveAttribute("as");
  await expect(article).toHaveCSS(
    "background-color",
    await resolvedColor(page, "var(--theme-color-surface-container)")
  );
});
