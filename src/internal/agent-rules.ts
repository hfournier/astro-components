import { installCommand } from "./registry";

// What every agent using the components has to know, whichever it picks. /llms.txt and the agent
// skill, /skill.md, both have these, so they can't drift apart (ADR-0058).

/** How to install components from the registry (ADR-0059) */
export const installRules = (site: string) =>
  `
- Install a component with the shadcn CLI: \`${installCommand(site, "<id>")}\`, where the id is its name in kebab case. It copies every file the component needs, and installs its npm packages with the package manager the project already uses. Use that package manager's own runner in place of \`npx\`, such as \`pnpm dlx\`. To install several, give it several URLs.
- With the project's first component, install the theme too: \`${installCommand(site, "theme", "<id>")}\`. Don't install the theme again later, as that would replace the project's own colors.
- The CLI asks before it overwrites a file that differs from the library's latest, because the project edited it or copied it a while ago. Keep the project's, and if the new component needs something that file lacks, such as a helper in \`src/utils.ts\`, add it. If you can't answer its questions, put \`yes n |\` before the command, using Git Bash on Windows, as it doesn't work in PowerShell. Left unanswered, the CLI stops partway without an error, so check that the component's files are there. Never use \`--overwrite\`.
`.trim();

// `site` goes before the links: the skill is read outside the site, so its links are absolute.
export const themingRules = (site = "") =>
  `
- Colors are Material 3 color roles, custom properties named \`--theme-color-<role>\`, used as \`bg-(--theme-color-primary)\`. Each has a light and a dark value, and follows the operating system's color scheme.
- Put content on a background with the \`bgColor\` prop of Article, Aside, Figure, Footer, Header, Main or Section, or of Surface for an area with no meaning of its own, not with a \`bg-*\` class. It also sets the text, link and focus ring colors that go with the background.
- Tonal palette steps, such as \`bg-theme-primary-500\`, are for page content only, never inside a component. They have no dark value, and their contrast is up to you.
- Don't edit \`colors.css\` by hand. Generate it from a source color at [/colors](${site}/colors).
`.trim();

export const usageRules = `
- Import a component by its file, such as \`import Button from "../components/Button.astro";\`. The examples in the docs leave the imports out.
- Open a dialog with a button that has \`command="show-modal"\` and \`commandfor\` set to the dialog's \`id\`. For a popover or a menu, use \`command="toggle-popover"\`, and for a snackbar, \`command="show-popover"\`. Don't write a click listener for it.
- Never use a component whose role is \`internal\`, such as BaseWrapper or TabList. Use the ones built on it.
`.trim();
