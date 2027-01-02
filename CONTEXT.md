# Astro M3 Components

An open-source library of copy-paste Astro + Tailwind components. This context covers the design system that makes them look and behave consistently: the tokens, theming mechanism, accessibility bar, and documentation convention every component is built against.

## Language

**Token**:
A single named design decision (a color role, a radius, a duration, a font weight) exposed as a CSS custom property consumed through Tailwind's `@theme`, so changing one value anywhere restyles every component that uses it.
_Avoid_: variable, design value

**Base token**:
A token that a whole derived scale is computed from via `calc()` (or an equivalent CSS function), rather than a value declared independently. None exist at the moment: with the move to Material 3 the old ones (`--color-primary`, `--radius`) were removed, since the color roles are generated whole into `colors.css` and M3's corner sizes are fixed rather than scaled from one dial. `--font-weight-semibold` is not a base token, since nothing is derived from it.
_Avoid_: root token, primary token (ambiguous with the `primary` color role)

**Role token**:
A token named for the situation it's used in (`--theme-color-link-text`, `--theme-color-focus-ring-on-bg`) rather than the value it points at (`--theme-color-primary`, `--theme-color-secondary`), defined via `var()` onto a value-layer token of the same property, or derived from one, as `--theme-color-text-selection` is primary at 40% (ADR-0050). Lets a component author pick by intent instead of by magnitude. A container can re-point one for what it holds: [[BaseWrapper]] per [[Background role]], and ToolbarDocked the tonal toggle's (`--theme-color-tonal-toggle` and its kin) to its selected-button colors (ADR-0036). Distinct from a [[Base token]]: a base token is what a scale derives *from*, a role token is a second name layered *on top of* an already-derived scale.
_Avoid_: semantic token, alias (too generic — every token is technically a CSS alias)

**Theme**:
The complete set of token values active for a given site — what you get by editing `src/styles/theme.css` (hand-written tokens) and regenerating `src/styles/colors.css` (M3 color roles, from the generator at `/colors`). Swapping a theme changes appearance only; it never changes a component's markup, props, or behavior.
_Avoid_: skin, style

**Color role**:
One of Material 3's named colors (`primary`, `on-primary`, `secondary-container`, `surface-container-high`, `outline-variant`, ...), generated into `src/styles/colors.css` as `--theme-color-<role>` with light and dark values. Components draw only from roles, never from a tonal-palette step. Which roles a component uses is fixed by its [[Variant]] or [[Background role]], not exposed as a separate `color` prop.
_Avoid_: color scheme, palette (a palette is the tonal scale a role is picked from), `colors` (plural)

**Variant**:
A named alternative treatment of a component, selected via a `variant` prop, following M3's own names where M3 has them: Button's `elevated`/`filled`/`tonal`/`outlined`/`text`, Tabs' `primary`/`secondary`, Details' `outlined`/`plain`. A variant fixes the color roles, border and elevation together, as M3 defines them. Other independent axes (`size`, `shape`) get one prop each rather than being folded into `variant` as a compound value.
_Avoid_: style, mode, `color` (a variant is more than a color choice)

**Background role**:
The M3 color role a container paints behind its content, chosen with a `bgColor` prop (`surface-container-high`, `primary-container`, `inverse-surface`, `transparent`, ...). Choosing one also sets the matching "on" role for text and re-points the component color roles that must stay readable on it (`--theme-color-link-text`, `--theme-color-focus-ring-on-bg`, `--theme-color-on-bg-variant`). [[BaseWrapper]] owns the full set; overlays accept a narrower subset (`OverlayBgColorType`, `PopoverBgColorType`) limited to the surfaces M3 uses for them.
_Avoid_: background color, theme (a theme is the whole token set)

**Wrapper background**:
`--theme-color-wrapper-bg`: the color actually behind a piece of content, set by the nearest [[BaseWrapper]] with a non-`transparent` [[Background role]] (or the page surface outside any wrapper). Read by descendants that must match their surroundings, most often a focus ring's offset (`ring-offset-(--theme-color-wrapper-bg)`).
_Avoid_: parent background, surface (a surface is one specific role)

**BaseWrapper**:
The [[Primitive component]] that renders one of a fixed set of sectioning/grouping elements (`as`: `div`, `section`, `header`, `footer`, `aside`, `main`, `article`, `figure`) and applies a [[Background role]]. `Section`, `Header`, `Footer` and `Aside` are thin [[Pattern component]]s over it, each fixing `as` to its own element; BaseOverlay's panel is one too.
_Avoid_: container, box, surface

**BaseButton**:
The [[Primitive component]] that draws M3's button container on a native `<button>` or `<a>`: each style's colors (a toggle's resting and selected ones too), the elevation, the outline width per size, the state layer, the 48px touch target, the focus ring, the disabled look and the motion. `Button` and `ButtonSplit` render through it and add the corners, height, padding and content. `ButtonIcon` and `ButtonGroupConnected` keep their own copies (ADR-0023).
_Avoid_: button base, button container (the container is what it draws, not its name)

**BaseChip**:
The [[Primitive component]] that draws M3's chip on a native `<button>` or `<a>`, or on a `<label>` around a native checkbox or radio, whose states it takes: 32px tall with 8px corners, flat on an outline or elevated, an optional leading icon or leading and trailing icon slots, the state layer (dragged too), the 48px touch target, the focus ring and the disabled look. `ChipAssist`, `ChipSuggestion` and `ChipFilter` render through it, a suggestion or filter chip giving its own label color, and a filter chip its own icons in its leading and trailing icon slots and its input (ADR-0024). `ChipInput` draws its body through it, its avatar in the leading icon slot, beside its own remove button (ADR-0025).
_Avoid_: chip base, chip container (the container is what it draws, not its name)

**ChipGroup**:
M3's chip set: the [[Pattern component]] that holds a set of chips, spaces them, wraps or scrolls them, and moves between them with the arrow keys; a radiogroup for single-select filter chips (ADR-0024). Named like `ButtonGroup`, noun first.
_Avoid_: chip set (M3's term for what it is, not the component's name)

**Keyline**:
A place in a Carousel's row where an item has a set size, in the order of its layout (multi-browse: the large items, then a medium and a small one; hero: the large items, then a small one; center-aligned hero: a small one either side of the large ones; full-screen: one large item filling the carousel), with a tiny anchor just past each end. The uncontained layouts have none: their items keep their size. As the row scrolls, each item takes the size and place between the two keylines its center is between, and near the ends the keylines shift step by step, so the first and last items can become large (ADR-0038, ADR-0039, ADR-0040). Compose's term, ported with its layout to `src/carousel.ts`.
_Avoid_: breakpoint, snap point (a snap point is where the row stops; keylines size the items at every point)

**Search view**:
M3's focused search: the layer a Search's bar opens, a modal `<dialog>` with its own field, back and clear buttons and the suggestions or results in Lists. Full-screen in compact windows, the bar growing into its header; docked over the bar from medium windows up (ADR-0041). Compose calls it the expanded search bar; M3 and MDC, the search view.
_Avoid_: dropdown, popup, results panel (the results are only part of it)

**Search app bar**:
M3 Expressive's app bar whose main element is a search bar, `AppBarSearch`: a leading element, a Search's bar without its search icon, icons inside and outside it, its hinted text centered or at its start (ADR-0042). M3 counts it as one of the four app bar variants; Compose calls it `SearchTopAppBar` (formerly `AppBarWithSearch`).
_Avoid_: search bar (the pill inside it), top app bar with search

**Modal date picker**:
M3's date picker in a dialog, `DatePickerModal`: a header with the date picked as its headline, a menu button that opens the year view, month buttons and a six-week calendar grid, then Cancel and OK. Its script draws the calendar in the page's language and returns the date confirmed as the dialog's `returnValue`, written `YYYY-MM-DD` (ADR-0043). Compose calls it `DatePicker` in a `DatePickerDialog`.
_Avoid_: calendar (only the grid inside it), date dialog

**Docked date picker**:
M3's date picker for medium windows and up, `DatePickerDocked`: an outlined text field the date is typed in, and a calendar icon button at its end that opens the docked calendar, a non-modal popover beneath it, with a month and a year menu button, each between buttons that move a month or a year, a six-week grid that shows the days of the months around it, and Cancel and OK. The menu buttons show the months or years as a list in the grid's place. OK writes the date into the field, and a form gets it as `YYYY-MM-DD` (ADR-0046). Compose has none; M3 calls it the docked date picker.
_Avoid_: dropdown date picker, inline calendar

**Date range picker**:
M3's full-screen modal date picker for a start and an end date, `DatePickerRange`: a header with both dates as its headline, the weekdays, then a scrolling list of months whose days between the two ends sit on a band. Full-screen in a compact window, a dialog from medium up. Its script lists the allowed months as it first opens and fills each as it scrolls near, and returns the range saved as the dialog's `returnValue`, written `YYYY-MM-DD/YYYY-MM-DD` (ADR-0044). Compose calls it `DateRangePicker`.
_Avoid_: range calendar, date span picker

**Date input**:
M3's modal date input: a mode of the [[Modal date picker]] and the [[Date range picker]] in which the date, or the start and end dates, are typed in outlined text fields instead of picked, switched to and from with the mode toggle at the headline's end. What's typed is read in the page's language's order without a mask and formatted after Enter or on leaving the field (ADR-0045). Compose calls it `DisplayMode.Input`.
_Avoid_: text date picker, manual entry mode

**Time picker**:
M3 Expressive's time picker in a dialog, `TimePicker`, in either of its two modes, the [[Dial time picker]] or the [[Input time picker]], switched by the toggle at the start of its buttons, keeping the time. It returns the time confirmed as the dialog's `returnValue`, written `HH:MM` (ADR-0048, ADR-0049). Compose calls it a `TimePickerDialog`, its modes `TimePicker` and `TimeInput`.
_Avoid_: TimePickerDial, clock dialog

**Dial time picker**:
The [[Time picker]]'s dial mode, M3's dial time picker: the hour and minute fields, which choose what the dial shows, a period selector for AM and PM on a 12-hour clock, a clock dial whose selector turns to the number picked, a 24-hour clock's with an inner ring for 12 to 23, then Cancel and OK. Vertical, the dial below the fields, or horizontal, beside them. Its script draws the dial in the page's language (ADR-0048). Compose calls it `TimePicker`.
_Avoid_: clock picker, analog time picker

**Input time picker**:
The [[Time picker]]'s input mode, M3's input time picker: the hour and minute typed into two text fields in the dial's fields' place, with the period selector on a 12-hour clock, each field's error under it while its number isn't an hour or a minute. The dial picker's vertical layout without the dial (ADR-0049). Compose calls it `TimeInput`.
_Avoid_: text time picker, keyboard mode, manual entry

**Translation**:
A component's built-in words in one language, in Compose's Material 3 words where it has them. Each component's translations, every language's, are in one file of `src/i18n/`, such as `snackbar.ts` (ADR-0051). A component takes the translation of the language its dates or other content are written in, and `translate` rewrites the words it was built with (ADR-0047). Words a page chooses for its content stay props.
_Avoid_: locale file, label props, strings bundle

**Primitive component**:
A component meant to be composed inside a pattern component rather than used directly, supplying either structural or interactive behavior (focus handling, open/close state, positioning) or a piece of M3 styling that several pattern components share (a [[Background role]], the button container). It's still an independently meaningful building block — generic enough that more than one [[Pattern component]] can compose it, and worth documenting on its own terms. `BaseOverlay` supplies behavior, composed by both `Dialog` and `Popover`; [[BaseWrapper]], [[BaseButton]] and [[BaseChip]] supply styling, and `BaseTextField` the text field that `TextField` and `TextFieldChips` put their controls in (ADR-0032). Declared on a component's [[Component documentation file]] as `role: primitive`. Contrast with [[Internal component]], which isn't independently reusable at all.
_Avoid_: base component, headless component

**Pattern component**:
The public, consumer-facing component a consumer reaches for and copy-pastes directly into their own markup (`Button`, `Dialog`, `Popover`, `Tab`, `Tabs`). Composing one or more primitives is common (`Dialog`/`Popover` build on `BaseOverlay`) but not required — `ButtonIcon` is a pattern component with no primitive underneath it, just a styled native element. What makes a component a pattern component is that it's meant to be used directly, not that it's built on something else. Declared on a component's [[Component documentation file]] as `role: pattern`.
_Avoid_: composite component, styled component

**Internal component**:
A component that exists purely as an implementation detail of one specific other component, split into its own file for code organization rather than because it's an independently meaningful or reusable piece of the design system. Unlike a [[Primitive component]], it's never composed by more than one owner and carries no generic, reusable API of its own — its props are shaped by, and only make sense in terms of, that one owner's internals. `TabList` and `TabPanels` are examples: both are imported and rendered directly by `Tabs` alone, with props (`labels`, `randomId`) derived from `Tabs`' own build-time logic. Declared on a component's [[Component documentation file]] as `role: internal`, with its sole owner named in `parents`.
_Avoid_: private component, helper component

**Component title**:
A heading-tagged (`<h1>`–`<h6>`) piece of UI chrome scoped to one component's own visual weight — the tag exists only so assistive tech has a landmark to jump to, not to place it in a page's own heading hierarchy. `Dialog`'s `<h2>` headline is the current example, styled from M3's Headline Small regardless of where the dialog sits in the page's outline.
_Avoid_: heading (ambiguous with [[Document heading]]), title (too generic alone)

**Document heading**:
An `<h1>`–`<h6>` element belonging to a page's own content hierarchy, styled from one step of Material 3's type scale per level (h1 Display Small, h2–h4 Headline Large/Medium/Small, h5 Title Large, h6 Title Medium) rather than a [[Component title]]'s. The two must never be conflated just because they share an HTML tag — no component currently renders one.
_Avoid_: heading level, page title

**Copy-paste component**:
A component distributed as source a consumer copies directly into their own project, rather than installed as a package dependency. The copied source is theirs to edit; there is no upstream link to keep in sync.
_Avoid_: package component, library component

**Copy dependencies**:
What a consumer copies or installs along with a [[Copy-paste component]] for it to work: the other components, shared files and npm packages it imports, directly or through another file. Read from its imports at build time, never listed by hand (ADR-0052). Components it only takes as slot content, such as `Tabs`' `Tab`s, aren't among them.
_Avoid_: dependsOn, requirements

**Component documentation file**:
The `documentation.mdx` file in a component's docs folder (`src/docs/<id>/`) (superseding the working name `examples.mdx`). Its frontmatter holds structured, machine-checkable facts — `name`, `description`, `role`, `meta`, the [[Prop manifest]], and `slots`/`cssProps`/`extends`/`parents`/`rules` — consumed equally by a rendered props table for humans and by a coding agent. Its MDX body holds the component's own guidance prose (choosing a style, placement, behavior), rendered after Usage (and the component's [[Rule]]s) and before Accessibility; when to use it and accessibility notes live in its sibling [[Section file]]s, and baseline usage and live rendered examples in its [[Usage file]] and [[Example file]]s.
_Avoid_: examples.mdx (superseded name), examples file

**Usage file**:
The `usage.mdx` file in a component's docs folder alongside its [[Component documentation file]]: one per component, frontmatter `title`/`description`/`show`, MDX body showing the component's baseline usage. `show` (`"both"` | `"code-only"` | `"preview-only"` | `"none"`) picks whether the body renders as a live preview, its raw source, both as a tab pair, or neither.
_Avoid_: example (ambiguous with [[Example file]]), demo

**Example file**:
An `example-NN-<slug>.mdx` file in a component's docs folder: one per named variant or scenario (a component can have several), frontmatter `title`/`description`, MDX body showing that one variant. Always rendered as a live-preview/source-code tab pair — unlike a [[Usage file]], it has no `show` field, since showing both is the whole point. Documentation only: specs never target an example, they use the component's [[Test page]] (ADR-0015).
_Avoid_: usage (ambiguous with [[Usage file]]), demo

**Section file**:
A `when-to-use.mdx` or `accessibility.mdx` file in a component's docs folder: optional, no frontmatter, its body the content of the page's "When to use it" or "Accessibility" section. The page gives the heading and places the section, When to use it before Usage and Accessibility after the [[Component documentation file]]'s body, so these sections read the same on every page (ADR-0017).
_Avoid_: putting these sections in the documentation.mdx body

**Markdown page**:
A component's docs as plain Markdown at `/components/<id>.md`, for coding agents: the HTML page's sections in the same order, plus the CSS custom properties and the files to copy. Generated from the component's documentation files and its imports, as is `/llms.txt`, the index that links to every one of them (ADR-0058).
_Avoid_: agent docs, raw docs

**Agent skill**:
The `SKILL.md` served at `/skill.md`, which people save in their own project so its coding agent knows how the components work: where they live, the rules that apply across components, and where to read a component's [[Markdown page]]. It shares its rules with `/llms.txt`, and has no per-component detail of its own (ADR-0058).
_Avoid_: the skills this repo's own agents use (`docs/agents/`)

**Registry**:
The shadcn registry at `/r/`, which installs components into a project with one command. Each of its **registry items**, at `/r/<name>.json`, is a component (named by its docs' id), a shared file (`file-<path>`), the `icons` or the `theme`, and names the items and npm packages it needs. Generated from the components' imports (ADR-0059).
_Avoid_: package, library (nothing is published to npm)

**Test page**:
A `src/tests/<id>.mdx` page, rendered at `/tests/<id>`, showing a component across many cases at once — every variant, every background role — both for checking by eye and as the fixtures its spec runs against. Each case is a `Section` with `data-testid="<id>-<case>"`, which the spec scopes to. Cases that must throw at render time, or must not sit in a `Section`, go on a dedicated `.astro` page under `src/pages/tests/` instead (ADR-0015).
_Avoid_: example, demo, fixture page

**Prop manifest**:
The `props` array in a [[Component documentation file]]'s frontmatter: one entry per [[Own prop]], hand-authored and Zod-validated rather than derived from the component's actual `Props` type.
_Avoid_: prop schema, docs schema

**Rule**:
An entry in the `rules` array of a [[Component documentation file]]'s frontmatter: one way of using the component that's right (`kind: do`) or wrong (`kind: dont`), where the wrong way can type-check and render, so neither types nor the build catches it. The page lists them under "Do and don't", after Usage (ADR-0057). Each component's rules stand on their own, so one that applies to several components is repeated on each rather than followed through `extends`.
_Avoid_: guideline, best practice, lint rule

**Own prop**:
A prop declared directly in a component's own `Props` type/interface, as distinct from one it only exposes by composing another component (e.g. Popover's `showCloseX` is an own prop; everything it gets via `BaseOverlayProps` is not). A [[Component documentation file]]'s [[Prop manifest]] lists only own props; props gained purely through composition are covered instead by the file's `extends` field, naming the composed [[Primitive component]] whose own documentation file covers them.
_Avoid_: inherited prop, flattened prop

**Component role**:
The `role` field in a [[Component documentation file]]'s frontmatter: `primitive`, `pattern`, or `internal`, naming which of the three a component is. Structural, not prose — put there so an agent can tell "don't use this directly" apart from "this is what you reach for" without parsing a sentence in `description`.
_Avoid_: kind, type (both already used elsewhere in the manifest for unrelated axes)

**Component slot**:
A named or default `<slot>` whose [[Component documentation file]] entry declares `kind: component` — the slot only accepts one or more instances of a specific named sub-component, rather than arbitrary content. Tabs' default slot is the current example: it only does anything sensible with `Tab` instances, so its manifest names `component: Tab` and `multiple: true` instead of describing that constraint in prose.
_Avoid_: children prop, restricted slot

**Required parent**:
An entry in a component's `parents` field: another documented component this one may only be used inside. Two different relationships can produce this restriction: being the sole accepted content of that parent's own [[Component slot]] (`Tab`'s `parents: [Tabs]`, mirroring Tabs' `slots[].component: Tab`), or being an [[Internal component]] that parent renders directly, with no slot involved at all (`TabList`/`TabPanels`' `parents: [Tabs]`). Which one applies is read off the component's own `role`, not encoded twice. A component with no `parents` field carries no such restriction — usable standalone or composed anywhere.
_Avoid_: allowed parent, valid ancestor
