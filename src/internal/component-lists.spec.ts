import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test, expect } from "../tests/support/a11y-fixture";
import { componentCategories } from "../types";
import { camelToKebabCase } from "../utils";

// The site's lists of components are generated from their docs, so a component without docs is
// missing from all of them. The README's list is the one kept by hand.
const root = new URL("../../", import.meta.url);
const site = "https://astro-m3-components.netlify.app";

const componentNames = readdirSync(new URL("src/components/", root))
  .filter((file) => file.endsWith(".astro"))
  .map((file) => file.replace(".astro", ""))
  .sort();

const docsOf = (name: string) =>
  new URL(`src/docs/${camelToKebabCase(name)}/documentation.mdx`, root);

/** A one-line field of a component's docs */
const fieldOf = (name: string, field: string) =>
  new RegExp(`^${field}: *(.+?)\\s*$`, "m").exec(
    readFileSync(docsOf(name), "utf8")
  )?.[1];

test.describe("Component lists", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "files on disk, the same in every browser"
  );

  test("every component has docs, in a folder with its name", () => {
    const withoutDocs = componentNames.filter(
      (name) => !existsSync(docsOf(name)) || fieldOf(name, "name") !== name
    );
    expect(
      withoutDocs,
      "add a documentation.mdx for each: see docs/agents/adding-a-component.md"
    ).toEqual([]);
  });

  // Base* components are for other components to build on (ADR-0060)
  test("every Base component is internal", () => {
    const usedDirectly = componentNames.filter(
      (name) => name.startsWith("Base") && fieldOf(name, "role") !== "internal"
    );
    expect(usedDirectly).toEqual([]);
  });

  test("the README lists every component but the internal ones, by category", () => {
    const readme = readFileSync(new URL("README.md", root), "utf8");
    const listed = readme
      .split(/^### Components$/m)[1]
      .split(/^## /m)[0]
      .split(/\r?\n/)
      .filter((line) => line.startsWith("- **"));

    const documented = componentNames.filter(
      (name) => existsSync(docsOf(name)) && fieldOf(name, "role") !== "internal"
    );
    const expected = componentCategories
      .map((category) => ({
        category,
        names: documented.filter(
          (name) => fieldOf(name, "category") === category
        ),
      }))
      .filter(({ names }) => names.length > 0)
      .map(
        ({ category, names }) =>
          `- **${category}:** ${names
            .map(
              (name) =>
                `[${name}](${site}/components/${camelToKebabCase(name)})`
            )
            .join(", ")}`
      );

    expect(
      listed,
      "replace the README's lines that differ with the expected ones"
    ).toEqual(expected);
  });
});
