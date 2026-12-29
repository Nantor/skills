# Project, config, CLI, and build (stable Eleventy v3)

## Establish a baseline

- Check `package.json`, lockfile, package-manager and Node pins, config paths, and CI scripts. `npm ls @11ty/eleventy --depth=0` in an installed npm project shows the resolved package; `node --version` shows the runtime. With npm scripts, use `eleventy` to call the local binary. Use the project's package-manager equivalent, not a global or auto-downloaded CLI.
- When explicitly creating a new npm site from scratch: initialize `package.json`, then `npm install --save-dev --save-exact @11ty/eleventy@3.2.0`. Add scripts `"build": "eleventy"` and `"dev": "eleventy --serve"`. Commit the lockfile for an actual project. Prefer a supported Node LTS; this skill's fixture recommends Node 22.15+ to cover dependency/future migration constraints. Stable v3 nominally supports Node 18+, but the v3.2.0 release notes warn about a transitive Node engine warning on 18. Plugins have their own minimums.
- Keep user-generated source in a dedicated input folder for new projects. Keep generated files, `.cache`, and dependencies out of version control; don't let them back into the template input.

## Find and write the active configuration

Without `--config`, discovery order is `.eleventy.js`, `eleventy.config.js`, `eleventy.config.mjs`, `eleventy.config.cjs`. Only the first found wins. `.mjs` explicitly uses ESM; `.cjs` explicitly uses CommonJS. `.js` depends on project/runtime module rules, especially the nearest package's `"type"` field. Avoid changing `"type"` to fix just one file. TypeScript config isn't a default filename; use an explicit `--config` and a compatible runtime/loader.

For a new ESM project, prefer a named static `config` export and a default callback for registration:

```js
// eleventy.config.mjs
export const config = {
  dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
  markdownTemplateEngine: "njk",
};

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
}
```

CommonJS equivalent: `module.exports = function (eleventyConfig) { /* ... */ };` then `module.exports.config = { /* static settings */ };`. Use `async function` plus `await import(...)` to consume ESM-only packages in a CJS config across the v3 runtime range. A callback returning a config object or an object-only export is also supported; the named static export avoids initialization-order surprises. Do not replace an entire config when adding one option.

| Control | Stable v3 behavior |
| --- | --- |
| Static `dir.*` | `input` is `.` and `output` is `_site` by default; `includes` and `data` are `_includes` and `_data` relative to `dir.input`. `layouts` defaults to `includes`; changing it doesn't move Nunjucks `{% extends %}` lookup. |
| Directory setters | `setInputDirectory`, `setOutputDirectory`, `setIncludesDirectory`, `setLayoutsDirectory`, `setDataDirectory`. If using setters, put them first in the project callback; prefer the named export and don't use directory setters from plugins. |
| Active formats | Default families: Liquid, Markdown, Nunjucks, HTML, and 11ty.js. `setTemplateFormats` replaces, `addTemplateFormats` adds. Old docs may show removed engines in the default list. |
| Preprocessing | Use static `markdownTemplateEngine` / `htmlTemplateEngine` in v3. Both default to `liquid`. `false` disables this preprocessing (Markdown still converts to HTML). |
| Operational settings | `setQuietMode`, `setUseTemplateCache`, `setDataDeepMerge`, `setDynamicPermalinks`, `setFreezeReservedData`, `setLiquidParameterParsing`. Keep defaults unless a demonstrated project need warrants changing them. |
| Paths | CLI input/output overrides directories; `pathPrefix` (or `--pathprefix`) is a URL prefix, **not** a filesystem prefix. |

## CLI and runtime modes

Examples assume the existing npm script is `"build": "eleventy"`. Adapt for wrapper scripts and non-npm projects.

```sh
npm run build -- --version
npm run build
npm run build -- --serve --port=8080
npm run build -- --output=_site-check --pathprefix=/preview/
```

| Flag or switch | Meaning and boundaries |
| --- | --- |
| No mode flag | Single full build. Build output is suitable for static hosting; Eleventy does not automatically minify or apply project-specific production settings. |
| `--input`, `--output`, `--config`, `--formats` | Select input directory/file/glob, output directory, config path, or comma-separated format allowlist. Shell-quote globs. Explicit missing config errors; `--formats=` renders no template formats in v3. |
| `--watch` / `--serve` | Rebuild on changes, without HTTP / with a development HTTP server and live reload. `--port` selects a port; consult server options for other settings. Do not deploy the dev server. |
| `--incremental` / `--incremental=path` | Incremental rebuilds while watching / choose the changed file for an incremental run. Dependency tracking depends on v3 capabilities and explicit declarations; this is not a persistent CI cache. |
| `--ignore-initial` | Skip the first watch/serve build; cannot catch edits before watch starts. Not a normal default. |
| `--to=fs\|json\|ndjson` | v3 modes. JSON/NDJSON emit render results, not the files in a normal build; don't use them to verify passthrough. JSON/NDJSON cannot be combined with watch/serve. |
| `--pathprefix=/preview/` | Run a prefix-specific build without moving files under a `preview` output folder. |
| `--dryrun`, `--quiet`, `--help`, `--version` | Suppress normal Eleventy writes, reduce logging, view the local CLI help/version. Dry-run does not stop arbitrary custom build code or plugin side effects. |

For loader-specific debugging, check `--help` from the pinned CLI before using `--loader=auto|esm|cjs`.

## Watch, ignores, and the dev server

- `addWatchTarget(pathOrGlob)` triggers a rebuild; `{ resetConfig: true }` also reinitializes configuration for that target in v3. `setServerOptions({ watch: [...] })` instead refreshes the browser for externally built assets without requesting a build. Use `setWatchJavaScriptDependencies`, `setWatchThrottleWaitTime`, or `setChokidarConfig` only for a concrete issue; polling can help in mounted filesystems but costs resources.
- `setServerOptions` configures the bundled server (including `port`, `liveReload`, `domDiff`, `watch`, `showAllHosts`, `onRequest`, and HTTPS options in supported server versions). DOM diffing does not rerun scripts or refire page load events; disable it for full reload debugging. Use a local-only preview as appropriate for the installed server; do not presume v4's bind defaults on v3.
- Root `.gitignore` participates by default; `setUseGitIgnore(false)` disables that source. `.eleventyignore` may live at the project root and the input root and is relative to its own location. `eleventyConfig.ignores` and `eleventyConfig.watchIgnores` are separate sets. Do not depend on negated ignore patterns (`!`) for v3; test passthrough/watch interaction on the installed version and mode. An explicit copy rule can publish content independently of template discovery.
- For incremental issues, verify a full build first; declare each required collection with `eleventyImport.collections` and custom compiler dependencies with `this.addDependencies(...)`. Verify the actual edit/fan-out in watch. Do not rely on v4's finer-grained include/global data/Render tracking in v3.

## Environment, deployment, and failure triage

- Read environment variables in build-time JS via `process.env`. V3 provides `ELEVENTY_ROOT`, `ELEVENTY_SOURCE`, `ELEVENTY_RUN_MODE`, and `ELEVENTY_VERSION`; template-visible equivalents include `eleventy.env.runMode` and `eleventy.version`. Expose only explicitly allowed public values. Do not print tokens or full CMS responses for debugging.
- Build on a supported pinned runtime in CI, install from the lockfile (`npm ci` for npm), run the repo build/test scripts, and publish **only** the configured output directory. For a subpath host, pair `pathPrefix` with the project's `url` filter or HTML Base strategy. Preview the built artifact at the intended mount point. Confirm 404s, redirects, MIME types and rewrites on the actual host. Cache `.cache` only where it is safe; never publish it or share authenticated data caches across trust boundaries.
- `DEBUG=Eleventy*` (POSIX) or `$env:DEBUG='Eleventy*'` (PowerShell) enables v3 diagnostics. Use it locally, with redacted logs. Trace the active config, input glob, format, and output path. For zero files, check input/suffix/ignores, empty pagination, or a preprocessor returning `false`. For stale files, retry with a new output directory rather than deleting a path you haven't verified. For failures only in CI, compare case, runtime, lockfile, environment, build cwd, and remote data/cache availability.

Official sources: [Getting started](https://www.11ty.dev/docs/), [CLI](https://www.11ty.dev/docs/usage/), [incremental builds](https://www.11ty.dev/docs/usage/incremental/), [config](https://www.11ty.dev/docs/config/), [config shapes](https://www.11ty.dev/docs/config-shapes/), [CJS and ESM](https://www.11ty.dev/docs/cjs-esm/), [ignore rules](https://www.11ty.dev/docs/ignores/), [watch and serve](https://www.11ty.dev/docs/watch-serve/), [dev server](https://www.11ty.dev/docs/dev-server/), [environment](https://www.11ty.dev/docs/environment-vars/), [deployment](https://www.11ty.dev/docs/deployment/), [v3.2.0 release](https://github.com/11ty/buildawesome/releases/tag/v3.2.0).
