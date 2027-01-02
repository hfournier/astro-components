import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { componentCategories } from "./types";

const propSchema = z.object({
  name: z.string(),
  type: z.string(),
  required: z.boolean(),
  default: z.string().nullable().optional(),
  description: z.string(),
});

const slotSchema = z.discriminatedUnion("kind", [
  z.object({
    name: z.string(),
    description: z.string(),
    kind: z.literal("any"),
  }),
  z.object({
    name: z.string(),
    description: z.string(),
    kind: z.literal("text"),
  }),
  z.object({
    name: z.string(),
    description: z.string(),
    kind: z.literal("component"),
    component: z.string(),
    multiple: z.boolean().default(false),
  }),
]);

const cssPropSchema = z.object({
  name: z.string(),
  description: z.string(),
});

// A way of using the component that type-checks and renders, but is right or wrong all the same
// (ADR-0057). The text is inline Markdown.
const ruleSchema = z.object({
  kind: z.enum(["do", "dont"]),
  text: z.string(),
});

const extendsSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("element"),
    tag: z.array(z.string()).min(1),
  }),
  z.object({
    kind: z.literal("component"),
    name: z.string(),
  }),
]);

const metaSchema = z.object({
  title: z.string().max(60),
  description: z.string().max(160),
});

const components = defineCollection({
  loader: glob({ pattern: "**/documentation.mdx", base: "./src/docs" }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    category: z.enum(componentCategories),
    role: z.enum(["primitive", "pattern", "internal"]),
    meta: metaSchema,
    mdn: z.url().optional(),
    props: z.array(propSchema).optional(),
    slots: z.array(slotSchema).optional(),
    cssProps: z.array(cssPropSchema).optional(),
    extends: extendsSchema.nullable().optional(),
    parents: z.array(z.string()).min(1).optional(),
    rules: z.array(ruleSchema).min(1).optional(),
  }),
});

const usage = defineCollection({
  loader: glob({ pattern: "**/usage.mdx", base: "./src/docs" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    show: z.enum(["both", "code-only", "preview-only", "none"]).default("both"),
  }),
});

// Guidance sections every component can have, rendered by the page in a fixed place under a
// fixed heading, so they can't drift in name or order the way free prose in a
// documentation.mdx body does. The body holds only the heading-less section content.
const whenToUse = defineCollection({
  loader: glob({ pattern: "**/when-to-use.mdx", base: "./src/docs" }),
  schema: z.object({}),
});

const accessibility = defineCollection({
  loader: glob({ pattern: "**/accessibility.mdx", base: "./src/docs" }),
  schema: z.object({}),
});

const examples = defineCollection({
  loader: glob({ pattern: "**/example-*.mdx", base: "./src/docs" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
  }),
});

const tests = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/tests" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
  }),
});

export const collections = {
  accessibility,
  components,
  examples,
  tests,
  usage,
  whenToUse,
};
