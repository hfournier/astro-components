# In forced colors, outlines, borders and system colors stand in for shadows and backgrounds

> **Extends ADR-0003**: the visible focus indicator it asks for has to show in forced colors too.

In forced colors mode (Windows contrast themes), the browser replaces every color with the person's own few, and drops box shadows. The components draw their focus rings with box shadows, and selection and some whole controls with background colors. So on 14 of the 59 test pages, focusing at least one control changed nothing on screen, tabs didn't show which was selected, and a slider couldn't be seen at all (#343). The axe scans run in normal colors, so nothing reported it.

We decided:

1. **The mode is supported: focus, state and every control can be seen in it.** M3's look isn't the aim there, the person's theme is, so the components keep the browser's colors wherever those are enough. `forced-color-adjust: none` is only for a part that has to show its own color.
2. **A focus ring has an outline beside it.** Each `<variant>:ring-3` goes with the same variant of `forced-focus-ring`, or `forced-focus-ring-inset` for an inset ring: utilities in `theme.css` that draw a 3px outline in `Highlight`, only in forced colors. An indicator that's already an outline needs nothing. Slider's ring is in its `<style>` block, so its outline is too.
3. **What a background color says is said by a border, an outline or a system color.** `Highlight` with `HighlightText` marks what's selected, `ButtonText` or `CanvasText` draws a control's parts, and `GrayText` a disabled one. A selected element's fill is the `forced-selected` utility, beside the variant that colors it otherwise. They go in Tailwind's `forced-colors:` variant, or in a `@media (forced-colors: active)` rule where the component's `<style>` block already sets the state (ADR-0020).
4. **A fill opts out with `forced-color-adjust: none`.** Chromium paints the page's background behind text in this mode, so `HighlightText` on `Highlight` would be hidden. Everything inside `forced-selected` takes its text color, except a badge, which has system colors of its own. A selected list item is outlined instead, as a fill would hide the control in it.
5. **A surface or a button set apart by its color or shadow has an edge**: `forced-edge`, a 1px `CanvasText` outline that moves nothing. Where the surface's own parts are stacked over it, such as a pinned header, they'd cover the outline, so it's a border instead.
6. **`expectFocusRing` checks the outline too,** so each spec that checks a ring checks it in forced colors as well.

We rejected a transparent outline beside each ring, which the mode would color in by itself. It would be there in normal colors too, and takes the text's color, so it's harder to tell from a border. We also rejected replacing every ring with an outline. It would work in both modes, but it can't draw the 2px gap in the wrapper's color that a ring has over other content, and would redraw every component to fix one mode.

## Consequences

Point 2 is done with this ADR. Point 3 followed for the controls that couldn't be seen or read (Checkbox, RadioButton, Switch, Slider and ProgressLinear), then for selected states, and last for edges and the other parts drawn with a background. `ForcedColors.spec.ts` checks these.

A new component's ring needs its `forced-focus-ring` class. Leaving it out fails any spec that calls `expectFocusRing`.

Playwright emulates the mode. It doesn't replace looking at a page in a real contrast theme.
