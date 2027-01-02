/** The site's address, for links that are followed outside it, from `site` in astro.config.mjs */
export const siteOrigin = () => {
  if (!import.meta.env.SITE) {
    throw new Error(
      "The agent skill's and the registry's links need `site`, in astro.config.mjs."
    );
  }
  return new URL(import.meta.env.SITE).origin;
};
