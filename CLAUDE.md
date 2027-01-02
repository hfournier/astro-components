# CLAUDE.md

Guidance for AI agents working in this repo.

## Agent skills

### Issue tracker

Issues and specs live as GitHub issues, managed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Adding a component

`docs/agents/adding-a-component.md` lists the files a new component needs, what goes in its docs, how its tests are written, and what to run before a pull request. Read it before adding, renaming or removing one.

### Triage labels

Default canonical vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Material 3 reference

`docs/m3-documentation-links.md` lists every page on m3.material.io. Check it for the page that settles a design or implementation question. The pages render client-side, so read them with Playwright rather than a plain fetch, including image alt text, which often carries guidance the prose doesn't.

### Modern Web Guidance

Before writing or changing a component's script, or using a newer browser feature, search Chrome's Modern Web Guidance for the task, then read the guides that fit:

```sh
pnpm dlx modern-web-guidance@latest search "dismiss dialog on outside click" --telemetry=false
pnpm dlx modern-web-guidance@latest retrieve light-dismiss-a-dialog --telemetry=false
```

Treat a guide as a second opinion, even where it says "MANDATORY": the M3 Specs and this repo's ADRs win. Its browser support advice assumes older browsers than ours, so follow ADR-0054 instead (current browsers, no polyfills). Keep project details out of the search text.

## Package manager

This repo uses `pnpm`. Use `pnpm <script>` (e.g. `pnpm test`, `pnpm dev`) and `pnpm dlx` in place of `npm run` / `npx`.

## Running the test suite

While working on a component, run `pnpm test:quick <spec path>`: Chromium only, with the axe scan. The full three-browser suite takes about 9 minutes (the quick run about 3) and runs in CI on every pull request, though not again on `main` (ADR-0019, ADR-0053), so run it locally only before opening a PR that touches cross-browser behaviour (layout, anchor positioning, popovers, dialogs).

Astro 7 auto-detects an AI-agent shell and silently runs `astro dev`/`pnpm dev` as a detached background daemon instead of a normal foreground process. This breaks Playwright's `webServer` process tracking (`pnpm test` fails with `Error: Process from config.webServer exited early`), especially after a manual `astro dev` invocation left a daemon registered. If `pnpm test` fails with that error:

1. `pnpm dlx astro dev stop` to clear any registered daemon.
2. Run tests with `ASTRO_DEV_BACKGROUND=1 pnpm test` — this env var (normally set by Astro itself on its background child) skips the agent auto-detection, so `astro dev` runs as a normal long-lived foreground process the way Playwright expects.
