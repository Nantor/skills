# Data Cascade and template configuration (stable v3)

## Precedence and merge

Highest priority to lowest: **`eleventyComputed` → template front matter → template data files → directory data files, closest first → layout front matter → configuration API global data → global data files.** A higher scalar wins, but objects deep-merge and arrays combine by default. For example, inherited tags accumulate: use `override:tags: []` in the content's front matter to reset them. Do not promise that the `override:` prefix works in v3 directory data files; the upstream fix is documented in v4 alpha. A v3.1+ computed array replaces a non-computed array at that key, although arrays from multiple computed sources may merge. Don't disable deep merging globally to fix one key.

| Layer | How to use it |
| --- | --- |
| Global files | `<input>/_data/site.json` provides `site`; `_data/company/offices.json` provides `company.offices`. JavaScript `.js`, `.cjs`, `.mjs` can export a value or a sync/async function. Global JS callbacks can receive config global data and Eleventy metadata. Use explicit nesting to avoid accidental key collisions. |
| Global config | `addGlobalData("site.theme", "light")` supports lodash-style paths. A callback is evaluated to supply the value; wrap a function in another function when the value itself should be a function. |
| Layout front matter | Defaults for pages using the layout. Use directory data for content taxonomy independent of layout. Closer layout data wins among wrappers. |
| Directory files | For `src/posts/guides/install.md`, try `src/posts/guides/guides.11tydata.json` or `guides.json` for that subtree; ancestors can supply defaults. Plain `.js` is not the default local suffix; use `guides.11tydata.js` (or `.mjs`/`.cjs`). |
| Template data files | `install.11tydata.js`, `install.11tydata.json`, or `install.json` beside `install.md`. `setDataFileSuffixes` and `setDataFileBaseName` may change lookup. Prefer one definition per key when testing precedence across file formats. |
| Front matter | `---` YAML by default; `---json` and `---js` are also supported. JavaScript templates export data instead. A normal data string containing `{{ ... }}` is not automatically a template; special cases are computed strings and dynamic permalinks. |
| Computed values | A `eleventyComputed` mapping in data/front matter, or exported computed properties from `_data/eleventyComputed.js` (with a matching module extension if needed). Values can be current-engine template strings or JS functions of merged data. Use for derived titles, metadata, and valid dynamic permalinks. |

`setFrontMatterParsingOptions` configures `gray-matter`, including custom engines and excerpts; this is distinct from `addDataExtension` for files in `_data` or beside templates. Keep parsers local and explicit. For custom data extensions, later registrations outrank earlier ones within a suffix group; plain and `.11tydata` suffixes introduce their own precedence. `addDataExtension("yaml", parser)` receives content and file path; `read: false` passes the path, `encoding: null` requests a Buffer. See the official example for objects with `parser`, `read`, or `encoding`.

## Computing and validating values

```js
// src/posts/install.11tydata.mjs
export default {
  eleventyComputed: {
    heading(data) {
      return `${data.title} — ${data.section}`;
    },
    metaTitle(data) {
      const heading = data.heading; // resolved sibling key, not data.eleventyComputed.heading
      return heading ? `${heading} | ${data.site.name}` : data.site.name;
    },
  },
};
```

Eleventy detects computed dependencies; declare reads before a conditional if an implicit dependency is missed. Keep computed functions side-effect-free and don't read rendered collection content early. For portability on v3, configure `layout`, `pagination`, `tags`, `date`, and collection dependencies **before** computed data. `permalink` is the documented special exception. If an array contains computed functions nested inside objects, use one computed function that returns the completed array and exercise it on the resolved version. For per-template validation, define an `eleventyDataSchema` JS callback that throws with a useful message on invalid data. It can call a schema library and can be async; the key is not itself a schema syntax. Validate remote inputs in data JS too, especially required IDs, URLs and unique slugs.

## Supplied data and reserved keys

- `page.url`, `page.inputPath`, `page.outputPath`, `page.date` (JS `Date`), `page.fileSlug`, `page.filePathStem`, `page.outputFileExtension`, `page.rawInput`, and `page.templateSyntax`. `inputPath` includes the input directory; root `index` normally has an empty slug, while a nested `index` uses its parent name. `page.lang` comes from the configured i18n plugin, not automatically from a user `lang` key.
- `eleventy.version`, `eleventy.generator`, `eleventy.env` (`root`, `config`, `source`, `runMode`), `eleventy.directories`, `pkg` (project package data), `collections`, and `pagination` (if enabled). Layout code renders `content`. In v3 `pkg`, `eleventy`, `page`, `content` and `collections` are frozen against external modification; don't overwrite or depend on mutation. Set a different variable name such as `project` for a pagination alias.
- Core control keys: `layout`, `permalink`, `pagination`, `tags`, `date`, `templateEngineOverride`, `eleventyExcludeFromCollections`, `eleventyComputed`, `eleventyDataSchema`, `eleventyImport.collections`, `dynamicPermalink`, `permalinkBypassOutputDir`, `eleventyAllowMissingExtension`. `eleventyNavigation` and `webc` settings belong to their plugins. For other reserved keys, consult the docs for the installed major before using them for application data.

## Debug a missing field

Confirm the right filename/cwd and active module syntax. Trace the seven layers for one page and one key. Observe the data shape at the correct stage (e.g. log one public scalar in a diagnostic filter or use a narrow `dataFilterSelectors` entry). Check for a layout default, `null`, inherited array elements, template parser mismatches or a computed dependency. Avoid dumping all global data in a build log or JSON payload.

Official sources: [cascade](https://www.11ty.dev/docs/data-cascade/), [front matter](https://www.11ty.dev/docs/data-frontmatter/), [global data](https://www.11ty.dev/docs/data-global/), [global config data](https://www.11ty.dev/docs/data-global-custom/), [JS data](https://www.11ty.dev/docs/data-js/), [local data files](https://www.11ty.dev/docs/data-template-dir/), [custom data](https://www.11ty.dev/docs/data-custom/), [computed data](https://www.11ty.dev/docs/data-computed/), [validation](https://www.11ty.dev/docs/data-validate/), [template keys](https://www.11ty.dev/docs/data-configuration/), [supplied data](https://www.11ty.dev/docs/data-eleventy-supplied/), [v3.1 release notes](https://github.com/11ty/buildawesome/releases/tag/v3.1.0).
