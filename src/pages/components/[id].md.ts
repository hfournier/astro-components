import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import {
  componentMarkdown,
  type ComponentDocs,
} from "../../internal/component-markdown";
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
        // Those its slots name, and those that say they only go in it
        slotComponents: [
          ...new Set([
            ...(component.data.slots ?? []).flatMap((slot) =>
              slot.kind === "component" ? slot.component : []
            ),
            ...components
              .filter(
                ({ data }) =>
                  data.role !== "internal" &&
                  data.parents?.includes(component.data.name)
              )
              .map(({ data }) => data.name),
          ]),
        ].sort(),
      },
    };
  });
}) satisfies GetStaticPaths;

type Props = Omit<ComponentDocs, "dependencies">;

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
