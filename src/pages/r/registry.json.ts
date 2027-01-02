import type { APIRoute } from "astro";
import { getRegistryItems } from "../../internal/registry-data";
import { siteOrigin } from "../../internal/site";

// The registry's index: every item, without its files' content
export const GET: APIRoute = async () => {
  const items = await getRegistryItems();
  return Response.json({
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "astro-m3-components",
    homepage: siteOrigin(),
    items: items.map((item) => ({
      ...item,
      files: item.files.map(({ path, type, target }) => ({
        path,
        type,
        target,
      })),
    })),
  });
};
