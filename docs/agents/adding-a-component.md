# Adding a component

The files a new component needs, in the order to write them. `<Name>` is its name in PascalCase, noun first (`ProgressLinear`, `DialogConfirm`), and `<id>` is that name in kebab case (`progress-linear`). Copy from a similar component that already exists. The terms are defined in `CONTEXT.md`.

## Files

| File                                  | Needed                                               |
| ------------------------------------- | ---------------------------------------------------- |
| `src/components/<Name>.astro`         | always                                               |
| `src/docs/<id>/documentation.mdx`     | always                                               |
| `src/docs/<id>/usage.mdx`             | always                                               |
| `src/docs/<id>/when-to-use.mdx`       | when it's easily confused with another component      |
| `src/docs/<id>/accessibility.mdx`     | when whoever uses it has something to do or know     |
| `src/docs/<id>/example-NN-<slug>.mdx` | one for each variant or scenario worth showing       |
| `src/tests/<id>.mdx`                  | always, unless another component's page tests it     |
| `src/tests/<Name>.spec.ts`            | with its test page                                   |
| `src/i18n/<id>.ts`                    | when it has words of its own (ADR-0051)              |

Everything else finds the component from these: the site's navigation, the home page's table, `/llms.txt`, the Markdown docs, the registry, and the components MDX pages can use. The README's list is the one to edit. `src/internal/component-lists.spec.ts` fails until it's there, and prints the line it should have.

## The component

- It sits flat in `src/components/`, importing other components as `./<Name>.astro` and shared files as `../types` and `../utils`, because people copy it into their own project (ADR-0013). It can't import from `src/internal/`.
- Look up the M3 Specs page in `docs/m3-documentation-links.md` first. Its values win over Compose's. Build only the parts M3 has.
- Props are named by ADR-0001: `show*`, `is*` and `has*` for booleans, and `variant` for the alternatives M3 names, such as `filled` or `outlined`. Size, shape and other independent choices each get a prop of their own.
- A prop with a fixed set of values throws an error for any other, and every number prop for one out of range: M3's range, or what the underlying attribute allows (ADR-0021). Add a case for each to `src/pages/tests/component-props.astro` and `src/tests/ComponentProps.spec.ts`.
- Style it with Tailwind classes. A `<style>` block holds only what classes handle badly: state that styles other parts, the component's own `--ac-<component>-*` roles, and transitions that mix springs (ADR-0020). Colors come from color roles, never palette steps.
- Focus, selection and every control have to show in forced colors too, where shadows and backgrounds disappear (ADR-0055).
- A new icon needs its SVG in `src/assets/svgs/` and its name in `src/svgs/icon-names.ts`.

## Its docs

`documentation.mdx` has these fields, checked by the schema in `src/content.config.ts`. Nothing compares `props` with the component's own `Props`, so check them yourself.

| Field         | What it's for                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `name`        | `<Name>`, exactly                                                                                                              |
| `description` | What it is. `/llms.txt` and the registry use its first paragraph, so that has to make sense alone                              |
| `category`    | Its group in the navigation and the README: one of `componentCategories` in `src/types.ts`, after MDN's groups (ADR-0011)      |
| `role`        | `pattern` if people use it directly, `primitive` if several components build on it, `internal` if it's only a part of the components in `parents` |
| `meta`        | The page's `title` (60 characters at most) and `description` (160)                                                             |
| `mdn`         | The MDN page of the element it wraps, if it wraps one                                                                          |
| `extends`     | Where its other props come from: `kind: element` with the `tag`s, or `kind: component` with the `name` it builds on            |
| `parents`     | The only components it can be used in, such as Tabs for Tab. For an internal component, those that render it                   |
| `props`       | Its own props only, not those `extends` covers. Say which values fail the build                                                |
| `slots`       | Each slot, `default` included. Its `kind` is `any`, `text` or `component`, which names the component that goes in it, with `multiple: true` if it takes more than one. The registry installs that component too |
| `cssProps`    | The CSS custom properties people can set                                                                                       |
| `rules`       | Mistakes someone would plausibly make that types can't catch, each a `do` or `dont` (ADR-0057)                                 |

The body is for other guidance, such as choosing a variant, and starts with an h2. `when-to-use.mdx` and `accessibility.mdx` have no fields and no heading of their own, as the page adds it (ADR-0017). Agents get all three as they're written, so keep them to Markdown, with any component in a code block (ADR-0058).

`usage.mdx` and each example have a `title`, a `description` and a body, shown both rendered and as code. They're written for the reader: short, realistic, and without test ids. They and the test pages can use any component without importing it. For usage that can't be shown live, set `show` to `code-only` or `none`.

## Its tests

Specs run against test pages, never the docs (ADR-0015).

- `src/tests/<id>.mdx` has a `title` and a `description`. Each case on it is a `Section` with `data-testid="<id>-<case>"`, and the spec finds it with `page.getByTestId()`.
- A case that throws, or can't sit in a `Section`, gets an `.astro` page in `src/pages/tests/`.
- Import `test` and `expect` from `./support/a11y-fixture`, not `@playwright/test`. It scans the page with axe after each test, in the state the test leaves it, so end a test with the menu or dialog open to have that scanned.
- Use the helpers in `src/tests/support/helpers.ts` for colors and boxes, rather than writing color values into a spec.
- Some specs cover many components from a list, so add yours where it applies:
  - `ForcedColors.spec.ts`: a state or surface shown by a fill or a shadow
  - `OverlayScroll.spec.ts`: a modal overlay
  - `OverlayLandmarks.spec.ts` and its page, `src/pages/tests/overlay-landmarks.astro`: an overlay with a `<header>` or `<footer>`
- Test the keyboard, and go through `docs/accessibility-checklist.md` for what axe can't see.
- The docs page needs no spec: `DocsPages.spec.ts` visits every one.

## Before opening a pull request

Run the checks first, then the specs on their own. Checks running alongside them make the dev server reload pages, which fails tests at random.

```sh
pnpm check
pnpm lint
pnpm lint:tailwind
pnpm format:check
pnpm build
pnpm test:quick src/tests/<Name>.spec.ts src/internal src/svgs src/tests/ComponentProps.spec.ts
```

Add any of the shared specs above that you changed.

`CLAUDE.md` says when to run the full suite. If you made a decision that's hard to reverse or would surprise someone, record it in `docs/adr/`, and add any new term to `CONTEXT.md`.
