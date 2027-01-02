// What a component's file needs copied along with it, read from its imports so that nothing has to
// be listed by hand (#64)

export interface CopyDependencies {
  /** The other components, by name, such as "BaseWrapper" */
  components: string[];
  /** The files that aren't components, from the project's root, such as "src/utils.ts" */
  files: string[];
  /** The npm packages, besides astro */
  packages: string[];
  /** The npm packages only its type check needs */
  devPackages: string[];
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

/** The component a file is, by name, or undefined if it isn't one */
export const componentIn = (path: string) =>
  /^\/src\/components\/(\w+)\.astro$/.exec(path)?.[1];

/**
 * What one file imports itself: other files, by their path in `sources`, and npm packages besides
 * astro. `devPackages` are those only its type check needs.
 */
export const importsOf = (path: string, sources: Record<string, string>) => {
  const paths: string[] = [];
  const packages: string[] = [];
  const specifiers = importsIn(sources[path]);
  for (const specifier of specifiers) {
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
      paths.push(found);
    } else if (!isBuiltIn(specifier)) {
      packages.push(packageOf(specifier));
    }
  }
  // A strict Astro project's type check can't find `node:crypto` without these
  const devPackages = specifiers.some((specifier) =>
    specifier.startsWith("node:")
  )
    ? ["@types/node"]
    : [];
  return { paths, packages, devPackages };
};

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
  const devPackages = new Set<string>();

  // A Set's iteration also visits what's added during it
  for (const path of paths) {
    const imports = importsOf(path, sources);
    for (const imported of imports.paths) paths.add(imported);
    for (const packageName of imports.packages) packages.add(packageName);
    for (const packageName of imports.devPackages) devPackages.add(packageName);
  }
  paths.delete(start);

  const needed = [...paths].sort();
  return {
    components: needed.flatMap((path) => componentIn(path) ?? []),
    files: needed
      .filter((path) => !componentIn(path))
      .map((path) => path.slice(1)),
    packages: [...packages].sort(),
    devPackages: [...devPackages].sort(),
  };
};
