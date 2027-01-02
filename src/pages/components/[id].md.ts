import { getCollection, type CollectionEntry } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { componentMarkdown } from "../../internal/component-markdown";
import { componentSources } from "../../internal/component-sources";
import { copyDependenciesOf } from "../../internal/copy-dependencies";

export const getStaticPaths = (async () => {
  const [components, whenToUse, usage, accessibility, examples] =
    await Promise.all([
      getCollection("components"),
      getCollection("whenToUse"),
      getCollection("usage"),
      getCollection("accessibility"),
      getCollection("examples"),
    ]);

  return components.map((component) => {
    const id = component.id.replace("/documentation", "");
    return {
      params: { id },
      props: {
        component,
        whenToUse: whenToUse.find((entry) => entry.id === `${id}/when-to-use`),
        usage: usage.find((entry) => entry.id === `${id}/usage`),
        accessibility: accessibility.find(
          (entry) => entry.id === `${id}/accessibility`
        ),
        examples: examples.filter((entry) => entry.id.startsWith(`${id}/`)),
      },
    };
  });
}) satisfies GetStaticPaths;

type Props = {
  component: CollectionEntry<"components">;
  whenToUse?: CollectionEntry<"whenToUse">;
  usage?: CollectionEntry<"usage">;
  accessibility?: CollectionEntry<"accessibility">;
  examples: CollectionEntry<"examples">[];
};

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(
    componentMarkdown({
      ...props,
      dependencies: copyDependenciesOf(
        props.component.data.name,
        componentSources
      ),
    }),
    { headers: { "Content-Type": "text/markdown; charset=utf-8" } }
  );
