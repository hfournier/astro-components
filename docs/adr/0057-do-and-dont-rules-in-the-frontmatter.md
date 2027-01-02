# Do and don't rules live in the documentation frontmatter

> **Extends ADR-0009 point 4** with an optional `rules` field, and **amends ADR-0017 point 2**, adding a Do and don't section to the page's fixed order.

Some ways of using a component type-check and render, but are wrong: a background set with a `bg-*` class rather than `bgColor`, so links and focus rings don't follow it, or a dialog opened from a click listener rather than with `command="show-modal"`. Coding agents make these mistakes most (#65). Where a prop can be checked, the build already fails (ADR-0021), but these can't be, and the advice against them was spread over prop descriptions and prose, or not written down.

We decided:

1. **`rules` is an optional array in `documentation.mdx`'s frontmatter**, each entry a `kind` (`do` or `dont`) and a `text` of inline Markdown. It's frontmatter rather than another section file (ADR-0017) because each rule is a separate fact with a kind, which the page lists and the machine-readable docs (#66) can output, not prose to read in order.
2. **A rule is for a mistake someone would plausibly make, that types can't catch.** It says what to do instead, in a sentence or two. Style guidance, such as when to pick which variant, stays in the body, and when to use the component at all in `when-to-use.mdx`.
3. **Each component's rules stand on their own.** A rule that applies to several components, such as how to open a dialog, is repeated on each. `extends` isn't followed, unlike for props (ADR-0009 point 5): a reader of DialogConfirm's docs shouldn't have to look up Dialog's to avoid a mistake.
4. **The page lists them under "Do and don't", after Usage and before the body**, dos first. They qualify the code sample just above them. Each list is named by its "Do" or "Don't" label, so the distinction isn't carried by the icons or their color.

## Consequences

`src/internal/DocRules.astro` renders the section. BaseWrapper and the wrappers, the Dialogs, Popover, Tabs and its parts, and Button have rules, which `src/internal/DocsPages.spec.ts` checks. Others get them when a mistake worth a rule turns up. Repeated rules have to be kept in step by hand.
