// A component's docs as one Markdown page, for coding agents (ADR-0058). Its sections are the HTML
// page's (src/pages/components/[id].astro), in the same order, plus the CSS custom properties and
// the files to copy.
import type { CollectionEntry } from "astro:content";
import { camelToKebabCase } from "../utils";
import type { CopyDependencies } from "./copy-dependencies";

type ComponentData = CollectionEntry<"components">["data"];

export type ComponentDocs = {
  component: CollectionEntry<"components">;
  whenToUse?: CollectionEntry<"whenToUse">;
  usage?: CollectionEntry<"usage">;
  accessibility?: CollectionEntry<"accessibility">;
  examples: CollectionEntry<"examples">[];
  /** The components that go in its slots, by name */
  slotComponents: string[];
  dependencies: CopyDependencies;
  /** The command that installs it */
  install: string;
};

export const roleMeanings: Record<ComponentData["role"], string> = {
  pattern: "used directly",
  primitive: "a building block for other components, rather than used directly",
  internal: "only for the components that render it, never used directly",
};

/** A description's first paragraph, on one line */
export const summaryOf = (description: string) =>
  description
    .trim()
    .split(/\n\s*\n/)[0]
    .replace(/\s+/g, " ");

export const markdownPathOf = (id: string) => `/components/${id}.md`;

const linkTo = (name: string) =>
  `[${name}](${markdownPathOf(camelToKebabCase(name))})`;

// Inline code. One that has backticks of its own needs two around it.
const code = (text: string) =>
  text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``;

// A fence longer than any in the code, so a code block in an example doesn't end it
const codeBlock = (source: string) => {
  const longest = Math.max(
    2,
    ...[...source.matchAll(/`{3,}/g)].map(([fence]) => fence.length)
  );
  const fence = "`".repeat(longest + 1);
  return `${fence}astro\n${source}\n${fence}`;
};

// A list item, its later lines indented so they stay in it
const item = (text: string) => `- ${text.trim().replace(/\n(?=.)/g, "\n  ")}`;

const list = (items: string[]) => items.map(item).join("\n");

const section = (heading: string, ...blocks: (string | false | undefined)[]) =>
  [`## ${heading}`, ...blocks].filter(Boolean).join("\n\n");

const attributesSentence = ({ extends: extendsInfo, props }: ComponentData) => {
  if (!extendsInfo) return undefined;
  const source =
    extendsInfo.kind === "component"
      ? `${linkTo(extendsInfo.name)}'s properties`
      : `the native attributes of ${extendsInfo.tag.map((tag) => `\`<${tag}>\``).join(" or ")}`;
  return `It ${props?.length ? "also " : ""}accepts ${source}.`;
};

const propItem = (prop: NonNullable<ComponentData["props"]>[number]) => {
  const facts = [
    code(prop.type),
    prop.required ? "required" : "optional",
    prop.default && `default ${code(prop.default)}`,
  ].filter(Boolean);
  return `${code(prop.name)} (${facts.join(", ")}): ${prop.description}`;
};

const slotItem = (slot: NonNullable<ComponentData["slots"]>[number]) => {
  const accepts =
    slot.kind === "component"
      ? `${slot.multiple ? "one or more" : "a single"} ${linkTo(slot.component)}`
      : slot.kind === "text"
        ? "text only"
        : "any content";
  return `${code(slot.name)} (${accepts}): ${slot.description}`;
};

// The loader in src/svgs/ finds the icon files with a glob, so they aren't among its imports
const filesOf = ({ files }: CopyDependencies) =>
  files.some((file) => file.startsWith("src/svgs/"))
    ? [...files, "src/assets/svgs/"]
    : files;

const rulesOf = (
  rules: NonNullable<ComponentData["rules"]>,
  kind: "do" | "dont"
) => rules.filter((rule) => rule.kind === kind).map(({ text }) => text);

export const componentMarkdown = ({
  component,
  whenToUse,
  usage,
  accessibility,
  examples,
  slotComponents,
  dependencies,
  install,
}: ComponentDocs) => {
  const { data, body } = component;
  const { name, role, parents, rules } = data;
  const dos = rules ? rulesOf(rules, "do") : [];
  const donts = rules ? rulesOf(rules, "dont") : [];
  // It doesn't import these, so they aren't among its dependencies (ADR-0052)
  const alsoInSlots = slotComponents.filter(
    (slotComponent) => !dependencies.components.includes(slotComponent)
  );

  const sections = [
    `# ${name}`,
    data.description.trim(),
    list(
      [
        `Role: ${role} (${roleMeanings[role]})`,
        parents &&
          `${role === "internal" ? "Rendered by" : "Only used in the slot of"}: ${parents.map(linkTo).join(", ")}`,
        `Source: \`src/components/${name}.astro\``,
        data.mdn && `MDN: ${data.mdn}`,
      ].filter((fact) => fact !== undefined)
    ),
    whenToUse?.body && section("When to use it", whenToUse.body.trim()),
    usage &&
      section(
        "Usage",
        usage.data.description.trim(),
        usage.data.show !== "none" && usage.body && codeBlock(usage.body.trim())
      ),
    rules &&
      section(
        "Do and don't",
        dos.length > 0 && `### Do\n\n${list(dos)}`,
        donts.length > 0 && `### Don't\n\n${list(donts)}`
      ),
    body?.trim(),
    accessibility?.body && section("Accessibility", accessibility.body.trim()),
    (data.props || data.extends) &&
      section(
        "Properties",
        list((data.props ?? []).map(propItem)),
        attributesSentence(data)
      ),
    data.cssProps?.length &&
      section(
        "CSS custom properties",
        list(
          data.cssProps.map(
            (cssProp) => `${code(cssProp.name)}: ${cssProp.description}`
          )
        )
      ),
    data.slots?.length && section("Slots", list(data.slots.map(slotItem))),
    section(
      "Files to copy",
      `\`${install}\` copies all of these. To copy them by hand:`,
      list([
        `The component: \`src/components/${name}.astro\``,
        ...(dependencies.components.length > 0
          ? [
              `Other components: ${dependencies.components.map(linkTo).join(", ")}`,
            ]
          : []),
        ...(alsoInSlots.length > 0
          ? [
              `Components for its slots, if you use them: ${alsoInSlots.map(linkTo).join(", ")}`,
            ]
          : []),
        ...(filesOf(dependencies).length > 0
          ? [`Shared files: ${filesOf(dependencies).map(code).join(", ")}`]
          : []),
        ...(dependencies.packages.length > 0
          ? [`npm packages: ${dependencies.packages.map(code).join(", ")}`]
          : []),
        ...(dependencies.devPackages.length > 0
          ? [
              `npm packages to type-check it: ${dependencies.devPackages.map(code).join(", ")}`,
            ]
          : []),
      ])
    ),
    examples.length > 0 &&
      section(
        "Examples",
        ...examples.map(({ data: { title, description }, body }) =>
          [`### ${title}`, description.trim(), body && codeBlock(body.trim())]
            .filter(Boolean)
            .join("\n\n")
        )
      ),
  ];

  return (
    sections
      .filter(Boolean)
      .join("\n\n")
      // The docs link to the HTML pages
      .replace(/\]\(\/components\/([\w-]+)(?=[)#])/g, "](/components/$1.md") +
    "\n"
  );
};
