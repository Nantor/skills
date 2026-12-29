export const data = { permalink: "catalog.json", eleventyExcludeFromCollections: true };

export function render({ projects }) {
  return JSON.stringify(projects.map(({ slug, title }) => ({ slug, title })), null, 2) + "\n";
}
