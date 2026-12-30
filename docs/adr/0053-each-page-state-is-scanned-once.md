# Each page state is scanned once, and tests run where they can find something

> **Extends ADR-0019 and updates ADR-0002**: every test's page still gets an axe scan unless it opts out, but a state another test in the same run has scanned isn't scanned again. The full suite runs on pull requests only, in two jobs per browser.

CI had grown to about 25 minutes, set by its Chromium job: 25 minutes, against 13 to 14 for Firefox and WebKit, which don't scan. A scan takes 1.4 to 2.7 seconds locally and a page load 0.15 to 0.3. Many tests only read their page, so the same page at rest was scanned again and again, along with the site's own navigation, header and footer around it. The suite then ran a second time on each merge.

We decided:

1. **A page state is scanned once per run.** After each test the fixture takes a fingerprint of the page (`src/tests/support/axe-once.ts`): its markup, every element's box, colors and visibility, what's hovered, focused or open, form values, the window's size and the color scheme. The first test to leave a page in a state scans it. A hover, an open menu or dark mode is another state, so it gets its own scan. We rejected marking tests as at rest by hand, which would let a wrong mark hide a failure. A state's scan that fails fails the test that ran it, and only that one.
2. **A component's test page is scanned without the site's layout.** `BaseLayout`'s rail, drawer, header and footer are left out on the MDX pages in `src/tests/`. The docs pages' smoke spec still scans them, as do the specs of the rail, drawer and skip link. The standalone pages under `src/pages/tests/` are scanned whole.
3. **Tests that only Chromium can fail run only there.** That's the docs smoke spec and Button's hover contrast tests, which are there for the scan, and `ComponentProps.spec.ts` and `icon-names.spec.ts`, which check what the server renders and files on disk. The pure-function specs already did this.
4. **The suite runs on pull requests, not again on `main`.** Typecheck, lint, format and build still run on both.
5. **Each browser's tests are split over two jobs.**

## Consequences

A pull request that's behind `main` is tested as GitHub merges it when its checks run, so changes merged after that aren't tested with it. Update a branch that's fallen behind before merging it.

A fingerprint is per run and per job, so a state both of a browser's jobs reach is scanned in each. A test whose scan was skipped has an `axe` annotation in the report saying so.
