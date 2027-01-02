# Markdown docs for agents are generated from the collections

> **Point 5 has an exception in ADR-0059**: the install command has the site's full address, as it's run outside the site. **Point 6 updated by ADR-0059**: the rules for copying components are now rules for installing them from the registry.

Coding agents read plain text far more reliably than the docs site's HTML, where a component's props sit among live previews, a navigation drawer and a table of contents (#66).

We decided:

1. **`/llms.txt` is the index, and `/components/<id>.md` has one component each.** `/llms.txt` follows [llmstxt.org](https://llmstxt.org): setup, the rules for theming and using the components, then a line per component with its role. An agent reads it once, then only the pages it needs, rather than one file with everything.
2. **Both are static endpoints built from the content collections**, with the files to copy read from the imports (ADR-0052). Components that only go in a slot, such as a Tab in Tabs, aren't imported, so they're listed from `slots` and `parents`. A new component, prop or rule shows up with nothing else to edit. Only the setup and the rules in `/llms.txt` are written by hand, as they belong to no one component.
3. **The Markdown comes from the source files, not from the rendered HTML.** An example's source is what an agent copies, and its preview is no use to it. So the bodies of `when-to-use.mdx`, `accessibility.mdx` and `documentation.mdx` are output as they're written: keep them to Markdown, with any component in a code block, and start a `documentation.mdx` body with an h2, or it reads as part of the section before it.
4. **Every documented component has a page, internal ones included.** An internal component is copied along with the one that renders it, so an agent may come across its source. Its role, on its page and in the index, says not to use it directly.
5. **Links are relative to the site's root**, so they also work on a local or preview build, and links between components go to the Markdown pages.
6. **`/skill.md` is an agent skill for projects that use the components** (#68). People save it in their own project, so its links are absolute, from `site` in `astro.config.mjs`. It's loaded whole, so it stays under 100 lines: how the library works and where to look things up, never a component's own details, which would go stale in every saved copy. The rules that apply across components, and for copying them, are in `src/internal/agent-rules.ts`, which `/llms.txt` has too.

## Consequences

`src/internal/component-markdown.ts` writes a component's page, and has to be changed along with `src/pages/components/[id].astro` when a section or frontmatter field is added. `src/internal/machine-readable-docs.spec.ts` checks the index and every page against the documentation files, and the skill's links and rules. If the site moves to another address, skills already saved keep the old one, so leave a redirect there.
