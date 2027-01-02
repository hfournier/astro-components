import type { APIRoute } from "astro";
import {
  copyingRules,
  themingRules,
  usageRules,
} from "../internal/agent-rules";

// An agent skill (https://agentskills.io) for projects that use the components: how the library
// works, and where a component's own docs are (ADR-0058). Keep it short, as an agent loads all of it.
const skill = (site: string) => `---
name: astro-m3-components
description: How to use astro-m3-components, accessible Material 3 styled Astro components copied into a project's src/components/ folder. Use when building or changing UI in that project, such as buttons, dialogs, menus, tabs, forms, navigation or page sections, when adding one of the components, or when changing the theme's colors.
---

# astro-m3-components

Accessible Astro and Tailwind CSS components styled after Material 3. Their source is copied into this project, in \`src/components/\`, so it's the project's own: edit it freely. The library isn't an npm package, so there's nothing to update, though some components need npm packages of their own.

## Before using a component

1. Look for it in \`src/components/\`. If it's there, use that copy, and read its \`Props\` and comments.
2. Read its docs at \`${site}/components/<id>.md\`, where the id is its name in kebab case, such as \`button-icon\` for ButtonIcon. They have its props, slots, do and don't rules, and examples. If the project's copy has been edited, its source wins over the docs.

## Adding a component

1. Find it in ${site}/llms.txt, which lists every component.
2. If the project has no \`src/styles/theme.css\`, follow Setup in ${site}/llms.txt first.
3. Copy the files under "Files to copy" on its page that the project doesn't have yet, keeping the paths. Each is at \`https://raw.githubusercontent.com/hfournier/astro-m3-components/main/<path>\`. The other components listed there are needed too, each at \`src/components/<Name>.astro\`.

${copyingRules}

## Rules

${usageRules}
${themingRules(site)}

## Changing the colors

The theme generator at ${site}/colors is an interactive page. Pick a source color and a scheme variant, then replace the project's \`src/styles/colors.css\` with the CSS it gives. If you can't use a browser, ask the user to do it and paste the CSS.
`;

export const GET: APIRoute = ({ site }) => {
  if (!site) {
    throw new Error("The skill's links need `site`, in astro.config.mjs.");
  }
  return new Response(skill(site.origin), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
