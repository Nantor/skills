# Assets, bundled plugins, and official integrations

## Pick the output mechanism

| Goal | Use |
| --- | --- |
| Publish already-built CSS/JS, fonts, static images, icons, or `robots.txt` | `addPassthroughCopy({ "src/assets": "assets" })` or a narrow file mapping. Source globs are relative to the project root, not `dir.input`; destination is relative to the output root. A plain source directory within the input normally preserves its path relative to input. Broad globs can publish secrets or collide; directory mappings are easier to reason about. |
| Move page-relative assets with permalink changes | v3.1+ `addPassthroughCopy("src/posts/**/*.png", { mode: "html-relative" })`. Use string/array globs, not a source-to-output mapping in this mode. Referenced relative URLs in generated HTML drive copies; unreferenced files and root-relative URLs don't qualify. Confirm final HTML and artifacts on a clean build. |
| Serve assets directly during local preview | `setServerPassthroughCopyBehavior("passthrough")` opts into emulation on v3. Verify with a normal build: emulation can make a URL work under `--serve` without a copied file. |
| Accumulate small text fragments per page | Core v3 Bundle. `addBundle("css")` registers a paired shortcode; `getBundle` retrieves content, `getBundleFileUrl` gives a file URL for a hashed bundle. Use named buckets for ordering/grouping, and configured transforms for optional processing. Not an npm/ESM graph bundler, transpiler or built-in minifier. |
| Process Sass or browser dependencies | Sass compiler via custom template extension, or an external command/bundler. Use Vite integration when you need its middleware/postbuild workflow. Don't introduce a bundler just to copy assets. |

```nunjucks
{# After eleventyConfig.addBundle("css") #}
{% css %}main { max-width: 65ch; }{% endcss %}
<link rel="stylesheet" href="{% getBundleFileUrl 'css' %}">
```

In a prefixed deployment, inspect the generated bundle URL under that prefix; apply exactly one intentional URL strategy. For snippets rather than standalone files, emit `{% getBundle 'css' %}` inside a `<style>` element. Restrict copied files to public assets independently of `.gitignore`/template exclusions. Official sources: [copy](https://www.11ty.dev/docs/copy/), [assets](https://www.11ty.dev/docs/assets/), [Bundle](https://www.11ty.dev/docs/plugins/bundle/), [Sass](https://www.11ty.dev/docs/languages/sass/).

## Bundled with `@11ty/eleventy` (v3)

Import the exact named export and explicitly register the feature via `eleventyConfig.addPlugin(...)` unless noted. No additional npm install is required. In CJS use dynamic `await import("@11ty/eleventy")` when runtime support for `require(ESM)` is uncertain. These features are independent; enable only those needed.

| Bundled feature | API, use, and gotchas |
| --- | --- |
| [Render](https://www.11ty.dev/docs/plugins/render/) | `RenderPlugin` adds `renderTemplate` (paired), `renderFile`, and `renderContent`. Pass explicit data; `renderFile` paths are project-root-relative. v3 doesn't process target-file front matter in `renderFile`, and a raw string is not an `11ty.js` module. Render only trusted templates, never arbitrary user-supplied strings. |
| [i18n](https://www.11ty.dev/docs/plugins/i18n/) | `I18nPlugin`, typically `{ defaultLanguage: "en" }`, provides `page.lang`, `locale_url` and `locale_links`. Choose `errorMode: "strict"`, `"allow-fallback"` or `"never"` deliberately. It maps localized pages, not translated strings/dates. Test missing and paginated translations against the installed version. |
| [HTML Base](https://www.11ty.dev/docs/plugins/html-base/) | `HtmlBasePlugin` applies `pathPrefix` to supported HTML URLs. Provides `htmlBaseUrl`, `transformWithHtmlBase`, and `addPathPrefixToFullUrl` for explicit handling. `extensions: false` disables its transform. For a path-only base, relative links and full external URLs generally remain unchanged; test feed, CSS and JS URLs separately. |
| [Id Attribute](https://www.11ty.dev/docs/plugins/id-attribute/) | `IdAttributePlugin` creates heading IDs and preserves existing IDs. Options include `selector`, `slugify`, `decodeEntities`, `checkDuplicates`. It neither adds anchor UI nor runs early enough for a TOC that reads heading IDs during layout rendering. |
| [InputPath to URL](https://www.11ty.dev/docs/plugins/inputpath-to-url/) | `InputPathToUrlTransformPlugin` changes source-file links in output HTML to permalinks. The ordinary `inputPathToUrl` filter already exists without registration and is preferred for explicit links. The transform can leave unmatched links unchanged; a source maps to the first paginated URL. |
| [Bundle](https://www.11ty.dev/docs/plugins/bundle/) | Core registers bundle support, no custom bundle type exists until `addBundle`. Separate package `@11ty/eleventy-plugin-bundle` is its implementation; don't add another instance merely to use the v3 feature. |

## Separate first-party packages

Resolve package versions independently of core. Check the lockfile and package's engine/peer requirements before copying an example. Current docs can describe older plugin versions; release notes for the **resolved** major take precedence.

| Purpose | Package and usage |
| --- | --- |
| [Image](https://www.11ty.dev/docs/plugins/image/) | `@11ty/eleventy-img`; register named `eleventyImageTransformPlugin` to optimize rendered `<img>`/`<picture>`. The default `Image(src, opts)` is a callable utility, not this plugin. v7 is ESM/Node 22+ and retires the old `<eleventy-image>` WebC component and sync stats methods; v6 supports older runtimes. |
| [Fetch](https://www.11ty.dev/docs/plugins/fetch/) | `@11ty/eleventy-fetch`; call the default export in JS data or other build code, not `addPlugin`. Configure cache duration and response `type`; cache fallback can preserve a prior response on transient failure, not on an uncached first failure. v6 is ESM/Node 22+ and uses `createFetch` for advanced named usage; check v5 if constrained to Node 18. |
| [Syndication](https://www.11ty.dev/docs/plugins/rss/) | `@11ty/eleventy-plugin-rss`; named `feedPlugin` creates RSS, Atom, or JSON feed from a collection. Supply `type`, `outputPath`, collection name/limit, and `metadata` with an absolute `base`. Nunjucks must be active for the default virtual template. Use `rssPlugin` or the default export for a manually written feed; use named date helpers (`dateToRfc3339`, `dateToRfc822`, `getNewestCollectionItemDate`). v2+ targets Eleventy v3; v4.0.1 requires Node 22.15+ and excludes virtual feeds from collections by default. |
| [Navigation](https://www.11ty.dev/docs/plugins/navigation/) | `@11ty/eleventy-navigation` (no `-plugin-` in its name); register its default export. Use `eleventyNavigation: { key, parent, title, order }` in data, with unique keys and valid parent references. Filters: `eleventyNavigation`, `eleventyNavigationBreadcrumb`, `eleventyNavigationToHtml`, `eleventyNavigationToMarkdown`. Test missing parents, breadcrumb order and accessible current-page state. |
| [Prism highlighting](https://www.11ty.dev/docs/plugins/syntaxhighlight/) | `@11ty/eleventy-plugin-syntaxhighlight` default export. Build-time Markdown fences, Liquid/Nunjucks `{% highlight %}`, JS `this.highlight()`, and a WebC component on supported versions. Include a Prism CSS theme separately. Options include `templateFormats`, `init`, `preAttributes`, and `errorOnInvalidLanguage` (v5+); see docs for diff/line highlighting. |
| [Partial hydration](https://www.11ty.dev/docs/plugins/is-land/) | `@11ty/is-land` is a browser component, not a normal Eleventy plugin callback. Use its script or compatible WebC integration. Conditions such as `on:visible`, `on:idle`, `on:interaction` are cumulative; preserve accessible non-JS content. |
| [Directory output](https://www.11ty.dev/docs/plugins/directory-output/) | `@11ty/eleventy-plugin-directory-output` groups build output with timing/file-size data. Combine with `setQuietMode(true)` if avoiding duplicate summaries. |
| [Inclusive language](https://www.11ty.dev/docs/plugins/inclusive-language/) | `@11ty/eleventy-plugin-inclusive-language` lints text with configurable `words` and `templateFormats`; review warnings in context. |
| [Upgrade helper](https://www.11ty.dev/docs/plugins/upgrade-help/) | `@11ty/eleventy-upgrade-help@3` for migration to core v3. Register last while upgrading; remove after resolving warnings. |
| [WebC](https://www.11ty.dev/docs/languages/webc/) | `@11ty/eleventy-plugin-webc` default export, distinct from the standalone compiler `@11ty/webc`. Use `components` (project-root-relative globs) or scoped `webc.components` (typically template-relative). See notes below. |
| [Language plugins](https://github.com/11ty/plugin-template-languages) | Official `@11ty/eleventy-plugin-` packages for `handlebars`, `mustache`, `ejs`, `haml`, `pug`, `vue`, `svelte`, and `webc`. The repository also holds a `jsx` package, but `@11ty/eleventy-plugin-jsx` was not published to npm when last checked (December 2026), so installing it fails. Check availability/version, module format, scope, and each package's own compiler/peer deps. |
| [Vite](https://www.11ty.dev/docs/server-vite/) / [Font Awesome](https://github.com/11ty/font-awesome-plugin) | `@11ty/eleventy-plugin-vite` adds middleware/postbuild processing. `@11ty/font-awesome` can emit per-page SVG sprites using its `fontawesome` bundle. Neither is part of core. |

## Working examples and constraints

**Image HTML transform** (register a compatible major first):

```js
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
export default function (eleventyConfig) {
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "jpeg"],
    widths: [320, 640, 960],
  });
}
```

Use `<img src="./feature.jpg" alt="A description of the feature" sizes="(max-width: 40rem) 100vw, 40rem">`; use `alt=""` only for decorative images. `sizes` matters with multiple widths; check the plugin's documented lazy-image auto mode and generated `srcset`. Relative sources can generate assets beside the page output, root-relative sources are looked up from the input directory. Do not override `outputDir`/`urlPath` for the HTML transform unless needed. Use `eleventy:widths`, `eleventy:formats`, `eleventy:ignore`, `eleventy:optional` where appropriate. Don't also copy originals or optimize them through both a shortcode and transform without intent. For custom markup use the [Image JS API](https://www.11ty.dev/docs/plugins/image-js/) or [async shortcodes](https://www.11ty.dev/docs/plugins/image-shortcodes/); for precomputed metadata/assets use [image data files](https://www.11ty.dev/docs/plugins/image-datafiles/). Keep on-request dev optimization distinct from a full build. See the selected package's release notes for cache/format/return options.

**Remote data** (`src/_data/articles.mjs`):

```js
import Fetch from "@11ty/eleventy-fetch";
export default async function () {
  const data = await Fetch("https://example.com/public-articles.json", {
    duration: "1d",
    type: "json",
  });
  if (!Array.isArray(data)) throw new Error("Expected a public article list");
  return data;
}
```

Replace the example URL with a trusted source. Validate returned record shapes and decide how cold-cache failure should behave. Restrict allowed remote hosts, keep private requests/cache out of public artifacts, and use `requestId` for custom callback sources. `duration: "*"` can retain a successful response indefinitely; pick freshness intentionally. A regular build should not silently make an empty feed when upstream data is broken.

**Virtual Atom feed** (use a compatible RSS plugin major):

```js
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
export default function (eleventyConfig) {
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "post", limit: 10 },
    metadata: {
      language: "en",
      title: "Field Notes",
      subtitle: "Updates from Field Notes",
      base: "https://example.com/",
      author: { name: "Field Notes" },
    },
  });
}
```

Replace `metadata.base` with the actual absolute site base. Confirm the feed uses the intended canonical URLs and that date order, newest item date and entry markup make sense. If serving prefixed URLs, check that the prefix isn't doubled. Configure `type` and filename together (e.g. `.json` for JSON Feed). For multiple feeds, consult the selected RSS plugin's `getFeedTemplate` support.

**WebC**: build pages in `.webc`, import known components via `webc:import` or configure component globs. Use slots for child content and `@html` only when injecting trusted HTML. Child components use `$data` for global cascade access; pass component inputs explicitly when possible. Output per-page bundles where they are consumed using `getBundle("css")`/`getBundle("js")`, and `webc:keep` on the output nodes to avoid rebundling. `useTransform: true` applies WebC after another engine's HTML output; it doesn't activate bundler mode and can be slower. Prefer a WebC layout or Render when feasible. Don't apply WebC prerelease breaking changes to a stable installed WebC plugin.

## Do not confuse packages

`@11ty/import` migrates content; `@11ty/create` creates files. The dev server comes bundled for normal `--serve` use. Core Edge and Serverless were removed in v3; they aren't current ways to run server-side production code and their absence doesn't prevent publishing static output to an edge/CDN host. `@11ty/eleventy-assets` and `@11ty/eleventy-plugin-img` are legacy; prefer Bundle and `@11ty/eleventy-img`. The community catalog is not the bundled API and has independent compatibility.

Sources: [official plugin catalog](https://www.11ty.dev/docs/plugins/), [create a plugin](https://www.11ty.dev/docs/create-plugin/), [retired plugins](https://www.11ty.dev/docs/plugins/retired/), [community plugins](https://www.11ty.dev/docs/plugins/community/), [Fetch releases](https://github.com/11ty/fetch/releases), [Image releases](https://github.com/11ty/eleventy-img/releases), [RSS releases](https://github.com/11ty/eleventy-plugin-rss/releases), [importing content](https://www.11ty.dev/docs/migrate/).
