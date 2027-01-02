# Copy dependencies come from a component's imports

> **Point 5 has an exception in ADR-0059**: installing a component from the registry also brings the components that go in its slots. They still aren't copy dependencies.

The home page's table of what to copy with each component was written by hand, and nothing checked it. By the time #64 was picked up it had 31 rows, where 79 components should have one, and rows it did have were wrong: Button was said to need no other component, though it imports BaseButton and Icon.

We decided:

1. **The imports are the only source.** `copyDependenciesOf` (`src/internal/copy-dependencies.ts`) reads a component's source, follows its relative imports through other components and shared files, and returns the components, files and npm packages it needs. The home page calls it at build time, so a new import shows up in the table with nothing else to edit.
2. **No `dependsOn` field in `documentation.mdx`.** The alternative was a field with a test comparing it to the imports. That would be a second list to update with every import, and it could never say anything the imports don't.
3. **Type-only imports count.** A copied file that imports a type from a missing file doesn't typecheck. This is why everything that needs `src/types.ts` also needs the icons, whose names it imports.
4. **An import that can't be found fails the build**, in the spirit of ADR-0021, rather than being left out of the table.
5. **Components used as content aren't dependencies.** Tabs doesn't import Tab, so Tab isn't in its row. `slots` and `parents` in `documentation.mdx` already say which components go together, and the home page points there.

The function matches import statements with regular expressions, relying on Prettier's layout, rather than parsing Astro files. An import written some other way, such as a relative `import.meta.glob`, wouldn't be seen. The icon files, which `src/svgs/index.ts` finds with a glob, are the one case today, and the table lists them with the loader as "icons".
