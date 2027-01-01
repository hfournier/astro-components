import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** A CSS color value (usually a `var(--theme-color-*)` role) as the browser resolves it on the page. */
export async function resolvedColor(
  page: Page,
  cssValue: string
): Promise<string> {
  return page.evaluate((value) => {
    const probe = document.createElement("div");
    probe.style.color = value;
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, cssValue);
}

/** A color custom property as it resolves inside `el`, where a BaseWrapper may have overridden it. */
export const colorInside = (el: Locator, property: string) =>
  el.evaluate((node, p) => {
    const probe = document.createElement("div");
    probe.style.color = `var(${p})`;
    node.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, property);

export async function box(target: Locator) {
  const rect = await target.boundingBox();
  if (!rect) throw new Error("element has no bounding box");
  return rect;
}

/**
 * Whether an element casts no shadow: `none`, or only transparent layers (Tailwind's shadow
 * utilities always stack its ring and shadow layers, transparent while unused).
 */
export const castsNoShadow = (target: Locator) =>
  target.evaluate((el) => {
    const shadow = getComputedStyle(el).boxShadow;
    return (
      shadow === "none" ||
      shadow
        .split(/,(?![^(]*\))/)
        .every((layer) => /rgba\(0, 0, 0, 0\)|\/ 0\)/.test(layer))
    );
  });

/** Waits for the page's finite animations and transitions, so boxes measured after it are at rest. */
export const settled = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().endTime !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    )
  );

/**
 * Clicks a button that closes its dialog and opens the dialog again straight away, as a script
 * can: before the closing's `close` event, which is waited for here.
 */
export const closeAndReopen = (button: Locator) =>
  button.evaluate(async (el) => {
    const dialog = el.closest("dialog")!;
    const closed = new Promise((resolve) =>
      dialog.addEventListener("close", resolve, { once: true })
    );
    (el as HTMLButtonElement).click();
    if (dialog.open) throw new Error("The button didn't close its dialog");
    dialog.showModal();
    await closed;
  });

/**
 * Replaces every wavy progress indicator on the page with one undrawn copy of `root`, named
 * `name`, in `root`'s place, a few frames after the others have gone so nothing is still drawing.
 */
export const replaceWavyIndicatorsWithCopy = (root: Locator, name: string) =>
  root.evaluate(async (el, name) => {
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelector("progress")!.setAttribute("aria-label", name);
    copy.querySelectorAll("path").forEach((path) => path.removeAttribute("d"));
    const parent = el.parentElement!;
    document
      .querySelectorAll(
        '[data-ac-progress-linear-shape="wavy"], [data-ac-progress-circular-shape="wavy"]'
      )
      .forEach((wavy) => wavy.remove());
    for (let frames = 0; frames < 3; frames++)
      await new Promise(requestAnimationFrame);
    parent.append(copy);
  }, name);

/** Moves the whole page below the viewport, by a spacer above it; a locator scrolls it back. */
export const pushPageOffScreen = (page: Page) =>
  page.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "300vh";
    document.body.prepend(spacer);
    window.scrollTo({ top: 0, behavior: "instant" });
  });

/** Removes every wavy progress indicator but those named `names`. */
export const keepOnlyWavyIndicators = (page: Page, names: string[]) =>
  page.evaluate((names) => {
    document
      .querySelectorAll(
        '[data-ac-progress-linear-shape="wavy"], [data-ac-progress-circular-shape="wavy"]'
      )
      .forEach((wavy) => {
        const name = wavy.querySelector("progress")!.getAttribute("aria-label");
        if (!names.includes(name!)) wavy.remove();
      });
  }, names);

/**
 * How many times the page calls `getComputedStyle` over a few frames, after giving work already
 * under way a few frames to end: 0 when nothing is drawing per frame.
 */
export const styleReadsOverFrames = (page: Page) =>
  page.evaluate(async () => {
    const frames = async (count: number) => {
      for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
    };
    await frames(5);
    const original = window.getComputedStyle;
    let reads = 0;
    window.getComputedStyle = (...args) => {
      reads++;
      return original.apply(window, args);
    };
    await frames(10);
    window.getComputedStyle = original;
    return reads;
  });

/** The box of an element's own text: its first non-empty direct text node. */
export const textBox = (target: Locator) =>
  target.evaluate((el) => {
    const text = [...el.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
    );
    if (!text) throw new Error("element has no text of its own");
    const range = document.createRange();
    range.selectNodeContents(text);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  });

/**
 * Asserts the focused `target` shows the theme focus ring in the focus-ring-on-bg color it
 * inherits. This is the one place that knows how the ring is drawn: as Tailwind's ring
 * box-shadows, either ring-offset-2 + ring-3 (a 2px spread in the wrapper's background, then
 * the ring color out to 5px) or, `inset`, a single 3px inset spread. `pseudo` reads it off a
 * pseudo-element instead. It then checks the outline that stands in for the ring in forced colors.
 * The caller focuses the target; the ring transitions in, so this polls.
 */
export async function expectFocusRing(
  target: Locator,
  { inset = false, pseudo }: { inset?: boolean; pseudo?: "::after" } = {}
): Promise<void> {
  const parent = target.locator("..");
  const ring = await colorInside(parent, "--theme-color-focus-ring-on-bg");
  const expected = inset
    ? `${ring} 0px 0px 0px 3px inset`
    : `${await colorInside(parent, "--theme-color-wrapper-bg")} 0px 0px 0px 2px, ${ring} 0px 0px 0px 5px`;

  await expect
    .poll(() =>
      target.evaluate(
        (el, p) => getComputedStyle(el, p ?? null).boxShadow,
        pseudo
      )
    )
    .toContain(expected);

  // Forced colors drop box shadows, so the ring is an outline there (ADR-0055)
  const page = target.page();
  await page.emulateMedia({ forcedColors: "active" });
  await expect
    .poll(() =>
      target.evaluate((el, p) => {
        const style = getComputedStyle(el, p ?? null);
        return [style.outlineStyle, style.outlineWidth, style.outlineOffset];
      }, pseudo)
    )
    .toEqual(["solid", "3px", inset ? "-3px" : "2px"]);
  await page.emulateMedia({ forcedColors: null });
  // The colors transition back, so what's read next would be partway there
  await settled(page);
}

/**
 * The alpha of a computed color. M3's disabled colors are on-surface at 38%, 12% or 10%, which
 * Tailwind's `/38`-style modifiers mix in oklab, so specs compare them by alpha only.
 */
export const alpha = (color: string): number => {
  const match =
    color.match(/\/\s*([\d.]+)\)$/) ?? color.match(/rgba\(.*,\s*([\d.]+)\)$/);
  return match ? parseFloat(match[1]!) : 1;
};

/** An element's four corner radii: top-left, top-right, bottom-right, bottom-left. */
export const radii = (target: Locator) =>
  target.evaluate((el) => {
    const style = getComputedStyle(el);
    return [
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomRightRadius,
      style.borderBottomLeftRadius,
    ];
  });

/** One computed CSS property of an element. */
export const css = (target: Locator, property: string) =>
  target.evaluate(
    (el, p) => getComputedStyle(el).getPropertyValue(p),
    property
  );

// The theme's M3 elevation levels (theme.css). Tailwind inlines their tokens rather than defining
// them on the page, so a level is resolved from its value.
const ELEVATION = {
  1: "0 1px 2px 0 S30, 0 1px 3px 1px S15",
  2: "0 1px 2px 0 S30, 0 2px 6px 2px S15",
  3: "0 1px 3px 0 S30, 0 4px 8px 3px S15",
  4: "0 2px 3px 0 S30, 0 6px 10px 4px S15",
} as const;

/** An M3 elevation level's shadow as the browser resolves it, to find in an element's box-shadow. */
export const elevation = (page: Page, level: keyof typeof ELEVATION) =>
  page.evaluate((value) => {
    const tint = (percent: number) =>
      `color-mix(in srgb, var(--theme-color-shadow) ${percent}%, transparent)`;
    const probe = document.createElement("div");
    probe.style.boxShadow = value
      .replace("S30", tint(30))
      .replace("S15", tint(15));
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).boxShadow;
    probe.remove();
    return resolved;
  }, ELEVATION[level]);

/**
 * WCAG's contrast ratio between two opaque computed colors, such as `rgb(156, 63, 0)`. A
 * translucent one, such as a text button's transparent container, throws, as its ratio depends
 * on what's behind it.
 */
export const contrastRatio = (a: string, b: string): number => {
  for (const color of [a, b])
    if (alpha(color) < 1)
      throw new Error(`contrastRatio: ${color} isn't opaque`);
  const luminance = (color: string) => {
    const [r, g, b] = color
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map((c) => {
        const s = Number(c) / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};

/**
 * Asserts text selected in `target`, a text input, is highlighted in primary at 30% in light and
 * dark (ADR-0050), read off its ::selection. The selected text
 * keeps the input's own color, as ::selection sets none. Leaves the page in light.
 */
export async function expectSelectionHighlight(
  page: Page,
  browserName: string,
  target: Locator
): Promise<void> {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const primary = await resolvedColor(page, "var(--theme-color-primary)");
    const highlight = await target.evaluate(
      (el) => getComputedStyle(el, "::selection").backgroundColor
    );
    expect(highlight, `${colorScheme} highlight`).toBe(
      await resolvedColor(
        page,
        `color-mix(in srgb, ${primary} 30%, transparent)`
      )
    );
    expect(alpha(highlight), `${colorScheme} highlight's opacity`).toBeCloseTo(
      0.3
    );
    // Chromium reports the selection's color as the input's was before focus or the color scheme
    // last changed it, such as the time picker's on-surface before focus turns it primary, though
    // it paints the input's current color
    if (browserName === "chromium") continue;
    const [selected, own] = await target.evaluate((el) => [
      getComputedStyle(el, "::selection").color,
      getComputedStyle(el).color,
    ]);
    expect(selected, `${colorScheme} selected text`).toBe(own);
  }
  await page.emulateMedia({ colorScheme: "light" });
}

/**
 * Asserts no text in `targets`, controls such as buttons, can be selected: a double-click on each
 * selects nothing, and nor does a drag across them all, from just before the first into the last, as
 * a drag starting on a control selects nothing anyway, and one ending past the last could reach
 * text that's the reader's to select. The double-clicks click each
 * one twice, so `doubleClick: false` drags only, for a control that acts on a click, such as one
 * closing a dialog.
 */
export async function expectUnselectableText(
  page: Page,
  targets: Locator[],
  { doubleClick = true }: { doubleClick?: boolean } = {}
): Promise<void> {
  const selected = () =>
    page.evaluate(() => window.getSelection()?.toString().trim() ?? "");
  for (const target of doubleClick ? targets : []) {
    await target.dblclick();
    expect(await selected(), `${target} double-clicked`).toBe("");
  }
  const first = await box(targets[0]!);
  const last = await box(targets.at(-1)!);
  await page.mouse.move(first.x - 4, first.y + first.height / 2);
  await page.mouse.down();
  await page.mouse.move(last.x + last.width - 4, last.y + last.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  expect(await selected(), "dragged across").toBe("");
}
