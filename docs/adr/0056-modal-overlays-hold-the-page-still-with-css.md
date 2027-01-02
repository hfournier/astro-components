# Modal overlays hold the page still with CSS, where the browser can

`showModal()` makes the page inert, but a wheel, a swipe or Page Down still scrolled it behind every modal dialog and sheet (#349). Chrome's Modern Web Guidance holds it with `overscroll-behavior: contain` on the dialog and on its `::backdrop`, made a scroll container with `overflow: hidden` or `auto`.

We decided on that, as one rule in `theme.css` for every `dialog:modal`, rather than classes on each component. It reaches the dialog's panel too, as the sheets' `<dialog>` has `overflow: visible`, and only a scroll container holds a scroll. It's in the base layer, so a component's own class wins. The scrim has `auto`, which shows no scrollbar as it has no content: with `hidden`, Chromium still scrolled the page behind `SheetSide`.

We rejected hiding the page's overflow while a dialog is open. It works in Chromium, Firefox and WebKit, but where scrollbars take up space, the page's becomes a blank strip the scrim doesn't cover, and reserving its space shifts a page too short to have one, unless every page always keeps that space empty.

## Consequences

- Browsers that don't hold a scroll on a container with nothing to scroll behave as before. Playwright's Chromium 156 holds it; its WebKit 27.2 doesn't, nor does its Firefox 157. In Firefox Developer Edition 163, with a real mouse and a `hidden` scrim, it mostly holds, and now and then lets a scroll through.
- `OverlayScroll.spec.ts` runs in Chromium only, for that reason.
- Menus, popovers and other overlays that aren't modal leave the page free to scroll.
