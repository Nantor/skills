---
name: nunjucks
description: >-
  Write, review, migrate, debug, and test Nunjucks (.njk/.nunjucks) templates
  and JavaScript integrations. Use for Nunjucks syntax, layouts, blocks, macros,
  inheritance, escaping, built-in filters and tests, async rendering, custom
  loaders and extensions, and precompiled or Eleventy-hosted templates.
compatibility: >-
  Reading requires no runtime or network. The verification probe and example
  renderer require Node.js and a Nunjucks package installed in the project. The
  reference targets stock Nunjucks 3.2.x.
metadata:
  version: "1.0.0"
---

# Nunjucks

Use this skill for Nunjucks, not as a reference for Jinja2, Twig, Liquid, or EJS. The reference targets **stock Nunjucks 3.2.x**. A project's pinned release, host registrations, loader, and render configuration determine what actually runs.

## Choose the reference

| Task | Read |
| --- | --- |
| Expressions, tags, scope, whitespace, inheritance, macros, Jinja migration | [Template language](references/language.md) |
| Filter, test, or global lookup | [Stock built-ins](references/built-ins.md) |
| JavaScript API, config, loaders, extensions, async, browser and precompile | [JavaScript integration](references/javascript.md) |
| Exact output, tricky behavior, runtime inventory, or unexplained failures | [Validation recipes](references/validation.md) |
| A complete layout + macro + partial example | [Example renderer](examples/render.cjs) and [example templates](examples/templates/page.njk) |

## Workflow

1. **Identify the engine.** Check the project manifest and lockfile, file extensions, and render entry point. Find the actual environment or host (for example Eleventy or Express), loader roots, escaping options, and registrations. Do not infer engine or features from `.njk` or Jinja-like syntax alone.
2. **Choose stock or custom.** Prefer stock syntax when maintainable. Before suggesting a name not in the catalogue, look for a project registration or inspect the installed runtime. If proposing an extension, label it custom and show both registration and use. Preserve the project's module syntax and conventions.
3. **Keep logic and trust boundaries clear.** Pass normalized view data rather than encoding substantial business logic in templates. Keep HTML autoescaping on for HTML output; do not mark user input `safe`. Do not compile or render user-controlled template source or allow arbitrary template or loader names from input. Autoescaping is not a sandbox and does not validate URL schemes or encode JavaScript or CSS.
4. **Match execution mode.** Render through the actual host. If work is asynchronous, use error-first callbacks or a wrapper, register async filters before compile/precompile, and test loops and includes explicitly. Do not promise async macros work.
5. **Verify.** Exercise a normal case, an empty or missing case, and a case with escaping-sensitive input. Compare exact bytes when whitespace matters. Prefer existing project tests; run the supplied probe with the project's installed package when useful. If rendering was not run, say what was checked and what still needs runtime verification.

## Common high-value patterns

```njk
{% extends "layout.njk" %}
{% from "forms.njk" import field %}
{% block content %}
  <h1>{{ title | default("Untitled") }}</h1>
  {% for item in items %}
    {{ loop.index }}. {{ item.name }}
  {% else %}
    No items.
  {% endfor %}
  {{ field("email", "Email address") }}
{% endblock %}
```

- `if` uses JavaScript-like truthiness: use `items | length` to test whether an array is nonempty.
- `default("x")` is for undefined values; opt into fallback for falsy values with `default("x", true)` only if `false`, `0`, and empty strings should be replaced too.
- `include` renders a partial; `import` and `from` load exports. Use macro parameters before reaching for `with context`.
- Prefer explicit `===`, grouping, quoted bracket keys, and positional filter arguments when they communicate intent.
- In debug output, distinguish code that was generated from code that was rendered and tested.
