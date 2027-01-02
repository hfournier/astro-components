# astro-m3-components

An open-source library of accessible, copy-paste Astro + Tailwind components
styled after [Material 3](https://m3.material.io), published as a documentation
site. Each component's source is meant to be copied straight into your own
project rather than installed as a package dependency, so there's no upstream
link to keep in sync.

The [site's home page](https://astro-m3-components.netlify.app/) has the full **getting started** guide: requirements,
which files to copy, how to set up the theme and generate your own colors, and
which components depend on which. Components install with one command from the
site's [shadcn registry](https://astro-m3-components.netlify.app/r/registry.json)
(ADR-0059). For coding agents, the site also has
[`/llms.txt`](https://astro-m3-components.netlify.app/llms.txt), with the theming
rules and a link to every component's docs as Markdown (`/components/<id>.md`),
and an [agent skill](https://astro-m3-components.netlify.app/skill.md) to save in
a project that uses the components. The summary below is for working on this
repo itself.

## What's here

Components live flat in `src/components/`, laid out exactly as they'd sit in
your own project, so you can copy them as-is. Each component's documentation
lives in a folder of its own under `src/docs/`, and its tests in `src/tests/`:

```
src/components/Button.astro         # the component itself
src/docs/button/
├── documentation.mdx               # name, description, role, category, prop manifest, slots, rules
├── usage.mdx                       # baseline usage: prose + a live preview/source pair
├── accessibility.mdx               # optional: the Accessibility section (when-to-use.mdx likewise)
└── example-01-variants.mdx         # one file per named variant/scenario
src/tests/
├── button.mdx                      # test page at /tests/button: the cases the spec runs against
└── Button.spec.ts                  # Playwright + axe-core tests
```

`documentation.mdx` holds structured, machine-checkable frontmatter (props,
slots, `role: primitive | pattern | internal`, `category`, an optional `mdn`
link, optional do / don't `rules`, ...) consumed by both the component's page and
a coding agent; its
MDX body holds the component's own guidance prose. The When to use it and
Accessibility sections live in the optional sibling `when-to-use.mdx` and
`accessibility.mdx`, which the page places in a fixed order, and live examples
in `usage.mdx` and `example-*.mdx`. See [`CONTEXT.md`](./CONTEXT.md) for the
full vocabulary (tokens, color roles, variants, background roles, component
roles) and [`docs/adr/`](./docs/adr) for the design decisions behind it.

### Components

Each links to its page on the site. Internal components, which only the
component that renders them uses, are left out. To add one, see
[`docs/agents/adding-a-component.md`](./docs/agents/adding-a-component.md).

- **Base:** [BaseButton](https://astro-m3-components.netlify.app/components/base-button), [BaseChip](https://astro-m3-components.netlify.app/components/base-chip), [BaseOverlay](https://astro-m3-components.netlify.app/components/base-overlay), [BaseTextField](https://astro-m3-components.netlify.app/components/base-text-field), [BaseWrapper](https://astro-m3-components.netlify.app/components/base-wrapper)
- **Content sectioning:** [AppBar](https://astro-m3-components.netlify.app/components/app-bar), [AppBarSearch](https://astro-m3-components.netlify.app/components/app-bar-search), [Aside](https://astro-m3-components.netlify.app/components/aside), [Card](https://astro-m3-components.netlify.app/components/card), [Footer](https://astro-m3-components.netlify.app/components/footer), [Header](https://astro-m3-components.netlify.app/components/header), [Heading](https://astro-m3-components.netlify.app/components/heading), [Main](https://astro-m3-components.netlify.app/components/main), [NavBar](https://astro-m3-components.netlify.app/components/nav-bar), [NavBarItem](https://astro-m3-components.netlify.app/components/nav-bar-item), [NavDrawer](https://astro-m3-components.netlify.app/components/nav-drawer), [NavRail](https://astro-m3-components.netlify.app/components/nav-rail), [NavRailItem](https://astro-m3-components.netlify.app/components/nav-rail-item), [NavRailSubItems](https://astro-m3-components.netlify.app/components/nav-rail-sub-items), [Section](https://astro-m3-components.netlify.app/components/section), [SheetBottom](https://astro-m3-components.netlify.app/components/sheet-bottom), [SheetSide](https://astro-m3-components.netlify.app/components/sheet-side)
- **Forms:** [Button](https://astro-m3-components.netlify.app/components/button), [ButtonGroup](https://astro-m3-components.netlify.app/components/button-group), [ButtonGroupConnected](https://astro-m3-components.netlify.app/components/button-group-connected), [ButtonIcon](https://astro-m3-components.netlify.app/components/button-icon), [ButtonSplit](https://astro-m3-components.netlify.app/components/button-split), [Checkbox](https://astro-m3-components.netlify.app/components/checkbox), [ChipAssist](https://astro-m3-components.netlify.app/components/chip-assist), [ChipFilter](https://astro-m3-components.netlify.app/components/chip-filter), [ChipGroup](https://astro-m3-components.netlify.app/components/chip-group), [ChipInput](https://astro-m3-components.netlify.app/components/chip-input), [ChipSuggestion](https://astro-m3-components.netlify.app/components/chip-suggestion), [DatePickerDocked](https://astro-m3-components.netlify.app/components/date-picker-docked), [DatePickerModal](https://astro-m3-components.netlify.app/components/date-picker-modal), [DatePickerRange](https://astro-m3-components.netlify.app/components/date-picker-range), [Fab](https://astro-m3-components.netlify.app/components/fab), [FabMenu](https://astro-m3-components.netlify.app/components/fab-menu), [FabMenuItem](https://astro-m3-components.netlify.app/components/fab-menu-item), [ListItemCheckbox](https://astro-m3-components.netlify.app/components/list-item-checkbox), [ListItemRadio](https://astro-m3-components.netlify.app/components/list-item-radio), [ListItemSwitch](https://astro-m3-components.netlify.app/components/list-item-switch), [MenuToggle](https://astro-m3-components.netlify.app/components/menu-toggle), [ProgressCircular](https://astro-m3-components.netlify.app/components/progress-circular), [ProgressLinear](https://astro-m3-components.netlify.app/components/progress-linear), [ProgressLoading](https://astro-m3-components.netlify.app/components/progress-loading), [RadioButton](https://astro-m3-components.netlify.app/components/radio-button), [Search](https://astro-m3-components.netlify.app/components/search), [Slider](https://astro-m3-components.netlify.app/components/slider), [Switch](https://astro-m3-components.netlify.app/components/switch), [TextField](https://astro-m3-components.netlify.app/components/text-field), [TextFieldChips](https://astro-m3-components.netlify.app/components/text-field-chips), [TimePicker](https://astro-m3-components.netlify.app/components/time-picker)
- **Inline text semantics:** [Badge](https://astro-m3-components.netlify.app/components/badge), [Link](https://astro-m3-components.netlify.app/components/link), [SkipToContent](https://astro-m3-components.netlify.app/components/skip-to-content)
- **Interactive elements:** [Carousel](https://astro-m3-components.netlify.app/components/carousel), [CarouselItem](https://astro-m3-components.netlify.app/components/carousel-item), [Details](https://astro-m3-components.netlify.app/components/details), [Dialog](https://astro-m3-components.netlify.app/components/dialog), [DialogAcknowledge](https://astro-m3-components.netlify.app/components/dialog-acknowledge), [DialogConfirm](https://astro-m3-components.netlify.app/components/dialog-confirm), [DialogFullscreen](https://astro-m3-components.netlify.app/components/dialog-fullscreen), [Menu](https://astro-m3-components.netlify.app/components/menu), [MenuGroup](https://astro-m3-components.netlify.app/components/menu-group), [MenuItem](https://astro-m3-components.netlify.app/components/menu-item), [MenuItemCheckbox](https://astro-m3-components.netlify.app/components/menu-item-checkbox), [MenuItemRadio](https://astro-m3-components.netlify.app/components/menu-item-radio), [ToolbarDocked](https://astro-m3-components.netlify.app/components/toolbar-docked), [ToolbarFloating](https://astro-m3-components.netlify.app/components/toolbar-floating)
- **SVG and MathML:** [Icon](https://astro-m3-components.netlify.app/components/icon)
- **Text content:** [Divider](https://astro-m3-components.netlify.app/components/divider), [List](https://astro-m3-components.netlify.app/components/list), [ListItem](https://astro-m3-components.netlify.app/components/list-item), [Popover](https://astro-m3-components.netlify.app/components/popover), [Snackbar](https://astro-m3-components.netlify.app/components/snackbar), [Tab](https://astro-m3-components.netlify.app/components/tab), [Tabs](https://astro-m3-components.netlify.app/components/tabs), [Tooltip](https://astro-m3-components.netlify.app/components/tooltip)

## Theme

Colors are Material 3 color roles generated by the theme generator page at
[`/colors`](https://astro-m3-components.netlify.app/colors/): pick a source color and a scheme variant, then copy the
generated CSS into `src/styles/colors.css`. Roles live in `:root` as
`--theme-color-<role>` with light and dark values (`light-dark()`, following the
OS color scheme); each key color's tonal palette is also available as Tailwind
colors (`bg-theme-primary-500`). Everything else (motion, elevation, the
component color roles that background roles re-point) is hand-written in
`src/styles/theme.css`. See [ADR-0012](./docs/adr/0012-material-3-color-roles.md).

## Project structure

```
/
├── src/
│   ├── assets/svgs/       # Material Symbols icon files used by Icon
│   ├── components/        # the components, flat, as they're copied into a project
│   ├── docs/              # one folder per component: documentation, usage, examples
│   ├── internal/          # docs-site rendering helpers (table of contents, code preview, MDX renderers, ...)
│   ├── i18n/              # the components' words, one file per component (snackbar.ts, ...), and the lookup (index.ts)
│   ├── layouts/           # BaseLayout.astro - header, nav rail and drawer, footer
│   ├── pages/             # routes: home, /components/[id] (and its .md), /llms.txt, /skill.md, /r/<name>.json (the registry), /colors (theme generator), /tests/[id]
│   ├── styles/            # global.css (entry point), colors.css (generated M3 colors), theme.css (hand-written tokens)
│   ├── svgs/              # icon name list (SvgIconNameTypes) and the SVG loader Icon uses
│   ├── tests/             # test pages (rendered at /tests/<id>), the specs that drive them, fixtures, and the shared Playwright harness (support/)
│   ├── wip/               # components in progress, not yet documented
│   ├── content.config.ts  # Zod schemas for the components/usage/examples/tests content collections
│   ├── types.ts           # shared prop types (background roles, variants, ...)
│   ├── shapes.ts          # M3's shapes and morphs, ported from AndroidX graphics-shapes; generates ProgressLoading.css
│   └── utils.ts           # shared helpers (current-path matching, MDX paragraph unwrapping, ...)
├── docs/
│   ├── adr/               # architecture decision records
│   └── agents/            # conventions for AI coding agents working in this repo
└── CONTEXT.md             # domain vocabulary for the design system
```

## Commands

All commands are run with [pnpm](https://pnpm.io) from the root of the project:

| Command          | Action                                                   |
| :--------------- | :------------------------------------------------------- |
| `pnpm install`   | Install dependencies                                     |
| `pnpm dev`       | Start the local dev server at `localhost:4321`           |
| `pnpm build`     | Build the production site to `./dist/`                   |
| `pnpm preview`   | Preview the production build locally                     |
| `pnpm test`      | Run the Playwright + axe-core test suite                 |
| `pnpm lint`      | Lint with ESLint                                         |
| `pnpm format`    | Format with Prettier                                     |
| `pnpm astro ...` | Run Astro CLI commands (`astro check`, `astro add`, ...) |

### Testing

Tests run with Playwright across Chromium, Firefox, and WebKit, with
`@axe-core/playwright` scanning each page state the tests reach for WCAG 2.2 AA violations
(see [`docs/adr/0002-test-framework-and-a11y-tooling.md`](./docs/adr/0002-test-framework-and-a11y-tooling.md)
and [`docs/accessibility-checklist.md`](./docs/accessibility-checklist.md)).
Each component's `*.spec.ts` sits in `src/tests/` beside its test page, which
holds the cases it runs against; specs never target the docs examples, and one
smoke spec (`src/internal/DocsPages.spec.ts`) checks every docs page with axe
(see [`docs/adr/0015-specs-drive-test-pages.md`](./docs/adr/0015-specs-drive-test-pages.md)).
The suite runs in light mode only.

## Stack

[Astro](https://astro.build) 7, [Tailwind CSS](https://tailwindcss.com) 4,
[tailwind-merge](https://github.com/dcastil/tailwind-merge), TypeScript,
MDX-backed content collections for the documentation, and
[`@poupe/material-color-utilities`](https://www.npmjs.com/package/@poupe/material-color-utilities)
for the theme generator.

## License

[MIT](./LICENSE)
