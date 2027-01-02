import { getCollection } from "astro:content";
import { componentSources, themeAndIconSources } from "./component-sources";
import { registryItems } from "./registry";
import { siteOrigin } from "./site";

/** The site's registry items, for the endpoints in src/pages/r/ */
export const getRegistryItems = async () =>
  registryItems(
    await getCollection("components"),
    { ...componentSources, ...themeAndIconSources },
    siteOrigin()
  );
