import type { APIRoute } from "astro";
import { getRegistryItems } from "../../internal/registry-data";

// The registry's index: every item, without its files' content
export const GET: APIRoute = async ({ site }) => {
  const items = await getRegistryItems(site);
  return Response.json({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "astro-m3-components",
    homepage: site!.origin,
    items: items.map((item) => ({
      ...item,
      $schema: undefined,
      files: item.files.map(({ path, type, target }) => ({
        path,
        type,
        target,
      })),
    })),
  });
};
