// What every agent using the components has to know, whichever it picks. /llms.txt and the agent
// skill, /skill.md, both have these, so they can't drift apart (ADR-0058).

// src/assets/svgs/ is a folder, so it can't be fetched as one file
export const iconFiles =
  "For `src/assets/svgs/`, copy `<name>.svg` for every name in `src/svgs/icon-names.ts`. A listed icon without its file fails the build when it's used.";

// `site` goes before the links: the skill is read outside the site, so its links are absolute.
export const themingRules = (site = "") =>
  `
- Colors are Material 3 color roles, custom properties named \`--theme-color-<role>\`, used as \`bg-(--theme-color-primary)\`. Each has a light and a dark value, and follows the operating system's color scheme.
- Put content on a background with the \`bgColor\` prop of Section, Header, Footer, Aside or Main, not with a \`bg-*\` class. It also sets the text, link and focus ring colors that go with the background.
- Tonal palette steps, such as \`bg-theme-primary-500\`, are for page content only, never inside a component. They have no dark value, and their contrast is up to you.
- Don't edit \`colors.css\` by hand. Generate it from a source color at [/colors](${site}/colors).
`.trim();

export const usageRules = `
- Open a dialog with a button that has \`command="show-modal"\` and \`commandfor\` set to the dialog's \`id\`. For a popover or a menu, use \`command="toggle-popover"\`. Don't write a click listener for it.
- Never use a component whose role is \`internal\`, such as TabList. Use the one that renders it.
`.trim();
