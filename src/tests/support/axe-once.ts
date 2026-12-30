import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page, TestInfo } from "@playwright/test";

/**
 * A fingerprint of everything on the page axe can judge (ADR-0053): the body's markup, each form
 * control's state, which elements are hovered, focused or open, each element's box, colors and
 * visibility, its pseudo-elements' too, and the window and media it's shown in. Two tests ending
 * on the same fingerprint would get the same scan. Anything that differs, even in a way axe
 * wouldn't notice, only costs an extra scan.
 */
async function fingerprint(page: Page): Promise<string> {
  const state = await page.evaluate(() => {
    const styles = [
      "color",
      "background-color",
      "background-image",
      "opacity",
      "visibility",
      "display",
      "font-size",
      "font-weight",
      "text-shadow",
      "z-index",
    ];
    const read = (el: Element, pseudo?: string) => {
      const style = getComputedStyle(el, pseudo);
      return styles.map((property) => style.getPropertyValue(property));
    };
    const elements = [document.documentElement, document.body].concat([
      ...document.body.querySelectorAll<HTMLElement>("*"),
    ]);
    return JSON.stringify([
      location.href,
      document.title,
      innerWidth,
      innerHeight,
      ["(prefers-color-scheme: dark)", "(prefers-reduced-motion: reduce)"].map(
        (query) => matchMedia(query).matches
      ),
      [...document.documentElement.attributes].map((a) => [a.name, a.value]),
      document.body.outerHTML,
      elements.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [
          [x, y, width, height].map(Math.round),
          read(el),
          read(el, "::before"),
          read(el, "::after"),
          [":hover", ":focus", ":focus-visible", ":popover-open", ":modal"].map(
            (state) => el.matches(state)
          ),
          el instanceof HTMLInputElement
            ? [el.value, el.checked, el.indeterminate]
            : null,
        ];
      }),
    ]);
  });

  // Generated ids are new on every load, so each is replaced by the order it first appears in
  const ids = new Map<string, number>();
  const stable = state.replace(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
    (id) => {
      if (!ids.has(id)) ids.set(id, ids.size);
      return `id-${ids.get(id)}`;
    }
  );
  return createHash("sha256").update(stable).digest("hex");
}

/**
 * Runs `scan` unless another test in this run has claimed the page's current state. Workers are
 * separate processes, so a claim is a file, in the output folder Playwright empties at the start
 * of each run. A scan that throws gives its claim up, and a claim's own test always scans again,
 * so a retry never passes on the strength of its own failed or interrupted attempt.
 */
export async function scanOnce(
  page: Page,
  testInfo: TestInfo,
  scan: () => Promise<void>
): Promise<void> {
  const claims = join(testInfo.project.outputDir, ".axe-scanned");
  mkdirSync(claims, { recursive: true });
  const claim = join(claims, await fingerprint(page));

  try {
    // wx: fails if the file exists, so only one of two workers racing for a state gets it
    writeFileSync(claim, testInfo.testId, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    if (readFileSync(claim, "utf8") !== testInfo.testId) {
      testInfo.annotations.push({
        type: "axe",
        description: "Not scanned: another test scans this same page state",
      });
      return;
    }
  }

  try {
    await scan();
  } catch (error) {
    rmSync(claim, { force: true });
    throw error;
  }
}
