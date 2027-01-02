// Every file a component can import, as text, for copyDependenciesOf. It's apart from that function
// because import.meta.glob only works in Vite, and the function's spec runs in Node.
export const componentSources = import.meta.glob<string>(
  [
    "/src/components/*.{astro,css}",
    "/src/i18n/*.ts",
    "/src/svgs/*.ts",
    "/src/*.ts",
  ],
  { query: "?raw", import: "default", eager: true }
);
