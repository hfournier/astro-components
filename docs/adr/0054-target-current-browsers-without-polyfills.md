# Components target current browsers, without polyfills

The components rely on features that only recently reached every browser, such as anchor positioning and invoker commands, but nothing recorded which browsers they support. `docs/modern-css.md` had to infer it from the code. Tools need it stated too: Modern Web Guidance assumes "Baseline Widely available" when a project names no target, and so recommends polyfills for features the components already depend on.

We decided:

1. **The target is the current stable Chrome, Edge, Firefox and Safari.** The suite's Chromium, Firefox and WebKit stand in for them (ADR-0002).
2. **A feature every target browser has can be relied on,** with no fallback for older versions, even if it's only Baseline "newly available".
3. **A feature some target browsers lack needs a fallback where behaviour or accessibility depends on it.** The fallback runs only where the feature is missing, and goes once every target browser has the feature. `closeOnScrimClick`, which stands in for `closedby` in Safari, is the model.
4. **A purely visual feature can go without a fallback,** if the component still looks right and works without it, as `Fab`'s `interpolate-size` does.
5. **No polyfills.** The components ship no runtime dependencies, and everyone who copies one would have to add the polyfill too. A fallback is a few lines of our own, or the feature waits.

We rejected "Baseline Widely available", which asks for 30 months of support in every browser. It would rule out anchor positioning, which menus and tooltips are built on.

## Consequences

Someone on an older browser may get a menu in the wrong place, or a button that does nothing. A project that has to support older browsers needs its own polyfills.

Playwright's WebKit isn't Safari and can have a feature before Safari ships it. Check a feature's support in MDN or webstatus.dev, not only by a passing test.
