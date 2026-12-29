export const config = {
  dir: { input: "src", output: "_site" },
  markdownTemplateEngine: "njk",
};

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.setNunjucksEnvironmentOptions({ autoescape: true });
  eleventyConfig.addFilter("isoDay", (date) => date.toISOString().slice(0, 10));

  eleventyConfig.addPreprocessor("omit-drafts", "md", (data) => {
    if (data.draft === true && process.env.ELEVENTY_RUN_MODE === "build") return false;
  });

  eleventyConfig.addTransform("smoke-marker", function (content) {
    if (!this.page.outputPath || !this.page.outputPath.endsWith(".html")) return content;
    return `${content}\n<!-- eleventy-skill-smoke -->\n`;
  });

  eleventyConfig.addTemplate("status.njk", "<h1>{{ title }}</h1>", {
    title: "Build status",
    layout: "base.njk",
    eleventyExcludeFromCollections: true,
  });
}
