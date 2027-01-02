import type { APIRoute, GetStaticPaths } from "astro";
import type { RegistryItem } from "../../internal/registry";
import { getRegistryItems } from "../../internal/registry-data";

export const getStaticPaths = (async () => {
  const items = await getRegistryItems(new URL(import.meta.env.SITE));
  return items.map((item) => ({
    params: { name: item.name },
    props: { item },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ item: RegistryItem }> = ({ props }) =>
  Response.json(props.item);
