/* eslint-disable */
// @ts-nocheck
import A from "./internal/mdx/A.astro";
import Blockquote from "./internal/mdx/Blockquote.astro";
import H1 from "./internal/mdx/H1.astro";
import H2 from "./internal/mdx/H2.astro";
import H3 from "./internal/mdx/H3.astro";
import H4 from "./internal/mdx/H4.astro";
import H5 from "./internal/mdx/H5.astro";
import H6 from "./internal/mdx/H6.astro";
import Li from "./internal/mdx/Li.astro";
import Ol from "./internal/mdx/Ol.astro";
import P from "./internal/mdx/P.astro";
import Pre from "./internal/mdx/Pre.astro";
import Ul from "./internal/mdx/Ul.astro";

// Every component, by name, so an MDX page can use any of them without importing it
const allComponents = Object.fromEntries(
  Object.entries(
    import.meta.glob("./components/*.astro", { eager: true, import: "default" })
  ).map(([path, component]) => [
    path.replace("./components/", "").replace(".astro", ""),
    component,
  ])
);

export const components = {
  a: A,
  blockquote: Blockquote,
  h1: H1,
  h2: H2,
  h3: H3,
  h4: H4,
  h5: H5,
  h6: H6,
  li: Li,
  ol: Ol,
  p: P,
  pre: Pre,
  ul: Ul,
  ...allComponents,
};
