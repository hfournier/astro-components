// Types only the docs site needs. They're apart from src/types.ts, which people copy into projects
// that don't have its content collections.
import type { CollectionEntry } from "astro:content";

// A prop/slot paired with the heading id already assigned to it in the table
// of contents, so consumers don't have to re-derive the id by matching on
// display text (fragile: collides on repeated/duplicate names).
export type PropWithHeadingType = NonNullable<
  CollectionEntry<"components">["data"]["props"]
>[number] & { headingId: string };

export type SlotWithHeadingType = {
  slot: NonNullable<CollectionEntry<"components">["data"]["slots"]>[number];
  headingId: string;
};
