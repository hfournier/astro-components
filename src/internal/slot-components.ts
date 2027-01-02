import type { CollectionEntry } from "astro:content";

/**
 * The names of the components that go in a component's slots: those its slots name, and those that
 * say they only go in it. It doesn't import them, so they aren't among its copy dependencies
 * (ADR-0052).
 */
export const slotComponentsOf = (
  { data: { name, slots = [] } }: CollectionEntry<"components">,
  components: CollectionEntry<"components">[]
) =>
  [
    ...new Set([
      ...slots.flatMap((slot) =>
        slot.kind === "component" ? slot.component : []
      ),
      ...components
        .filter(
          ({ data }) => data.role !== "internal" && data.parents?.includes(name)
        )
        .map(({ data }) => data.name),
    ]),
  ].sort();
