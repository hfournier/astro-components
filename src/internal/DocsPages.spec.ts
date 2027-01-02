import { existsSync, readdirSync } from "node:fs";
import { test, expect } from "../tests/support/a11y-fixture";

// Component specs drive the /tests pages, not the docs (ADR-0015), so this is the one spec that
// visits each component's docs page: the a11y fixture's axe scan runs on each, catching an example
// that breaks accessibility. An example that throws already fails the build. The ids come from the
// components collection's files (src/docs/<id>/documentation.mdx), so a new component is covered
// without touching this file.
const docsDir = new URL("../docs/", import.meta.url);
const componentIds = readdirSync(docsDir, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      existsSync(new URL(`${entry.name}/documentation.mdx`, docsDir))
  )
  .map((entry) => entry.name)
  .sort();

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "the axe scan it's for runs in Chromium only"
);

test.describe("Docs pages", () => {
  for (const id of componentIds) {
    test(`/components/${id} renders and passes axe`, async ({ page }) => {
      const response = await page.goto(`/components/${id}`);
      expect(response?.status()).toBe(200);
      // first: the page's title (Heading's own examples include an h1)
      await expect(
        page.getByRole("heading", { level: 1 }).first()
      ).toBeVisible();

      // Links to other components, such as those its slots take, go to pages that exist
      const linkedIds = await page
        .getByRole("main")
        .first()
        .locator('a[href^="/components/"]')
        .evaluateAll((links) =>
          links.map(
            (link) => (link as HTMLAnchorElement).pathname.split("/")[2]
          )
        );
      expect(linkedIds.filter((id) => !componentIds.includes(id))).toEqual([]);
    });
  }

  // Tabs' page has every section: When to use it and Accessibility from their own files, Usage, Do
  // and don't, its documentation.mdx body (Primary or secondary...), Properties, Slots and Examples
  test("sections render in a fixed order, matching the table of contents", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/components/tabs");

    // Overview, the first link, goes to the top of the page, so it's left out
    const toc = await page
      .getByRole("navigation", { name: "Table of contents" })
      .getByRole("link")
      .evaluateAll((anchors) => {
        const entries = anchors.slice(1).map((a) => ({
          text: a.textContent!.trim(),
          target: document.getElementById(
            decodeURIComponent((a as HTMLAnchorElement).hash.slice(1))
          ),
        }));
        return entries.map(({ text, target }, i) => {
          const previous = entries[i - 1]?.target;
          return {
            text,
            targetText: target?.textContent?.trim(),
            followsPrevious:
              !previous ||
              (!!target &&
                !!(
                  previous.compareDocumentPosition(target) &
                  Node.DOCUMENT_POSITION_FOLLOWING
                )),
          };
        });
      });

    for (const { text, targetText, followsPrevious } of toc) {
      expect(targetText, text).toBe(text);
      expect(followsPrevious, text).toBe(true);
    }

    const sections = [
      "When to use it",
      "Usage",
      "Do and don't",
      "Primary or secondary",
      "Accessibility",
      "Properties",
      "Slots",
      "Examples",
    ];
    expect(
      toc.map(({ text }) => text).filter((text) => sections.includes(text))
    ).toEqual(sections);
  });

  test("a component's rules are listed under Do and Don't", async ({
    page,
  }) => {
    await page.goto("/components/button");

    const dos = page.getByRole("list", { name: "Do", exact: true });
    const donts = page.getByRole("list", { name: "Don't", exact: true });

    // Inline Markdown in a rule is rendered
    await expect(
      dos.getByRole("listitem").filter({ hasText: "submits a form" })
    ).toContainText('Pass type="submit"');
    await expect(
      dos.locator("code", { hasText: 'type="submit"' })
    ).toBeVisible();

    await expect(
      donts.getByRole("listitem").filter({ hasText: "inside a link" })
    ).toBeVisible();
    await expect(
      dos.getByRole("listitem").filter({ hasText: "inside a link" })
    ).toHaveCount(0);
  });

  test("a component without rules has no Do and don't section", async ({
    page,
  }) => {
    await page.goto("/components/divider");
    await expect(
      page.getByRole("heading", { name: "Do and don't" })
    ).toHaveCount(0);
  });

  // The components whose mistakes types can't catch (#65, ADR-0057)
  for (const id of [
    "article",
    "aside",
    "base-wrapper",
    "button",
    "dialog",
    "dialog-acknowledge",
    "dialog-confirm",
    "dialog-fullscreen",
    "figure",
    "footer",
    "header",
    "main",
    "popover",
    "section",
    "surface",
    "tab",
    "tab-list",
    "tab-panels",
    "tabs",
  ]) {
    test(`/components/${id} has rules`, async ({ page }) => {
      await page.goto(`/components/${id}`);
      await expect(
        page.getByRole("heading", { level: 2, name: "Do and don't" })
      ).toBeVisible();
    });
  }
});
