import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";
import { test, expect } from "../tests/support/a11y-fixture";
import { copyDependenciesOf } from "./copy-dependencies";

// The shadcn registry at /r/<name>.json (ADR-0059). It's checked by following each component's
// items as the CLI does, and looking at the files that would be in the project afterwards.
const root = new URL("../../", import.meta.url);
const site = "https://astro-m3-components.netlify.app";

type Item = {
  name: string;
  type: string;
  files: { path: string; type: string; target: string; content?: string }[];
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
};

const docsDir = new URL("src/docs/", root);
const documented = readdirSync(docsDir)
  .filter((id) => existsSync(new URL(`${id}/documentation.mdx`, docsDir)))
  .map((id) => ({
    id,
    name: /^name: (.+)$/m.exec(
      readFileSync(new URL(`${id}/documentation.mdx`, docsDir), "utf8")
    )![1],
  }));
const iconFiles = readdirSync(new URL("src/assets/svgs/", root))
  .filter((file) => file.endsWith(".svg"))
  .map((file) => `src/assets/svgs/${file}`);

const fetched = new Map<string, Promise<Item>>();
const fetchItem = (request: APIRequestContext, name: string) => {
  if (!fetched.has(name)) {
    fetched.set(
      name,
      request.get(`/r/${name}.json`).then((response) => {
        expect(response.status(), name).toBe(200);
        return response.json();
      })
    );
  }
  return fetched.get(name)!;
};

/** An item and everything it depends on, each once */
const install = async (request: APIRequestContext, name: string) => {
  const names = new Set([name]);
  const items: Item[] = [];
  for (const next of names) {
    const item = await fetchItem(request, next);
    items.push(item);
    for (const url of item.registryDependencies ?? []) {
      const match = new RegExp(`^${site}/r/([\\w-]+)\\.json$`).exec(url);
      expect(match, url).toBeTruthy();
      names.add(match![1]);
    }
  }
  return {
    names: [...names],
    files: items.flatMap(({ files }) => files),
    packages: new Set(items.flatMap(({ dependencies }) => dependencies ?? [])),
  };
};

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "generated files and text, the same in every browser"
);

test("registry.json lists every item, without its files' content", async ({
  request,
}) => {
  const registry = await (await request.get("/r/registry.json")).json();
  expect(registry).toMatchObject({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "astro-m3-components",
    homepage: site,
  });

  const items: Item[] = registry.items;
  const names = items.map(({ name }) => name);
  expect(new Set(names).size).toBe(names.length);
  expect(names).toEqual(
    expect.arrayContaining([
      "theme",
      "icons",
      ...documented.map(({ id }) => id),
    ])
  );
  for (const listed of items) {
    const item = await fetchItem(request, listed.name);
    expect(item.name).toBe(listed.name);
    expect(listed.files.every((file) => !("content" in file))).toBe(true);
    // The CLI only installs an item into a project without a components.json if it has these types
    // and a target for each file
    expect(item.type).toBe("registry:item");
    for (const file of item.files) {
      expect(file.type).toBe("registry:file");
      expect(file.target).toBe(`~/${file.path}`);
      expect(file.content, file.path).toBe(
        readFileSync(new URL(file.path, root), "utf8")
      );
    }
  }
});

test("each component brings every file and package it needs, each file once", async ({
  request,
}) => {
  for (const { id, name } of documented) {
    await test.step(id, async () => {
      const { files, packages } = await install(request, id);
      const paths = files.map(({ path }) => path);
      // The CLI asks about an edited file once for each item that has it
      expect(new Set(paths).size).toBe(paths.length);

      // Fails on an import that isn't among the files
      const needs = copyDependenciesOf(
        name,
        Object.fromEntries(
          files.map(({ path, content }) => [`/${path}`, content!])
        )
      );
      for (const packageName of needs.packages)
        expect([...packages]).toContain(packageName);
      if (needs.files.includes("src/svgs/index.ts"))
        expect(paths).toEqual(expect.arrayContaining(iconFiles));
    });
  }
});

test("a component that imports from Node brings its types", async ({
  request,
}) => {
  expect((await fetchItem(request, "tabs")).devDependencies).toEqual([
    "@types/node",
  ]);
  expect((await fetchItem(request, "badge")).devDependencies).toEqual([]);
});

test("a component brings those that go in its slots", async ({ request }) => {
  for (const [id, children] of [
    ["tabs", ["tab"]],
    ["menu", ["menu-group", "menu-item", "menu-item-checkbox"]],
    ["carousel", ["carousel-item"]],
  ] as const) {
    expect((await install(request, id)).names).toEqual(
      expect.arrayContaining([...children])
    );
  }
});

test("only the theme item has the theme, so a component never replaces a project's colors", async ({
  request,
}) => {
  const theme = await install(request, "theme");
  expect(theme.files.map(({ path }) => path)).toEqual([
    "src/styles/colors.css",
    "src/styles/theme.css",
  ]);
  for (const { id } of documented)
    expect((await install(request, id)).names).not.toContain("theme");
});

test("the home page has the install command", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toContainText(
    `npx shadcn@latest add ${site}/r/theme.json ${site}/r/button.json ${site}/r/dialog-confirm.json`
  );
});
