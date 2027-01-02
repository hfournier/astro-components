import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import {
  installRules,
  themingRules,
  usageRules,
} from "../internal/agent-rules";
import {
  markdownPathOf,
  roleMeanings,
  summaryOf,
} from "../internal/component-markdown";

// The llms.txt index (https://llmstxt.org): what an agent needs before it picks a component, then
// every component with its Markdown page (ADR-0058)
const intro = (site: string) => `# astro-m3-components

> Accessible, copy-paste Astro 7 + Tailwind CSS 4 components styled after Material 3. You copy a component's source into your project and edit it freely; there's no package to install.

Each component below links to a Markdown page with its props, slots, rules, examples and the files to copy with it. Read that page before using the component. The source is at https://github.com/hfournier/astro-m3-components.

### Setup

- You need Astro 7 and Tailwind CSS 4 with its \`@tailwindcss/vite\` plugin. Any npm packages a component needs are on its page.
- The components use recent browser features, such as the Popover API, invoker commands (\`command\`/\`commandfor\`), CSS anchor positioning and \`light-dark()\`. Check that your audience's browsers have them.
${installRules(site)}
- Import \`src/styles/colors.css\` and \`src/styles/theme.css\` in the global stylesheet, right after \`@import "tailwindcss";\`.
- Give \`<body>\` the theme's colors: \`class="bg-(--theme-color-surface) text-(--theme-color-on-surface)"\`.
- To copy a component by hand instead, follow "Files to copy" on its page.
- The [home page](/) has the full guide.

### Theming rules

${themingRules()}

### Using the components

${usageRules}

## Components

Each component's role is in parentheses: ${Object.entries(roleMeanings)
  .map(([role, meaning]) => `\`${role}\` is ${meaning}`)
  .join("; ")}.
`;

export const GET: APIRoute = async ({ site }) => {
  if (!site) {
    throw new Error("The install command needs `site`, in astro.config.mjs.");
  }
  const components = (await getCollection("components")).sort((a, b) =>
    a.data.name.localeCompare(b.data.name, "en")
  );
  const lines = components.map(({ id, data: { name, role, description } }) => {
    return `- [${name}](${markdownPathOf(id.replace("/documentation", ""))}): (${role}) ${summaryOf(description)}`;
  });

  return new Response(`${intro(site.origin)}\n${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
