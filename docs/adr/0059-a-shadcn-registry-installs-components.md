# A shadcn registry installs components with one command

Copying a component by hand means copying every component and shared file it needs, and people and agents miss some (#67).

We checked first that the shadcn CLI (4.24.2) works for this. In a fresh Astro and Tailwind project, with no `components.json`, it copied `.astro`, `.ts`, `.css` and `.svg` files unchanged to the paths we gave, and installed npm packages with the project's own package manager. So there's no script of our own to maintain.

We decided:

1. **The registry is generated at build time**, at `/r/<name>.json` with an index at `/r/registry.json`, from the components' imports (ADR-0052) and the content collections. Every item is a `registry:item` whose files are `registry:file`s with a `target`, which is what lets the CLI work without a `components.json`.
2. **Each file is in one item only.** A component's item has just its `.astro` file. A shared file, such as `src/utils.ts`, is an item of its own (`file-utils`), and the icons and their loader are one item. The CLI doesn't merge two items' copies of a file: if the project had edited it, it would ask about overwriting it once for each.
3. **An item depends on what it imports directly, and on the components that go in its slots.** The CLI follows the rest, circular ones included. Tabs brings Tab, though it doesn't import it, as it's no use without it. ADR-0052 doesn't count those as copy dependencies, and still doesn't: the table and "Files to copy" name them separately.
4. **No component depends on the theme.** People generate their own `colors.css`, and if it were a dependency, adding any component later would offer to overwrite it. The first install names the theme along with the component, which is still one command.
5. **`src/types.ts` has no docs-site types.** Two of them imported `astro:content`, and had to be deleted from each copy by hand. They're in `src/internal/doc-types.ts`.

6. **The install command has the site's full address**, in `/llms.txt` and the Markdown pages too. Their links stay root-relative (ADR-0058), but a command is run outside the site.

## Consequences

- Left unanswered, the CLI's overwrite question ends the install partway, with exit code 0. So `/skill.md` and `/llms.txt` tell agents to pipe `yes n` to it, which keeps the project's files. In our tests that worked in Git Bash but not in PowerShell.
- `src/internal/registry.spec.ts` follows each component's items as the CLI does and checks that every import is among the files. It doesn't run the CLI itself, which needs the network. To try that, build with `--site` set to a local server's address and install from it.
- The registry always has the latest components, with no versions.
