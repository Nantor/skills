# Collections, dates, pagination, and URLs (stable v3)

## Collections: data about templates

- `tags: post` or `tags: [post, guides]` enrolls a template in `collections.post` and/or `collections.guides`. `collections.all` normally includes untagged templates too. Use bracket notation for names containing spaces or punctuation, e.g. `collections["release-notes"]` in Nunjucks. Put shared tags in directory data instead of repeating them on every post.
- A collection entry exposes `item.page`, `item.data`, `item.rawInput` and `item.content`; use `item.page.url` rather than rebuilding a URL from the filename. `rawInput` has no front matter; `content` has no layout wrapper. `templateContent` and top-level `item.url` are older aliases. Don't consume rendered content in an early callback or in a cycle.
- `eleventyExcludeFromCollections: true` excludes the template from collections; specifying `[post]` excludes named tag collections, not `collections.all`. Exclusion does not suppress output. Prefer a preprocessor or discovery exclusion when the source must not be published.
- Standard sort is effective `page.date` ascending, then input path. For reverse order, use Liquid `{% for post in collections.post reversed %}`, Nunjucks `collections.post | reverse`, or JavaScript `[...data.collections.post].reverse()`. Never call `.reverse()`/`.sort()` directly on the shared collection.
- Add custom collections with `addCollection(name, callback)`. The async-friendly callback can use `getAll()` (unsorted), `getAllSorted()`, `getFilteredByTag(tag)`, `getFilteredByTags(a, b, ...)` (intersection), or `getFilteredByGlob(globOrArray)` (matches existing templates by full input path, not a new disk search). It can return other structures as well as arrays. Prefer using the API's fresh list over mutating template data.
- The universal `getPreviousCollectionItem`, `getNextCollectionItem`, and `getCollectionItemIndex` filters find the active page within the passed ordered collection. For example in Nunjucks: `{% set next = collections.post | getNextCollectionItem(page) %}`. Render links only if an item exists. Use the same ordering as the UI (including sort direction and filters).
- `eleventyImport: { collections: [post] }` declares a render order and incremental dependency, not a file import. Only declare collections the consuming page needs; don't create a cycle by importing the collection that depends on its output. Important if a list uses `item.content`. Test collection-based computed permalinks and other early reads separately; prefer deriving routes from stable fields on each current record.

## Dates

Effective date: explicit `date`, otherwise the first `YYYY-MM-DD` in the input path (possibly a folder), otherwise filesystem creation time. Use explicit content dates for reproducible sorting in CI. v3 filename/date-only values commonly represent midnight UTC; format with an explicit display time zone so they aren't shown one day earlier. `"Created"`, `"Last Modified"`, `"git Created"`, and `"git Last Modified"` are accepted explicit selectors; Git lookups can be slow, shallow checkouts may lack history, and uncommitted files can use the current time. `addDateParsing(callback)` runs before standard parsing; a returned `Date` or Luxon `DateTime` short-circuits, a replacement value proceeds through normal parsing, and no/falsy return leaves existing handling.

## Pagination: multiple outputs from one template

- Set `pagination.data` to the path to an array, object or collection and `pagination.size` to a positive number. Object data paginates keys unless `resolve: values` is set. An optional `alias` contains one record when `size: 1`, otherwise a page-sized array. Never name it `page`, which is reserved.
- Dataset operations: optional JS `before(dataset, data)` → `reverse` → `filter` exclusions. Use `before` to intentionally filter or sort records and return a new dataset. `generatePageOnEmptyData: true` produces an empty page when there are no records; otherwise there are no outputs, so guard empty-state assumptions.
- Navigation: `pagination.pageNumber` is zero-based; `pagination.items` is the current chunk; `pagination.href` has `next`, `previous`, `first`, and `last`; `pagination.hrefs` lists output links. `pagination.pages` and `pagination.page.*` provide the chunks. Render next/previous anchors only when their URLs exist. Route URLs through the project's prefix strategy.
- Only the first paginated result enters collections by default. Opt in to `pagination.addAllPagesToCollections: true` if consumers need every page and the graph is acyclic. A listing paginated over a collection should normally not itself become an entry in that collection.
- Provide a unique permalink per output if overriding the default (`/list/`, `/list/1/`, etc.). Prefer stable, validated IDs/slugs, not collection positions for entity detail pages. For tag archives, paginate the `collections` object by key (or a curated tag list), filter out `all` and internal collection names, and check for slug collisions after normalization.

### Example: detail page per global data record (Nunjucks)

```nunjucks
---
pagination:
  data: projects
  size: 1
  alias: project
permalink: "/projects/{{ project.slug }}/"
eleventyExcludeFromCollections: true
---
<h1>{{ project.title | escape }}</h1>
```

`src/_data/projects.json` should contain an array of records with unique URL-safe `slug` values. Validate those slugs before building. Expected for a record with `slug: "alpha"`: public URL `/projects/alpha/` and file `_site/projects/alpha/index.html` under the default output directory.

## Permalinks and reported URLs

| Need | Use |
| --- | --- |
| Default for `index.njk` or `notes/start.md` | `index.html` or `notes/start/index.html`, respectively, under output. In stable v3 a file whose basename matches its folder can collapse to that folder's `index.html`. A second source targeting that location creates a collision. |
| Directory route | `permalink: "/docs/start/"` writes `docs/start/index.html` under output. Quote templated YAML values. `permalink` strings use the active template syntax; JS permalinks can use a function. |
| Non-HTML document | Use a full filename such as `feed.xml`, `data.json`, or `404.html`. Make sure a default layout or HTML-only transform isn't applied to it. Extensionless permalinks require explicit opt-in (e.g. `eleventyAllowMissingExtension: true`); don't add it just to fix a missing trailing slash. |
| No file output | `permalink: false` yields `page.url === false` / `page.outputPath === false` but may still leave collection content. Independently exclude from collections or use a preprocessor as appropriate. |
| Literal permalink | `dynamicPermalink: false` for one template or `setDynamicPermalinks(false)` for the project disables interpolation. A custom engine's `compileOptions.permalink` separately controls how it renders permalinks. |
| Change reported URL without moving files | `addUrlTransform(({ url, ...info }) => ...)` changes the reported URL; return `undefined` to leave it unchanged. Pair with real host routing if the transformed URL can't be served as a normal file. |
| Link by source path | `inputPathToUrl` resolves known templates through the build map. Use the opt-in HTML transform for broad rewriting, not for a one-off link where the filter works. Verify pagination resolves to the intended page. |
| Deploy under `/repo/` | Use `pathPrefix` plus `url` or HTML Base. Test URL prefixing at the final HTML/XML/CSS/JS boundary; it does not change output file placement. |

`permalinkBypassOutputDir` writes outside the output directory and should not be used for routine routing. Treat remote slugs as untrusted; restrict characters, reject duplicates, and keep outputs inside the publish directory. When changing public URLs, plan redirects and compare old/new output manifests before deploying.

Official sources: [collections](https://www.11ty.dev/docs/collections/), [collection API](https://www.11ty.dev/docs/collections-api/), [dates](https://www.11ty.dev/docs/dates/), [pagination](https://www.11ty.dev/docs/pagination/), [pages from data](https://www.11ty.dev/docs/pages-from-data/), [permalinks](https://www.11ty.dev/docs/permalinks/), [`url` filter](https://www.11ty.dev/docs/filters/url/), [input path to URL](https://www.11ty.dev/docs/plugins/inputpath-to-url/).
