# Extensions, lifecycle, and the Node API (stable v3)

## Choose the right API

| Need | API and timing |
| --- | --- |
| Format or select values | `addFilter` / `addAsyncFilter`; return a value. `getFilter(name)` retrieves an existing callback. Can pass async functions to `addFilter`; don't presume a non-async function returning a Promise is auto-detected. |
| Generate template markup | `addShortcode` / `addAsyncShortcode`; `addPairedShortcode` / `addPairedAsyncShortcode` when wrapping content. Paired callbacks take body first. Use context-aware escaping on values interpolated into the markup. |
| Extend just one engine | `addLiquidFilter`, `addNunjucksFilter`, `addNunjucksAsyncFilter`, `addJavaScriptFunction`, per-engine shortcode variants, `addNunjucksGlobal`, or low-level `addLiquidTag` / `addNunjucksTag`. The Nunjucks-specific async filter needs the final callback; this differs from a universal async filter. |
| Amend the input body or skip that source | `addPreprocessor(name, extensions, (data, content) => ...)`. Runs before render on templates, not layouts; return `false` to exclude, replacement source to change it, or `undefined` to leave it. Most computed values aren't ready. |
| Change rendered output | `addTransform(name, fn)` after render/layout. Always return content; protect non-HTML output and `outputPath === false`. Transforms run in insertion order; deferred plugins can register after project code. |
| Analyze without changing output | `addLinter(name, fn)`; report a useful warning with `this.page.inputPath`. Do not use a linter as a transform. |
| Adjust a parser | `setLiquidOptions` / `setNunjucksEnvironmentOptions` for options, `amendLibrary("md", md => { ... })` for plugins/options on the active library, `setLibrary` for full replacement. Overrides can supersede engine options. |
| Parse a data format, not template source | `addDataExtension` for data files; `setFrontMatterParsingOptions` for front matter. Distinct from custom template formats. |
| Build new pages/layouts without files | `addTemplate(virtualPath, content, data?)`. The path is relative to `dir.input`, selects the engine and cascade scope, and must not collide with a physical file. `data` is equivalent to template data like front matter. |
| Package config for reuse | `addPlugin(plugin, options?)`; plugin is a function of config and options, async-friendly. By default plugins register in a second phase after the project config callback. `{ immediate: true }` is a deliberate ordering override, not normal setup. |

Universal functions are available in major supported contexts (Liquid, Nunjucks, JavaScript, Markdown via its preprocessing engine, and via relevant WebC integration); test the actual engine and async context. For Nunjucks v3 avoid synchronous macros/`set` for async shortcode content; consult the Nunjucks docs for `setAsync` and suitable control flow. Normal/async function declarations receive `this.page` and `this.eleventy` when supplied; arrow functions don't bind that context. Built-in universal filters include `url`, `slugify` (`slug` is legacy), `log`, `getPreviousCollectionItem`, `getNextCollectionItem`, `getCollectionItemIndex`, `inputPathToUrl`, and `renderTransforms`.

```js
export default function (eleventyConfig) {
  eleventyConfig.addFilter("isoDay", (date) => date.toISOString().slice(0, 10));
  eleventyConfig.addPreprocessor("omit-drafts", "*", (data) => {
    if (data.draft === true && process.env.ELEVENTY_RUN_MODE === "build") return false;
  });
  eleventyConfig.addTransform("generated-marker", function (html) {
    if (!this.page.outputPath || !this.page.outputPath.endsWith(".html")) return html;
    return `${html}\n<!-- generated -->\n`;
  });
}
```

The example intentionally makes drafts visible during `--serve`/`--watch`; don't publish artifacts from those modes. Exclude drafts in all modes if they must never appear. Check copy rules and old output as well. `renderTransforms` applies registered output transforms to an arbitrary block when needed (e.g. content inside an XML feed); don't rerun all HTML transforms on already-processed markup without checking for duplicated effects.

## Custom extensions

```js
export default function (eleventyConfig) {
  eleventyConfig.addTemplateFormats("upper");
  eleventyConfig.addExtension("upper", {
    outputFileExtension: "txt",
    useLayouts: false,
    compile(source) {
      const output = source.toUpperCase();
      return () => output;
    },
  });
}
```

`compile(inputContent, inputPath)` sees input without front matter and returns a sync or async render function that is called per output with merged data, or `undefined` to skip. Add both a handler and an active format; use `key: "11ty.js"` to alias JS where appropriate. Aliasing doesn't make an unsupported TS/JSX source executable. Overriding `md` replaces its normal preprocessor pipeline; override a built-in at most once.

For real compilers use `this.addDependencies(inputPath, paths)` to register imports (e.g. Sass), not only cache keys. `init` is one-time setup, not a per-build event. `read: false` supports file-reading compilers; `useLayouts: false` also excludes layout data. Advanced options include `getData`, `getInstanceFromInputPath`, `useJavaScriptImport`, the instance `eleventyDataKey` override, `compileOptions.permalink` (default `"raw"` for v3 custom types), `compileOptions.cache`, `compileOptions.getCacheKey`, per-engine JS dependency spidering, and `isIncrementalMatch`. Use the versioned documentation/source before implementing these. To bridge helpers into a custom renderer, look up `getFilters`, `getShortcodes`, `getPairedShortcodes` and optional `augmentFunctionContext` on the target release rather than guessing their shape.

## Lifecycle and build order

- `eleventy.beforeConfig`: async-friendly escape hatch before config finalization. Prefer an async project callback for imports where possible.
- `eleventy.before` and `eleventy.after`: each build including watch rebuilds. Event object includes `directories`, `runMode`, `outputMode`; only the `after` event includes `results` (when available for that mode). Use `after` for manifests based on real build outputs, and guard if writing files for non-filesystem builds. Old `beforeBuild`/`afterBuild` events are legacy.
- `eleventy.beforeWatch(changedFiles)`: only rebuilds triggered from watch or serve, not the initial run. `eleventy.contentMap`: input-path ↔ URL maps used by routing integrations.
- In v3, same-event listeners run in parallel by default. Combine dependent work in one listener or opt in to `setEventEmitterMode("sequential")` when necessary. v4 alpha changes this default.
- For diagnostics, distinguish discovery/file reads, cascade and early template controls, collection dependency planning, computed data/permalink work, body render, layout render, output transforms/linters, and write. Duplicate outputs are errors. Some steps interleave across templates, and passthrough runs alongside template processing. Consult the documented order and local build evidence rather than relying on the order of console messages.

## Programmatic API

```js
// inspect.mjs, run from the project root using its installed Eleventy
import Eleventy from "@11ty/eleventy";
const generator = new Eleventy("src", "_site", {
  configPath: "eleventy.config.mjs", // use the project's actual config, or omit for discovery
  quietMode: true,
  config(eleventyConfig) {
    eleventyConfig.dataFilterSelectors.add("title");
  },
});
const pages = await generator.toJSON();
for (const { url, data } of pages) console.log(url, data?.title);
```

Use `.write()` for files, `.toJSON()` for an array, `.toNDJSON()` for a stream (consume and handle stream errors). In CJS the portable v3 path is `const { Eleventy } = await import("@11ty/eleventy")` inside async code. JSON results include input/output path, URL, rendered content and optionally selected data; keep selectors narrow. JSON modes don't copy static assets and are not a replacement for a production filesystem check. Separate Eleventy output guarantees from side effects in custom plugins and hooks. Use a fresh instance for an isolated check; confirm advanced constructor options in pinned source, not from unversioned examples.

Official sources: [filters](https://www.11ty.dev/docs/filters/), [shortcodes](https://www.11ty.dev/docs/shortcodes/), [custom tags](https://www.11ty.dev/docs/custom-tags/), [preprocessors](https://www.11ty.dev/docs/config-preprocessors/), [transforms](https://www.11ty.dev/docs/transforms/), [linters and config](https://www.11ty.dev/docs/config/), [custom engines](https://www.11ty.dev/docs/languages/custom/), [virtual templates](https://www.11ty.dev/docs/virtual-templates/), [plugin authoring](https://www.11ty.dev/docs/create-plugin/), [events](https://www.11ty.dev/docs/events/), [execution order](https://www.11ty.dev/docs/advanced-order/), [Node API](https://www.11ty.dev/docs/programmatic/).
