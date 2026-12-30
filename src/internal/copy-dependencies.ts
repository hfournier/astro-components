// What a component's file needs copied along with it, read from its imports so that nothing has to
// be listed by hand (#64)

export interface CopyDependencies {
  /** The other components, by name, such as "BaseWrapper" */
  components: string[];
  /** The files that aren't components, from the project's root, such as "src/utils.ts" */
  files: string[];
  /** The npm packages, besides astro */
  packages: string[];
}

// Each form of import. The `from` ones match on their last line, which starts with `import`,
// `export` or, when Prettier has broken the names over lines, `}`, so prose in a comment doesn't
// count. A dynamic import can be anywhere in a line, so only a relative path counts there.
const importPatterns = [
  /^[ \t]*(?:import|export|\})[^"'\n]*?\bfrom\s*["']([^"']+)["']/gm,
  /^[ \t]*import\s*["']([^"']+)["']/gm,
  /\bimport\(\s*["'](\.{1,2}\/[^"']+)["']/g,
];

const importsIn = (source: string) =>
  importPatterns.flatMap((pattern) =>
    [...source.matchAll(pattern)].map(([, specifier]) => specifier)
  );

const isBuiltIn = (specifier: string) =>
  /^(?:node|astro):/.test(specifier) || /^astro(?:\/|$)/.test(specifier);

// "@scope/name/deep" is the package "@scope/name"
const packageOf = (specifier: string) =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

const componentIn = (path: string) =>
  /^\/src\/components\/(\w+)\.astro$/.exec(path)?.[1];

/**
 * Everything the component `name` needs, directly or through another file. `sources` has the text of
 * each file by its path from the project's root, such as "/src/components/Button.astro".
 *
 * The icon files aren't in it: src/svgs/index.ts finds them with a glob, not an import.
 */
export const copyDependenciesOf = (
  name: string,
  sources: Record<string, string>
): CopyDependencies => {
  const start = `/src/components/${name}.astro`;
  if (!(start in sources)) {
    throw new Error(`There's no ${start} to read the imports of.`);
  }

  const paths = new Set([start]);
  const packages = new Set<string>();

  // A Set's iteration also visits what's added during it
  for (const path of paths) {
    for (const specifier of importsIn(sources[path])) {
      if (specifier.startsWith(".")) {
        const base = new URL(specifier, `file://${path}`).pathname;
        const found = [base, `${base}.ts`, `${base}/index.ts`].find(
          (candidate) => candidate in sources
        );
        if (!found) {
          throw new Error(
            `${path} imports "${specifier}", which isn't among the files a component can be copied with.`
          );
        }
        paths.add(found);
      } else if (!isBuiltIn(specifier)) {
        packages.add(packageOf(specifier));
      }
    }
  }
  paths.delete(start);

  const needed = [...paths].sort();
  return {
    components: needed.flatMap((path) => componentIn(path) ?? []),
    files: needed
      .filter((path) => !componentIn(path))
      .map((path) => path.slice(1)),
    packages: [...packages].sort(),
  };
};
