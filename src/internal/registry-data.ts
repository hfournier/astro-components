import { getCollection } from "astro:content";
import { componentSources, themeAndIconSources } from "./component-sources";
import { registryItems } from "./registry";

/** The site's registry items, for the endpoints in src/pages/r/ */
export const getRegistryItems = async (site: URL | undefined) => {
  if (!site) {
    throw new Error("The registry's links need `site`, in astro.config.mjs.");
  }
  return registryItems(
    await getCollection("components"),
    { ...componentSources, ...themeAndIconSources },
    site.origin
  );
};
