import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { markdownPathOf, roleMeanings } from "../internal/component-markdown";

// The llms.txt index (https://llmstxt.org): what an agent needs before it picks a component, then
// every component with its Markdown page (ADR-0058)
const intro = `# astro-m3-components

> Accessible, copy-paste Astro 7 + Tailwind CSS 4 components styled after Material 3. You copy a component's source into your project and edit it freely; there's no package to install.

Each component below links to a Markdown page with its props, slots, rules, examples and the files to copy with it. Read that page before using the component. The source is at https://github.com/hfournier/astro-m3-components.

### Setup

- You need Astro 7 and Tailwind CSS 4 with its \`@tailwindcss/vite\` plugin. Any npm packages a component needs are on its page.
- The components use recent browser features, such as the Popover API, invoker commands (\`command\`/\`commandfor\`), CSS anchor positioning and \`light-dark()\`. Check that your audience's browsers have them.
- Copy \`src/styles/colors.css\` and \`src/styles/theme.css\`, and import both in the global stylesheet, right after \`@import "tailwindcss";\`.
- Give \`<body>\` the theme's colors: \`class="bg-(--theme-color-surface) text-(--theme-color-on-surface)"\`.
- Copy each component to \`src/components/\`, keeping the paths under "Files to copy" on its page, and import it by its file, such as \`import Button from "../components/Button.astro";\`. The examples leave the imports out.
- In \`src/types.ts\`, delete \`PropWithHeadingType\`, \`SlotWithHeadingType\` and the \`astro:content\` import. Only the docs site uses them.
- The [home page](/) has the full guide.

### Theming rules

- Colors are Material 3 color roles, custom properties named \`--theme-color-<role>\`, used as \`bg-(--theme-color-primary)\`. Each has a light and a dark value, and follows the operating system's color scheme.
- Put content on a background with the \`bgColor\` prop of Section, Header, Footer, Aside or Main, not with a \`bg-*\` class. It also sets the text, link and focus ring colors that go with the background.
- Tonal palette steps, such as \`bg-theme-primary-500\`, are for page content only, never inside a component. They have no dark value, and their contrast is up to you.
- Don't edit \`colors.css\` by hand. Generate it from a source color at [/colors](/colors).

## Components

Each component's role is in parentheses: ${Object.entries(roleMeanings)
  .map(([role, meaning]) => `\`${role}\` is ${meaning}`)
  .join("; ")}.
`;

export const GET: APIRoute = async () => {
  const components = (await getCollection("components")).sort((a, b) =>
    a.data.name.localeCompare(b.data.name, "en")
  );
  const lines = components.map(({ id, data: { name, role, description } }) => {
    // The first paragraph, on one line. The rest is on the component's page.
    const summary = description
      .trim()
      .split(/\n\s*\n/)[0]
      .replace(/\s+/g, " ");
    return `- [${name}](${markdownPathOf(id.replace("/documentation", ""))}): (${role}) ${summary}`;
  });

  return new Response(`${intro}\n${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
