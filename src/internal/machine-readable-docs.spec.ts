import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test, expect } from "../tests/support/a11y-fixture";

// /llms.txt, /components/<id>.md and /skill.md, compared with the files they're generated from (ADR-0058)
const docsDir = new URL("../docs/", import.meta.url);
const documented = readdirSync(docsDir)
  .filter((id) => existsSync(new URL(`${id}/documentation.mdx`, docsDir)))
  .map((id) => {
    const source = readFileSync(
      new URL(`${id}/documentation.mdx`, docsDir),
      "utf8"
    );
    const frontmatter = source.split(/^---$/m)[1];
    // The names in one of the frontmatter's lists, such as `props`
    const namesIn = (key: string) => {
      const list = new RegExp(`^${key}:\\n((?: .*\\n|\\n)+)`, "m").exec(
        frontmatter
      )?.[1];
      return [...(list ?? "").matchAll(/^ {2}- name: (.+)$/gm)].map(
        ([, name]) => name.replace(/^["']|["']$/g, "")
      );
    };
    return {
      id,
      name: /^name: (.+)$/m.exec(frontmatter)![1],
      role: /^role: (.+)$/m.exec(frontmatter)![1],
      props: namesIn("props"),
      cssProps: namesIn("cssProps"),
      slots: namesIn("slots"),
      body: source.replace(/^---\n[\s\S]*?\n---\n/, "").trim(),
      examples: readdirSync(new URL(`${id}/`, docsDir))
        .filter((file) => file.startsWith("example-"))
        .map((file) =>
          readFileSync(new URL(`${id}/${file}`, docsDir), "utf8")
            .replace(/^---\n[\s\S]*?\n---\n/, "")
            .trim()
        ),
    };
  });

/** The text under one of a Markdown page's h2s */
const sectionOf = (markdown: string, heading: string) =>
  markdown.split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? "";

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "plain text, the same in every browser"
);

test.describe("/llms.txt", () => {
  test("lists every documented component, its role and its Markdown page", async ({
    request,
  }) => {
    const response = await request.get("/llms.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");

    const text = await response.text();
    expect(text).toMatch(/^# astro-m3-components\n\n> /);
    // llmstxt.org keeps h2s for lists of links
    expect(text.match(/^## .+$/gm)).toEqual(["## Components"]);
    const listed = [
      ...text.matchAll(
        /^- \[(\w+)\]\(\/components\/([\w-]+)\.md\): \((\w+)\) ./gm
      ),
    ].map(([, name, id, role]) => ({ name, id, role }));
    const byId = (a: { id: string }, b: { id: string }) =>
      a.id < b.id ? -1 : 1;
    expect(listed.sort(byId)).toEqual(
      documented.map(({ id, name, role }) => ({ name, id, role })).sort(byId)
    );
  });

  test("is linked from the home page", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("main").getByRole("link", { name: "/llms.txt" })
    ).toHaveAttribute("href", "/llms.txt");
  });
});

test.describe("/components/<id>.md", () => {
  test("has every component's props, CSS props, slots and examples, and links to pages that exist", async ({
    request,
  }) => {
    for (const {
      id,
      name,
      props,
      cssProps,
      slots,
      examples,
      body,
    } of documented) {
      await test.step(id, async () => {
        const response = await request.get(`/components/${id}.md`);
        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toContain("text/markdown");

        const markdown = await response.text();
        expect(markdown.startsWith(`# ${name}\n`)).toBe(true);
        for (const [heading, names] of [
          ["Properties", props],
          ["CSS custom properties", cssProps],
          ["Slots", slots],
        ] as const) {
          const section = sectionOf(markdown, heading);
          expect(
            [...section.matchAll(/^- `([^`]+)`/gm)].map(([, name]) => name),
            heading
          ).toEqual(names);
        }
        for (const example of examples) expect(markdown).toContain(example);

        // The documentation.mdx body follows other sections, so it needs a heading of its own
        expect(body, "body starts with an h2").toMatch(/^(## |$)/);

        // Links go to the Markdown pages, not the HTML ones
        const linked = [
          ...markdown.matchAll(/\]\(\/components\/([^)#]+)/g),
        ].map(([, path]) => path);
        const pages = documented.map(({ id }) => `${id}.md`);
        expect(linked.filter((path) => !pages.includes(path))).toEqual([]);
      });
    }
  });

  test("has the page's sections, in its order, with the files to copy", async ({
    request,
  }) => {
    const button = await (await request.get("/components/button.md")).text();
    const headings = [
      "Usage",
      "Do and don't",
      "Style by emphasis",
      "Accessibility",
      "Properties",
      "Slots",
      "Files to copy",
      "Examples",
    ];
    expect(
      [...button.matchAll(/^## (.+)$/gm)]
        .map(([, heading]) => heading)
        .filter((heading) => headings.includes(heading))
    ).toEqual(headings);

    expect(sectionOf(button, "Do and don't")).toContain('Pass `type="submit"`');
    expect(button).toContain(
      "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button"
    );
    const files = sectionOf(button, "Files to copy");
    expect(files).toContain(
      "npx shadcn@latest add https://astro-m3-components.netlify.app/r/button.json"
    );
    expect(files).toContain("[BaseButton](/components/base-button.md)");
    expect(files).toContain("`src/utils.ts`");
    expect(files).toContain("`src/assets/svgs/`");
    expect(files).toContain("`tailwind-merge`");
  });

  test("names the components that go in its slots among the files to copy", async ({
    request,
  }) => {
    for (const [id, children] of [
      ["tabs", ["tab"]],
      // Not named by their slot, only by their own `parents`
      ["menu", ["menu-item", "menu-group"]],
      ["carousel", ["carousel-item"]],
    ] as const) {
      const markdown = await (await request.get(`/components/${id}.md`)).text();
      const files = sectionOf(markdown, "Files to copy");
      for (const child of children)
        expect(files, id).toContain(`(/components/${child}.md)`);
    }
  });

  test("says when a component isn't for use on its own", async ({
    request,
  }) => {
    const tabList = await (await request.get("/components/tab-list.md")).text();
    expect(tabList).toContain("Role: internal");
    expect(tabList).toContain("[Tabs](/components/tabs.md)");
  });
});

test.describe("/skill.md", () => {
  test("is a short skill, with its name and when to use it", async ({
    request,
  }) => {
    const response = await request.get("/skill.md");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/markdown");

    const skill = await response.text();
    expect(skill).toMatch(
      /^---\nname: astro-m3-components\ndescription: [^\n:]{1,1024}\n---\n/
    );
    expect(skill.split("\n").length).toBeLessThan(100);
  });

  // It's read in another project, where a relative link goes nowhere
  test("has only absolute links, and those to the site go to pages that exist", async ({
    request,
  }) => {
    const skill = await (await request.get("/skill.md")).text();
    expect(skill).not.toMatch(/\]\(\//);

    const site = "https://astro-m3-components.netlify.app";
    const paths = [
      ...skill.matchAll(new RegExp(`${site}(/[\\w./<>-]*[\\w>])`, "g")),
    ].map(([, path]) => path.replace("<id>", "button"));
    expect(paths).toEqual(
      expect.arrayContaining(["/llms.txt", "/components/button.md", "/colors"])
    );
    for (const path of paths)
      expect((await request.get(path)).status(), path).toBe(200);
  });

  test("has the same rules as /llms.txt", async ({ request }) => {
    const [skill, index] = await Promise.all(
      ["/skill.md", "/llms.txt"].map(async (path) =>
        (await request.get(path)).text()
      )
    );
    for (const rule of [
      "`bgColor`",
      "`--theme-color-<role>`",
      "`bg-theme-primary-500`",
      '`command="show-modal"`',
      "`yes n |`",
      "/r/theme.json",
    ]) {
      const line = index.split("\n").find((line) => line.includes(rule));
      expect(line, rule).toBeTruthy();
      expect(skill, rule).toContain(line!);
    }
  });

  test("is linked from the home page, with a command that saves it", async ({
    page,
  }) => {
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("link", { name: "agent skill" })
    ).toHaveAttribute("href", "/skill.md");
    await expect(main).toContainText(
      "curl --create-dirs -o .claude/skills/astro-m3-components/SKILL.md https://astro-m3-components.netlify.app/skill.md"
    );
  });
});
