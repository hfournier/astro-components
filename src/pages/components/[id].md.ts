import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import {
  componentMarkdown,
  type ComponentDocs,
} from "../../internal/component-markdown";
import { componentSources } from "../../internal/component-sources";
import { copyDependenciesOf } from "../../internal/copy-dependencies";
import { installCommand } from "../../internal/registry";
import { siteOrigin } from "../../internal/site";
import { slotComponentsOf } from "../../internal/slot-components";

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
        slotComponents: slotComponentsOf(component, components),
      },
    };
  });
}) satisfies GetStaticPaths;

type Props = Omit<ComponentDocs, "dependencies" | "install">;

export const GET: APIRoute<Props> = ({ props, params }) =>
  new Response(
    componentMarkdown({
      ...props,
      dependencies: copyDependenciesOf(
        props.component.data.name,
        componentSources
      ),
      install: installCommand(siteOrigin(), params.id!),
    }),
    { headers: { "Content-Type": "text/markdown; charset=utf-8" } }
  );
