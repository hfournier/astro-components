// The shadcn registry (https://ui.shadcn.com/docs/registry) that installs components with one
// command (ADR-0059). Each file is in one item only: the CLI doesn't merge two items' copies of a
// file, and would ask about overwriting an edited one once for each.
import type { CollectionEntry } from "astro:content";
import { camelToKebabCase } from "../utils";
import { summaryOf } from "./component-markdown";
import { componentIn, importsOf } from "./copy-dependencies";
import { slotComponentsOf } from "./slot-components";

type RegistryFile = {
  path: string;
  type: "registry:file";
  target: string;
  content: string;
};

export type RegistryItem = {
  $schema: string;
  name: string;
  // With this type, and a target for each file, the CLI needs no components.json in the project
  type: "registry:item";
  title: string;
  description: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
  /** What the CLI says once it's installed */
  docs?: string;
};

const registryUrlOf = (name: string, site: string) => `${site}/r/${name}.json`;

/** The command that installs the named items */
export const installCommand = (site: string, ...names: string[]) =>
  `npx shadcn@latest add ${names.map((name) => registryUrlOf(name, site)).join(" ")}`;

const isIconFile = (path: string) =>
  path.startsWith("/src/svgs/") || path.startsWith("/src/assets/svgs/");

/** The item a file is in: a component's has its docs' id, and a shared file's its path */
const itemNameOf = (path: string) => {
  const component = componentIn(path);
  if (component) return camelToKebabCase(component);
  if (isIconFile(path)) return "icons";
  const name = path.replace(/^\/src\//, "").replace(/\.\w+$/, "");
  return `file-${camelToKebabCase(name.replaceAll("/", "-"))}`;
};

/**
 * Every item, by what the components import. `sources` has the text of each file that can be
 * installed, by its path from the project's root, such as "/src/components/Button.astro".
 */
export const registryItems = (
  components: CollectionEntry<"components">[],
  sources: Record<string, string>,
  site: string
): RegistryItem[] => {
  const itemOf = (
    item: Pick<RegistryItem, "name" | "title" | "description" | "docs">,
    paths: string[],
    alsoNeeds: string[] = []
  ): RegistryItem => {
    const imports = paths.map((path) => importsOf(path, sources));
    const needs = new Set([
      ...imports.flatMap(({ paths }) => paths.map(itemNameOf)),
      ...alsoNeeds,
    ]);
    needs.delete(item.name);
    const packages = new Set(imports.flatMap(({ packages }) => packages));
    return {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      type: "registry:item",
      ...item,
      dependencies: [...packages].sort(),
      // A strict Astro project's type check can't find `node:crypto` without these
      ...(imports.some(({ usesNode }) => usesNode) && {
        devDependencies: ["@types/node"],
      }),
      registryDependencies: [...needs]
        .sort()
        .map((name) => registryUrlOf(name, site)),
      files: paths.map((path) => ({
        path: path.slice(1),
        type: "registry:file",
        target: `~${path}`,
        content: sources[path],
      })),
    };
  };

  const componentItems = components.map((component) => {
    const { name, description } = component.data;
    return itemOf(
      {
        name: camelToKebabCase(name),
        title: name,
        description: summaryOf(description),
      },
      [`/src/components/${name}.astro`],
      slotComponentsOf(component, components).map(camelToKebabCase)
    );
  });

  // The shared files the components import, and those that these import in turn
  const sharedFiles = new Set<string>();
  const addSharedFiles = (path: string) => {
    for (const imported of importsOf(path, sources).paths) {
      if (componentIn(imported) || isIconFile(imported)) continue;
      if (sharedFiles.has(imported)) continue;
      sharedFiles.add(imported);
      addSharedFiles(imported);
    }
  };
  for (const { data } of components)
    addSharedFiles(`/src/components/${data.name}.astro`);

  const pathsIn = (folder: string) =>
    Object.keys(sources)
      .filter((path) => path.startsWith(folder) && !path.endsWith(".spec.ts"))
      .sort();

  return [
    itemOf(
      {
        name: "theme",
        title: "Theme",
        description:
          "The Material 3 color roles, and the motion, elevation and other tokens every component draws from.",
        docs: 'Import src/styles/colors.css and src/styles/theme.css in your global stylesheet, right after @import "tailwindcss";',
      },
      pathsIn("/src/styles/")
    ),
    itemOf(
      {
        name: "icons",
        title: "Icons",
        description: "The icon files, their names and their loader.",
      },
      [...pathsIn("/src/svgs/"), ...pathsIn("/src/assets/svgs/")]
    ),
    ...componentItems,
    ...[...sharedFiles].sort().map((path) =>
      itemOf(
        {
          name: itemNameOf(path),
          title: path.slice(1),
          description: `The file ${path.slice(1)}, which components share.`,
        },
        [path]
      )
    ),
  ];
};
