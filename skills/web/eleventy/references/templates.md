# Template engines, rendering, and layouts

## Identify the active parser

| File or format | Stable v3 default or integration |
| --- | --- |
| `.md` | Preprocessed by the configured engine (Liquid by default), then Markdown via `markdown-it`. This happens before the layout renders. |
| `.html` | Liquid preprocessing by default, or the configured `htmlTemplateEngine`; `false` disables template-language interpolation. It is still a template unless copied instead. |
| `.liquid` | LiquidJS. Pass filter arguments with `filter: arg`; `{% assign %}` sets variables. Quote literal include paths with default dynamic partials. Confirm strict variable/filter settings and Liquid parameter parsing for the project. Escape untrusted text explicitly when no escaping policy is configured. |
| `.njk` | Nunjucks. Pass filter arguments with `filter(arg)`; `{% set %}`, `{% include %}`, `{% extends %}`, `{% block %}`, and `{% import %}` are native engine features. Check `autoescape` rather than assuming the upstream default. |
| `.11ty.js`, `.11ty.mjs`, `.11ty.cjs` | JavaScript modules; supported export shapes include a render function, named data/render, or a class. No text front matter. Use ordinary function/method syntax for `this`-bound helpers. |
| `.webc` | Separate `@11ty/eleventy-plugin-webc` integration. HTML-like single-file components, build-time rendering, slots and optional per-page asset aggregation. |
| `.hbs`, `.mustache`, `.ejs`, `.haml`, `.pug` | Official template-language plugins, not bundled in stable v3. Do not assume universal Liquid/Nunjucks extension support; check each plugin. |
| TS/JSX/MDX/Vue/Svelte/Sass or custom | Use a compatible loader/compiler, official plugin, or `addTemplateFormats` plus `addExtension`. Registering an extension is not a transpiler. For aliases, explicitly enable the alias format in v3. |

Use the project's engine. For `.md`/`.html` files use static `markdownTemplateEngine`/`htmlTemplateEngine` in stable v3. A front-matter `templateEngineOverride: njk` chooses Nunjucks only; `templateEngineOverride: njk,md` runs Nunjucks then Markdown; `md` renders only Markdown; `false` leaves the body untransformed by a template engine. Don't assume arbitrary engine chains, or rely on per-file override in directory data on v3. Use engine-native raw blocks (or disable preprocessing for the file) when documenting literal template syntax inside Markdown, since code fences alone don't protect against the preprocessing pass.

## Liquid and Nunjucks syntax at a glance

| Operation | Liquid | Nunjucks |
| --- | --- | --- |
| Interpolate | `{{ title }}` | `{{ title }}` |
| Filter with argument | `{{ title \| truncate: 40 }}` | `{{ title \| truncate(40) }}` |
| Assign a local | `{% assign label = title %}` | `{% set label = title %}` |
| Conditional | `{% if title %}…{% elsif fallback %}…{% endif %}` | `{% if title %}…{% elif fallback %}…{% endif %}` |
| Loop | `{% for post in collections.post %}…{% endfor %}`; `forloop.index` | `{% for post in collections.post %}…{% endfor %}`; `loop.index` |
| Include (quoted path) | `{% include 'card.liquid' %}` | `{% include 'card.njk' %}` |
| Comment and literal blocks | `{% comment %}…{% endcomment %}`; `{% raw %}…{% endraw %}` | `{# … #}`; `{% raw %}…{% endraw %}` |

The `-` delimiter trim markers can remove surrounding whitespace; avoid changing them globally to solve a single Markdown layout issue. Some engine-native filters have the same name but different argument or value semantics. JS templates use normal JavaScript interpolation and explicit escaping, not either engine's parser.

## Layout vs partial vs render

- `layout: layouts/base.njk` wraps the page. Eleventy locates it relative to the configured layouts directory, defaulting to the includes directory inside the input root. Specify extensions. Use `addLayoutAlias("old-name", "layouts/base.njk")` to migrate existing layout references without bulk editing. A layout may specify another layout; keep the chain acyclic. Layout front matter merges at its Data Cascade level, with the nearer layout winning among wrappers. A Markdown page can use a Nunjucks, Liquid, JavaScript, or other supported layout.
- `content` inside an Eleventy layout is the rendered child HTML. With Nunjucks escaping enabled use `{{ content | safe }}` only for trusted render output. Other fields still need context-appropriate escaping. Liquid typically uses `{{ content }}` for trusted generated markup and `{{ title | escape }}` for plain text when autoescaping is not configured. Don't use `safe` on untrusted external HTML.
- A Nunjucks include/import/extends is not a layout. Quoted names are looked up with that engine's loader, typically `_includes`; relative `./` and `../` require the appropriate loader. Nunjucks `{% extends %}` continues looking under includes even when `dir.layouts` differs. Liquid partials use LiquidJS's filename resolution and `dynamicPartials`; test same-named partials rather than assuming one resolution order. Native includes do not parse the target as a standalone Eleventy page or load its front matter into the outer cascade.
- Use engine-native macros for reusable same-engine markup, a universal shortcode for a JS-generated HTML fragment, WebC for component/asset composition, and the bundled opt-in `RenderPlugin` for nested render tasks with explicit data. Avoid calling async shortcodes in Nunjucks v3 macros or capturing them with a synchronous `{% set %}` block. Test each engine individually.
- Markdown uses CommonMark-style block parsing. A shortcode producing an HTML block can prevent nested Markdown from being parsed. Use blank lines if appropriate, or explicitly render the Markdown fragment. Prefer `amendLibrary("md", ...)` to add markdown-it plugins. Syntax highlighting and heading ID transforms operate at different stages; use a Markdown heading plugin when a TOC needs IDs before layouts are rendered.

### Minimal Nunjucks layout

```nunjucks
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{ title | escape }}</title>
</head>
<body><main>{{ content | safe }}</main></body>
</html>
```

### JavaScript template with named data

```js
// about.11ty.mjs
export const data = { title: "About", layout: "base.njk", permalink: "/about/" };
export function render() {
  return "<h1>About</h1><p>Generated by an Eleventy JavaScript template.</p>";
}
```

A `render(data)` receives the merged cascade; `async render(data)` can await an async helper. A class can supply `data()` or a data getter and `render(data)`. An exported constant string or Buffer is useful for literal output; it won't be called with page data. JS interpolation doesn't escape output by itself; JSON endpoints should use `JSON.stringify` rather than HTML escaping.

Official sources: [languages](https://www.11ty.dev/docs/languages/), [HTML](https://www.11ty.dev/docs/languages/html/), [Markdown](https://www.11ty.dev/docs/languages/markdown/), [Liquid](https://www.11ty.dev/docs/languages/liquid/), [Nunjucks](https://www.11ty.dev/docs/languages/nunjucks/), [JavaScript](https://www.11ty.dev/docs/languages/javascript/), [engine overrides](https://www.11ty.dev/docs/template-overrides/), [layouts](https://www.11ty.dev/docs/layouts/), [layout chaining](https://www.11ty.dev/docs/layout-chaining/), [custom languages](https://www.11ty.dev/docs/languages/custom/).
