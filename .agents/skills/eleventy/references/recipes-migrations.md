# Recipes, debugging, and migrations

## Choose a recipe

| Goal | Approach and acceptance test |
| --- | --- |
| Blog/docs site | Use Markdown with one shared layout and section-specific directory data; set explicit dates, a consistent link strategy and collection tags. Inspect a list page and a detail page, forward/back navigation, and escaping. Prefer named directories to all-project `.` scanning for a new site. |
| Drafts and scheduled content | Use `addPreprocessor` and an early `draft`/publish field (see [extension reference](extensions.md)); use a deliberate preview policy and explicit time zone for scheduled dates. Test in a new output directory; assert private/draft content doesn't appear in files, collections, sitemap, or feed. `permalink: false` alone is not enough. |
| Tag archive or record pages | Paginate over validated data, produce explicit unique slugs, and keep generated listing pages out of the source collection. Check zero, one, and multiple result pages and last/first navigation. |
| i18n site | Use locale folders (`en/`, `de/`) and directory data such as `de/de.json` to set `lang`. Configure `I18nPlugin`, use `page.lang` for `<html lang>`, use `locale_url` and `locale_links` for known localized pages, and handle missing translations according to policy. Use translated dictionary data and `Intl` for text/dates/numbers. Test a locale switch, untranslated page, canonical and alternate URLs, and paginated pages. |
| Negotiated locale URLs | Locale-specific URLs are the simplest static output. If exposing the same public URL for different languages, coordinate `addUrlTransform`, distinct file paths, `Accept-Language`/rewrites, and host caching. Eleventy doesn't perform server-side language negotiation on a static host. |
| Syndication | Configure `feedPlugin` for RSS/Atom/JSON, with absolute base and a curated public collection. Validate XML/JSON structure, absolute item links, dates, HTML fragments, and prefix behavior. For manual feeds apply `renderTransforms` to entry markup as appropriate, not to the XML document wholesale. |
| Sitemap and `robots.txt` | Render `sitemap.xml` with explicit permalink and no HTML layout; include only actual public canonical URLs, XML-escape values, and exclude the sitemap itself from collections. Render or copy `robots.txt` depending on whether you need variables. Check final absolute URLs and host placement. |
| Static JSON endpoint / manifest | Use a `.11ty.*` source with `permalink: "catalog.json"` and `render(data) { return JSON.stringify(/* curated public payload */); }`. No HTML layout; check content type, parse the result and assert the schema. Use `.toJSON()` or `eleventy.after` for a build report rather than conflating them with the site's public JSON endpoint. |
| Static 404 and redirects | Output `404.html` explicitly; use the host's redirect configuration and status codes for moved pages. Verify actual 404 status and subpath-aware links; emitting an HTML file doesn't configure redirects automatically. |
| External CMS or archive import | Choose between recurring build-time fetch (validated, cached JS data) and a one-time `@11ty/import` migration (dry run first, then check front matter, asset paths, dates, slugs and URL redirects). Native Nunjucks `import` and `eleventyImport.collections` are unrelated. |

## Debugging playbook

1. **No pages or a missing page:** Confirm active config and cwd; active format, casing and input path; ignored folders; draft/preprocessor or extension returns; pagination dataset length; `permalink` or collisions. Inspect the first build error, not just the final count.
2. **Data is present but unexpected:** Trace precedence for one value, including directory data, earlier vs computed phases, collection graph ordering and global field shape. Move early configuration out of `eleventyComputed`, or fix a hidden conditional dependency. Use a narrow public-field diagnostic.
3. **Looks blank or escapes incorrectly:** Open the generated HTML, identify the template and layout engines separately, check the actual filter syntax, whether `content` is inserted, and what raw output is trusted. In Nunjucks, check async macro/set limitations. If Markdown syntax is ignored in an HTML block, test a minimal sample using the actual Markdown engine.
4. **URL/image works locally but not when deployed:** Compare root vs prefixed build, public mount and `dir.output`, then verify output files actually exist. Check `pathPrefix`, URL transform/plugin order, passthrough scope and dev emulation, extension/MIME rules, redirects, path case and external assets. Inspect HTML/feeds separately.
5. **Only watch is wrong:** Reproduce on a clean full build, then edit one source and observe paths rebuilt. Check watch vs build ignores, dependencies for collections/custom extensions, JS dependency watching, and whether an external bundler needs `setServerOptions({ watch })`. Preserve a correct full-build fallback rather than claiming incremental coverage.
6. **CI only:** Match Node and lockfile; check cwd, git history, case-sensitive paths, runtime/plugin requirements, build-time secret availability, timeout/offline policy, and deterministic dates. Use a new output location for comparison; don't delete project paths by guesswork.

## Upgrading Eleventy

**For existing projects, inspect before changing anything.** Record version, dependency constraints, templates per engine, config and plugin imports, and a baseline list of URLs and representative build output. Update in a separate change when possible. Compare output and test clean install, full build, watch edits, feeds/images and subpath routes.

### v1/v2 to stable v3

- Use [major-specific release history](https://www.11ty.dev/docs/versions/) and upgrade sequentially when an older project has several incompatible jumps. V2 replaced the default Browsersync dev server, changed Markdown indented-code defaults, and removed global JSON preprocessing. Check each change before carrying legacy config forward.
- V3 runs on Node 18+ nominally, supports ESM and async config, and retains CJS project support. Use a supported Node version compatible with every installed dependency. ESM-only imports from CJS should use dynamic `import()` when needed. You don't have to migrate a whole project to ESM just to change core.
- Check language packages (Haml, Pug, Handlebars, Mustache, EJS no longer bundled), removed Edge/Serverless and `htmlOutputSuffix`, reserved-data freezing, custom template alias format registration, and the custom extension `compileOptions.permalink: "raw"` default. Missing `--config` paths error in v3; an empty `--formats=` disables all template formats. Verify YAML/date parsing, asset URLs, collection order and duplicate output paths.
- Temporarily register the major-matched `@11ty/eleventy-upgrade-help@3` **last**; build, act on warnings, then remove it. A passing helper isn't proof that public URLs/feeds are unchanged.

### Build Awesome / Eleventy v4 (prerelease, opt in only)

The repository is `11ty/buildawesome`; as of this snapshot, v4 is prerelease and `@awesome.me/buildawesome@alpha` and `@11ty/eleventy@canary` are documented prerelease channels. Use the exact resolved alpha for reproduction. Do not copy these changes into v3 code.

- Recent alphas raise the Node minimum to 22.15+, change the default event emitter to sequential, and introduce `.server.*`/`.data.*` recognition and Build Awesome data-key aliases. Audit filenames for newly recognized suffixes. Check removed CLI output switches, changed Liquid argument defaults, and newly recognized config/CLI options such as repeated `--config` and `configureFeatures()`.
- Recent alphas change collapsed-folder permalinks, case sensitivity, dev-server loopback defaults, watch/write behavior and dependency tracking. Computed data becomes lazy and gains fixes/early keys unavailable on stable v3; layout/data/collection timing must be retested. Opt-in negated ignore support is also prerelease-specific.
- Newer alpha Render and i18n options, including target-file front matter for `renderFile`, must not be used on v3. Consult the exact alpha release notes and docs; this reference is a migration checklist, not a complete alpha API contract.

Official sources: [drafts/preprocessors](https://www.11ty.dev/docs/config-preprocessors/), [i18n guide](https://www.11ty.dev/docs/i18n/), [i18n plugin](https://www.11ty.dev/docs/plugins/i18n/), [imports](https://www.11ty.dev/docs/migrate/), [Quick Tips](https://www.11ty.dev/docs/quicktips/), [deployment](https://www.11ty.dev/docs/deployment/), [v3.0.0 release](https://github.com/11ty/buildawesome/releases/tag/v3.0.0), [v3.2.0 release](https://github.com/11ty/buildawesome/releases/tag/v3.2.0), [v4 release stream](https://github.com/11ty/buildawesome/releases), [Build Awesome docs](https://build.awesome.me/).
