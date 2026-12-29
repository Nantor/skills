import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const [output = "_site-smoke", prefix = "/"] = process.argv.slice(2);
assert.ok(prefix.startsWith("/") && prefix.endsWith("/"), "Use a URL prefix like / or /preview/");
const outputStat = await stat(output).catch(() => null);
assert.ok(outputStat?.isDirectory(), `Output directory not found: ${output}. Build first, or pass the build's output path.`);
const read = (path) => readFile(join(output, path), "utf8");
const href = (path) => `href="${prefix}${path}"`;
const has = (content, fragment, label) => {
  assert.ok(content.includes(fragment), `${label}: missing ${JSON.stringify(fragment)}`);
};

const home = await read("index.html");
has(home, '<nav aria-label="Site">', "homepage includes nav");
has(home, href("assets/site.css"), "CSS URL");
has(home, href("posts/first/"), "collection link");
has(home, "<!-- eleventy-skill-smoke -->", "HTML transform");
has(home, "First post", "first entry");
has(home, "Second post", "second entry");
has(home, 'datetime="2026-01-09"', "date filter");
assert.ok(home.indexOf("Second post") < home.indexOf("First post"), "Posts should be newest first");
assert.ok(!home.includes("Unpublished smoke draft"), "Draft leaked into homepage collection");
await assert.rejects(stat(join(output, "posts", "draft", "index.html")), { code: "ENOENT" });

has(await read("posts/first/index.html"), "First post / Front matter section", "computed value and cascade");
has(await read("posts/second/index.html"), "Section: Field notes.", "directory data");
const alpha = await read("projects/alpha/index.html");
const beta = await read("projects/beta/index.html");
has(alpha, "<h1>Alpha</h1>", "first pagination alias");
has(beta, "<h1>Beta</h1>", "second pagination alias");
has(alpha, `rel="next" ${href("projects/beta/")}`, "pagination next link");
has(beta, `rel="prev" ${href("projects/alpha/")}`, "pagination previous link");
assert.ok(!alpha.includes('rel="prev"') && !beta.includes('rel="next"'), "Pagination boundaries");
has(await read("status/index.html"), "<h1>Build status</h1>", "virtual template");
has(await read("assets/site.css"), "max-width: 65ch", "passthrough copy");
const catalog = await read("catalog.json");
assert.ok(!catalog.includes("eleventy-skill-smoke"), "HTML transform marker leaked into catalog.json");
assert.deepEqual(JSON.parse(catalog), [
  { slug: "alpha", title: "Alpha" },
  { slug: "beta", title: "Beta" },
]);
console.log(`Eleventy smoke assertions passed for ${output} with URL prefix ${prefix}.`);
