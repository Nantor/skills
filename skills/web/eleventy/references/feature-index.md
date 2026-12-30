# Coverage and upstream sources

**Reference baseline:** stable `@11ty/eleventy` **3.2.0**, checked against the [official v3.2.0 release](https://github.com/11ty/buildawesome/releases/tag/v3.2.0), official stable docs, and earlier v3 release references. The project lockfile has priority. Scope: public Eleventy core feature families, guidance for each entry of the first-party plugin catalog, and pointers for advanced usage. It is not a copy of every upstream template-engine manual, a complete community plugin directory, or a validated matrix for every prerelease and plugin combination.

| Public feature family | Local reference | Official entry point |
| --- | --- | --- |
| Install, runtime, npm scripts, CLI, output modes | [Project and build](project-build.md) | [Getting started](https://www.11ty.dev/docs/) · [CLI](https://www.11ty.dev/docs/usage/) |
| Configuration discovery/shapes, ESM/CJS, directories, format and engine selection, environment | [Project and build](project-build.md) | [Configuration](https://www.11ty.dev/docs/config/) · [Configuration shapes](https://www.11ty.dev/docs/config-shapes/) · [Modules](https://www.11ty.dev/docs/cjs-esm/) |
| File discovery, ignoring, watch, incremental, dev server, production deployment | [Project and build](project-build.md) | [Ignores](https://www.11ty.dev/docs/ignores/) · [Watch/serve](https://www.11ty.dev/docs/watch-serve/) · [Deployment](https://www.11ty.dev/docs/deployment/) |
| HTML, Markdown, Liquid, Nunjucks and JS; additional template languages; includes/layouts/chaining/overrides | [Templates](templates.md) | [Languages](https://www.11ty.dev/docs/languages/) · [Layouts](https://www.11ty.dev/docs/layouts/) |
| Config data, front matter, global, directory/template/JS/custom/computed data, schema, reserved keys | [Data](data.md) | [Cascade](https://www.11ty.dev/docs/data-cascade/) · [Data keys](https://www.11ty.dev/docs/data-configuration/) |
| Default/custom collections, content dates, pagination, page generation, permalinks, source-to-URL mapping | [Content routing](content-routing.md) | [Collections](https://www.11ty.dev/docs/collections/) · [Pagination](https://www.11ty.dev/docs/pagination/) · [Permalinks](https://www.11ty.dev/docs/permalinks/) |
| Built-in/custom filters, shortcodes, custom tags and libraries | [Extensions](extensions.md) | [Filters](https://www.11ty.dev/docs/filters/) · [Shortcodes](https://www.11ty.dev/docs/shortcodes/) |
| Virtual templates, new engines, source preprocessors, transforms, linters | [Extensions](extensions.md) | [Custom engines](https://www.11ty.dev/docs/languages/custom/) · [Preprocessors](https://www.11ty.dev/docs/config-preprocessors/) · [Transforms](https://www.11ty.dev/docs/transforms/) |
| Plugin authoring, lifecycle events, dependency/order, programmatic writes/exports | [Extensions](extensions.md) | [Plugins API](https://www.11ty.dev/docs/create-plugin/) · [Events](https://www.11ty.dev/docs/events/) · [Node API](https://www.11ty.dev/docs/programmatic/) |
| Assets, passthrough, bundles, responsive images, Vite, Sass; bundled, official installable, and retired plugins | [Plugins and assets](plugins-assets.md) | [Asset guide](https://www.11ty.dev/docs/assets/) · [Official plugin catalog](https://www.11ty.dev/docs/plugins/) |
| i18n, remote data, imports, public feeds/sitemaps, CI, and migrations | [Recipes and migrations](recipes-migrations.md) | [i18n](https://www.11ty.dev/docs/i18n/) · [Import](https://www.11ty.dev/docs/migrate/) · [Release history](https://www.11ty.dev/docs/versions/) |

## When the version or behavior is unclear

1. Use package/lockfile and runtime pins for the project first; if possible verify the local CLI's `--version` and `--help`. Check which module path and entry point the build loads.
2. Open the [stable docs](https://www.11ty.dev/docs/) or the [v2 docs](https://v2.11ty.dev/) for legacy work. Look at **feature-level version badges**, not just the banner. For pre-release work use [Build Awesome docs](https://build.awesome.me/) and the tag-specific release notes.
3. Verify drift against [v3.2.0 tagged core source](https://github.com/11ty/buildawesome/tree/v3.2.0), [v3.1.8 tagged core source](https://github.com/11ty/buildawesome/tree/v3.1.8), or the project's actual release. Use the tagged `package.json`, default config, CLI, public exports and relevant tests rather than inferring behavior from `main`. Check the separate plugin's docs and its versioned requirements in the same way.
4. Use one minimal input to confirm the specific feature with the local version and report what you observed. When you can't confirm a version boundary, say so and favor the documented stable alternative.

Scope for maintenance: on a core major update, review the release notes for config names, environment, output flags, engine/plugin exports, URL behavior, data reads and event defaults. Update the smoke-site pin only once you can run the old/new build comparison on the target runtime.
