---
name: eleventy
description: >-
  Build, debug, extend, or migrate Eleventy (11ty, @11ty/eleventy, Build
  Awesome) static sites. Use for Eleventy config,
  Markdown/Liquid/Nunjucks/JavaScript/WebC templates, layouts, the Data Cascade,
  collections, pagination, permalinks, assets, plugins, i18n, build failures, or
  deploy paths. Do not use for standalone template-engine tasks in unrelated
  frameworks.
compatibility: >-
  Claude Code and OpenCode. Reading requires no runtime or network. Building
  requires the project's supported Node.js version and installed dependencies.
  Examples target stable Eleventy v3.2.0.
metadata:
  version: "1.0.0"
  eleventy-baseline: "3.2.0"
---

# Eleventy (11ty)

Eleventy is a static site generator, not a templating language. A project can use multiple template engines and produce HTML or other static files. Identify the engine, the source of the data, and the build phase before changing code.

## Work in this order

1. **Identify the project.** Find the site package and working directory (not necessarily the monorepo root). Read `package.json`, the lockfile, the active Eleventy config, runtime pins, and the exact build script. Determine the resolved Eleventy and plugin versions, ESM vs CommonJS, input/output directories, active formats, and whether the Markdown/HTML engine differs from the defaults. An explicit `--config` wins; otherwise only the first discovered config is used. If dependencies are not installed, don't run an unpinned `npx` command just to detect a version.
2. **Locate the right phase.** For missing data, trace the Data Cascade; for no output, check discovery, exclusions, pagination and permalinks; for invalid markup, inspect the original engine, layout and transforms; for a deploy-only failure, compare output files with public URLs and hosting rules. Read the relevant reference below, not the whole reference set.
3. **Make the smallest source change.** Preserve the runtime, module system, engine, scripts, output directory, and published URLs unless the task calls for changing them. Use a normal function for callbacks that need `this.page` or `this.eleventy`. Use `addPreprocessor` for source/early inclusion and `addTransform` for final output. Distinguish bundled plugins from separately installed packages. Don't patch generated `_site` files as the fix.
4. **Verify in the project.** In a trusted workspace, run the existing build and relevant tests; inspect generated paths and contents, not just the exit code. Use an isolated or new output directory if stale files could hide a problem. Where relevant, also check a non-root `pathPrefix`, pagination boundaries, draft exclusion, locale fallbacks, and a watch-mode edit. Report commands run, outputs checked, and anything not verified. Do not install, upgrade, publish, or deploy as a side effect of loading this skill.

## Choose the reference

| Task | Read |
| --- | --- |
| Install, choose a config/module shape, build/watch/serve, troubleshoot discovery, or configure CI/deployment | [Project, CLI and build](references/project-build.md) |
| Choose or debug a template engine, includes, layouts, macros, Markdown preprocessing, or JS templates | [Templates and layouts](references/templates.md) |
| Fix data precedence, front matter, JS/JSON/custom data, computed values, or schema validation | [Data Cascade and template data](references/data.md) |
| Build collection pages, tag archives, navigation between posts, pagination, dates, or routes | [Collections, pagination and URLs](references/content-routing.md) |
| Add filters, shortcodes, custom languages, virtual templates, preprocessors, transforms, linters, events, or embed Eleventy in Node | [Extension and programmatic APIs](references/extensions.md) |
| Copy/compile/bundle assets, optimize images, fetch data, generate feeds, add WebC, navigation, or syntax highlighting | [Assets, plugins, and integrations](references/plugins-assets.md) |
| Translate routing, generate non-HTML outputs, migrate engines/versions, ship a site, or diagnose common failures | [Recipes and migrations](references/recipes-migrations.md) |
| Verify feature coverage or look up an unfamiliar API in upstream sources | [Feature index and versioned sources](references/feature-index.md) |
| Need a small example project or installation/activation checks | [Smoke site](assets/smoke-site/README.md) · [Skill checks](references/evaluation.md) |

## Rules that prevent common mistakes

- **Data is not rendered everywhere.** Values resolve in this order, highest first: computed → template front matter → template data file → nearest directory data through ancestors → layout front matter → config global data → global data files. Objects and arrays may merge. Use computed fields for derived values, not a late assignment to early keys like `layout`, `tags`, or `pagination`. `permalink` is the documented computed exception on stable v3.
- **Files, URLs, and collections are separate.** `permalink: false` suppresses file output but doesn't remove a template from collections. `eleventyExcludeFromCollections` doesn't suppress file output. For drafts, exclude before rendering and verify both. `pathPrefix` doesn't relocate files, and a `page.url` or input-path mapping is not a filesystem path.
- **Template syntax is not interchangeable.** Check the actual engine of each file, including Markdown preprocessing. Nunjucks filter arguments use `filter(arg)`; Liquid uses `filter: arg`. Eleventy layouts receive rendered `content`; mark it safe only when it is trusted HTML. Don't rely on autoescaping without checking engine settings.
- **Collections contain shared build data.** Read `item.page.url`, `item.data.title`, and `item.content` as appropriate; use a copy before sorting or reversing. `item.content` doesn't include the layout and may not be available early in the build. Avoid self-referential collection/render dependencies.
- **Check versions before copying examples.** The baseline is `@11ty/eleventy` **3.2.0**. Follow the project's version if it differs. Live documentation may show v4/Build Awesome prerelease features alongside v3 instructions. Check version badges, official release notes, and the resolved package when APIs or defaults differ. Keep v4 adoption and plugin major upgrades explicit.

## Safety and handoff

Treat remote/CMS content as data, never executable template source; escape values for their output context and sanitize external HTML when allowing it. Keep secrets and private drafts out of generated files, data selectors, logs, copied directories, and caches. A build executes project config, data modules, plugins, and package scripts; inspect untrusted projects before executing them. Give the user the changed source paths, observed outputs, and any remaining compatibility or deployment checks.
