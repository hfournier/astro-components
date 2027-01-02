import { readdirSync, readFileSync } from "node:fs";
import { test, expect } from "../tests/support/a11y-fixture";
import { copyDependenciesOf } from "./copy-dependencies";

test.describe("copyDependenciesOf", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "pure functions, the same in every browser"
  );

  test("follows imports through components and shared files", () => {
    const sources = {
      "/src/components/Outer.astro": `---\nimport Inner from "./Inner.astro";\n---`,
      "/src/components/Inner.astro": `---\nimport type { A } from "../types";\n---`,
      "/src/components/Unrelated.astro": "",
      "/src/types.ts": `import { b } from "./words";`,
      "/src/words/index.ts": "",
    };

    expect(copyDependenciesOf("Outer", sources)).toEqual({
      components: ["Inner"],
      files: ["src/types.ts", "src/words/index.ts"],
      packages: [],
      devPackages: [],
    });
  });

  test("reads every form of import, in the frontmatter and in scripts", () => {
    const sources = {
      "/src/components/All.astro": `---
import "./All.css";
import {
  a, // it's "a"
  b,
} from "../multi-line";
---
<script>
  import { c } from "../script";
  const lazy = () => import("../lazy");
</script>`,
      "/src/components/All.css": "",
      "/src/multi-line.ts": `export { d } from "./re-export";`,
      "/src/re-export.ts": "",
      "/src/script.ts": "",
      "/src/lazy.ts": "",
    };

    expect(copyDependenciesOf("All", sources).files).toEqual([
      "src/components/All.css",
      "src/lazy.ts",
      "src/multi-line.ts",
      "src/re-export.ts",
      "src/script.ts",
    ]);
  });

  test("lists npm packages, without what Astro and Node bring", () => {
    const sources = {
      "/src/components/All.astro": `
import crypto from "node:crypto";
import type { HTMLAttributes } from "astro/types";
import type { CollectionEntry } from "astro:content";
import { twMerge } from "tailwind-merge";
import { a } from "@scope/name/deep";
// unlike the words from "elsewhere"`,
    };

    expect(copyDependenciesOf("All", sources).packages).toEqual([
      "@scope/name",
      "tailwind-merge",
    ]);
  });

  test("survives components that import each other", () => {
    const sources = {
      "/src/components/A.astro": `import B from "./B.astro";`,
      "/src/components/B.astro": `import A from "./A.astro";`,
    };

    expect(copyDependenciesOf("A", sources).components).toEqual(["B"]);
  });

  test("fails on an import it can't find", () => {
    const sources = {
      "/src/components/A.astro": `import { b } from "../missing";`,
    };

    expect(() => copyDependenciesOf("A", sources)).toThrow(
      `/src/components/A.astro imports "../missing"`
    );
  });
});

test.describe("Home page's copy table", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("has a row for every documented component that isn't internal", async ({
    page,
  }) => {
    const docs = new URL("../docs/", import.meta.url);
    const names = readdirSync(docs)
      .map((id) =>
        readFileSync(new URL(`${id}/documentation.mdx`, docs), "utf8")
      )
      .filter((source) => !/^role: internal$/m.test(source))
      .map((source) => /^name: (.+)$/m.exec(source)![1].trim());

    const rows = await page.getByRole("rowheader").allTextContents();
    expect(rows.map((row) => row.trim()).sort()).toEqual(names.sort());
  });

  // What each needs, read from its source by hand
  const expected = {
    Badge: ["None", "None"],
    Button: ["BaseButton Icon", "icons src/utils.ts"],
    FabMenu: [
      "Badge BaseMenuItem BaseOverlay BaseWrapper Icon Menu MenuItem",
      "icons src/types.ts src/utils.ts ultrahtml",
    ],
    ProgressLoading: [
      "None",
      "src/components/ProgressLoading.css src/shapes.ts",
    ],
  };
  for (const [name, [components, files]] of Object.entries(expected)) {
    test(`lists what ${name} needs`, async ({ page }) => {
      const cells = page
        .getByRole("row")
        .filter({ has: page.getByRole("rowheader", { name, exact: true }) })
        .getByRole("cell");
      await expect(cells.nth(0)).toHaveText(components);
      await expect(cells.nth(1)).toHaveText(files);
    });
  }

  test("names the components that need ultrahtml", async ({ page }) => {
    await expect(
      page.getByRole("listitem").filter({ hasText: "ultrahtml, only" })
    ).toHaveText("ultrahtml, only if you use FabMenu or Tabs.");
  });
});
