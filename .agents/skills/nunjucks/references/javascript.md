# JavaScript integration — Nunjucks 3.2.x

Examples use Node/CommonJS unless labeled browser. Follow the consuming project's module and framework conventions. For template syntax see [Template language](language.md); for stock registrations see [Built-ins](built-ins.md).

## Module, environments, and templates

```js
const nunjucks = require('nunjucks');
const path = require('node:path');

const loader = new nunjucks.FileSystemLoader(path.join(__dirname, 'views'));
const env = new nunjucks.Environment(loader, {
  autoescape: true,
  trimBlocks: true,
  lstripBlocks: true,
});

const html = env.render('index.njk', { title: 'Home' });
const text = env.renderString('Hello {{ name }}!', { name: 'Ada' });
const template = env.getTemplate('index.njk', true); // eager compile
const rendered = template.render({ title: 'Home' });
const compiled = nunjucks.compile('Hello {{ name }}!', env, 'example.njk', true);
```

| API | Use / caveat |
| --- | --- |
| `nunjucks.configure(paths?, options?)` | Builds and sets a shared default environment. Use in small apps; prefer an explicit environment in libraries and tests. A single path or a list is supported with the filesystem loader. |
| `nunjucks.render(name, context?, cb?)`, `nunjucks.renderString(source, context?, cb?)` | Convenience calls through the shared default environment. |
| `nunjucks.reset()` | Clears the module's default environment where this export is available; not a cache clear for explicit environments. |
| `new Environment(loaderOrLoaders?, options?)` | Creates an isolated configuration with one loader or an ordered array. Pass loader options to the loaders explicitly. |
| `env.render(name, context?, cb?)` | Renders a loader-resolved template. |
| `env.renderString(source, context?, options?, cb?)` | Renders trusted source. `options.path` can supply a source name for errors and loader-relative lookup; it does not create a real file. |
| `env.getTemplate(name, eagerCompile?, cb?)` | Gets a template without rendering it. The public short form above avoids internal positional loader/inheritance arguments. |
| `nunjucks.compile(source, env?, path?, eagerCompile?)` | Creates a `Template`; pass `true` as the final positional argument to surface compile errors immediately. |
| `new nunjucks.Template(source, env?, path?, eagerCompile?)` | Direct template constructor; prefer `compile`, `getTemplate`, or `renderString` for normal use. |
| `template.render(context?, cb?)` | Renders a compiled template. |
| `env.invalidateCache()` | Clears template caches for this environment's loaders. Useful after changing source or registrations that affect compilation. |
| `env.express(app)` | Uses the environment to integrate view rendering with Express. Compare with application `views`/`view engine` configuration; use one intended environment. |

When the render path is entirely synchronous, sync calls return output (or throw). If any relevant operation is asynchronous, use the callback form from the entry point; do not consume the sync return value.

## Configuration

| Setting | Layer | Effect |
| --- | --- | --- |
| `autoescape` | Environment; normally `true` | HTML-escapes ordinary interpolation. Keep enabled for HTML. |
| `throwOnUndefined` | Environment; default off | Errors on undefined/null-like emitted output. Test the distinction between missing variables, missing members, and explicit null in your app. |
| `trimBlocks`, `lstripBlocks` | Environment; default off | Control block newlines and indentation. |
| `tags` | Environment | Overrides delimiter strings with `blockStart`/`blockEnd`, `variableStart`/`variableEnd`, and `commentStart`/`commentEnd`. Ensure no collisions with the target format. |
| `dev` | Environment; default off | Keeps additional debugging detail in template errors. Avoid exposing diagnostic stacks to end users. |
| `noCache`, `watch` | `FileSystemLoader` and `NodeResolveLoader` options; Node `configure` forwards them to its `FileSystemLoader` | Disable caching, or watch source for changes. Watching may need an optional dependency; confirm locally. |
| `useCache`, `async` | `WebLoader`; relevant to browser loading | Web cache and request behavior. Use the callback path for async requests. |
| `express` | Convenience `configure` option | Connects an Express app; or use `env.express(app)` directly. |

Set only applicable options. Don't silently disable autoescaping to fix output. For non-HTML output, choose the encoder appropriate for the format and test with escaping-sensitive data.

```js
const env = new nunjucks.Environment(loader, {
  tags: { variableStart: '[[', variableEnd: ']]' },
});
console.log(env.renderString('Hello [[ name ]]', { name: 'Ada' }));
```

## Loaders and caching

- **`FileSystemLoader(paths, options?)`** reads from approved directories in Node; `paths` can be a string or a list. Choose deterministic absolute roots when practical. Passing roots is not a sandbox for untrusted template source. Review symlinks and name resolution when designing the host.
- **`NodeResolveLoader(options?)`** where exported, takes one options object (`noCache`, `watch`) and no search paths. An options object passed as a second argument is silently ignored. Template names are resolved with `require.resolve` from the installed Nunjucks package, and names starting with `./`, `../`, `/`, or a drive letter are treated as not found. Use `FileSystemLoader` when you need explicit search directories, and restrict template names rather than exposing arbitrary module resolution.
- **`WebLoader(baseURL?, options?)`** where exported, loads sources over browser requests. It requires the full compiler build for source; check base URL, CORS, CSP and transport policy. Browser template sources and view data must be treated as delivered to the client.
- **`PrecompiledLoader(templates)`** where exported, loads a name-to-precompiled-template map. Map keys, render names, and names in includes/extends must agree.
- With multiple loaders, earlier loaders take priority when they find a name. Use include names relative to loader roots unless the loader implements relative resolution. Test names starting `./` or `../` from nested templates; the source `path` and loader `resolve`/`isRelative` behavior matter.
- Always provide a stable `path` in custom source records for diagnostics and relative resolution. A miss should be `null`, not an exception; actual read/parse errors should surface. Use `noCache: true`, `env.invalidateCache()`, or tested loader update events for changing data. If a host caches at another layer, invalidating Nunjucks alone may not be enough.

A minimal custom loader, with explicit template names:

```js
class MemoryLoader extends nunjucks.Loader {
  constructor(entries) {
    super();
    this.entries = new Map(Object.entries(entries));
  }
  getSource(name) {
    return this.entries.has(name)
      ? { src: this.entries.get(name), path: name, noCache: true }
      : null;
  }
}

const env = new nunjucks.Environment(new MemoryLoader({
  'index.njk': 'Hello {{ name }}',
}));
```

For an asynchronous loader, set `this.async = true` and implement `getSource(name, cb)` with `cb(error, source)`. Signal a miss with `cb(null, null)`. Honor the same name and path rules; report genuine lookup errors and never construct arbitrary URLs from user-controlled names.

## Register filters, tests, and globals

```js
env.addFilter('slug', value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-'));
env.addTest('multipleOf', (value, n) => Number.isFinite(value) && n !== 0 && value % n === 0);
env.addGlobal('productName', 'Example');
```

```njk
{{ title | slug }} — {{ productName }}
{% if count is multipleOf(5) %}Milestone{% endif %}
```

`getFilter`, `getTest`, and `getGlobal` are registered-name lookups; missing names can throw. Host registration can add or override names. Choose distinctive names, use predictable data types, return plain text unless you deliberately control the output context, and prefer pure helpers. JavaScript functions are not automatically Python/Jinja callables with named parameters. Some built-ins are specially wrapped; use positional arguments unless the callable documents keyword semantics.

`nunjucks.runtime.SafeString` and `nunjucks.runtime.markSafe` are escape-bypass mechanisms, not evidence that a value is safe. Don't wrap arbitrary strings or add HTML entity encoding twice. Validate URL schemes separately; for data in a script context use a serializer made for embedded JavaScript, or avoid inline scripts entirely.

## Async rendering

```js
env.addFilter('labelFor', (id, cb) => {
  Promise.resolve().then(() => labelService.lookup(id)).then(
    value => cb(null, value),
    error => cb(error),
  );
}, true);

function renderAsync(env, name, context) {
  return new Promise((resolve, reject) => {
    env.render(name, context, (err, output) => err ? reject(err) : resolve(output));
  });
}
```

Register async filters before the affected template is compiled, including before build-time precompilation. A JS `async` function returning a Promise is **not** a substitute for the filter's error-first callback. Call it once per invocation and never mix callback completion with return-value completion. The wrapper above promisifies the render entry point, not arbitrary functions used as template variables.

`asyncEach` preserves sequential work. `asyncAll` starts iterations concurrently and preserves output ordering, not side-effect ordering. The compiler can recognize async nodes that it sees directly; separately compiled includes may require an explicit `asyncEach` even inside a template that otherwise appears synchronous. Don't put async work inside macros; prefetch data in the host where possible. Test nested include/inheritance cases with the configured loader and delayed success and error callbacks.

## Custom tags (extensions)

The parser and node interfaces are lower-level than filters. Prefer a filter, test, or macro when it meets the need. Register an extension with `addExtension(registrationName, instance)` before compiling; `getExtension`, `hasExtension`, and `removeExtension` manage these registrations. If a duplicate feature or cached compile is suspected, use a fresh environment for debugging.

```js
class BadgeExtension {
  constructor() { this.tags = ['badge']; }

  parse(parser, nodes) {
    const token = parser.nextToken();
    const args = parser.parseSignature(null, true);
    parser.advanceAfterBlockEnd(token.value);
    return new nodes.CallExtension(this, 'run', args);
  }

  run(context, label) {
    return `Badge: ${label}`;
  }
}

env.addExtension('BadgeExtension', new BadgeExtension());
```

```njk
{% badge "Draft" %}
```

For a block tag, parse a body with `parser.parseUntilBlocks('endbadge')`, consume the closing tag with `parser.advanceAfterBlockEnd()`, and pass `[body]` as the fourth argument to `CallExtension`. The runtime receives body callbacks after the tag's expression arguments. For an async extension use `nodes.CallExtensionAsync` and a final error-first callback in `run`; don't assume a body callback is synchronous if its content can perform async work. If an extension deliberately emits trusted markup, handle interpolation escaping within it; do not bypass escaping just to make its HTML appear. Treat parser, lexer, nodes, compiler, and generated code as version-sensitive, even if exported.

## Precompilation and browser builds

| Entry point | Use |
| --- | --- |
| `nunjucks.precompile(path, options?)` | Node-side build of templates from a file or directory. Control selected files/names in your build. Check the installed implementation for `include`/`exclude` patterns and additional options. |
| `nunjucks.precompileString(source, { name, env })` | Node-side compilation of one trusted source string. Supply a stable name and the build environment registering relevant filters and extensions. |
| `nunjucks-precompile` | Package CLI where provided. Run the installed binary with `--help`; don't assume flags from a different release. |

```js
const fs = require('node:fs');
const source = fs.readFileSync('views/index.njk', 'utf8');
const bundle = nunjucks.precompileString(source, { name: 'index.njk', env });
fs.writeFileSync('public/index.precompiled.js', bundle);
```

- Precompiling one entry does not bundle arbitrary loader-resolved templates for you. Precompile every referenced layout, partial, and macro needed by the target, under matching names.
- Use matching compiler and runtime versions. Async flags and extension parsing are needed at compile time; register functions/extensions needed at render time in the browser or host runtime as well.
- The **full** browser build can compile source; the **slim** browser build requires precompiled templates. With the default browser bundle format, load the runtime and the generated bundle, then render by template name. If your bundler doesn't use a window registry, adapt registration explicitly with the appropriate loader.
- Test real browser loading and CSP. Don't enable arbitrary script compilation as a workaround; prepare trusted templates at build time. Build-specific exports differ.

For a conventional browser-global deployment, host compatible versions of the build, your precompiled bundle, and your own bootstrap script:

```html
<script defer src="/assets/nunjucks-slim.min.js"></script>
<script defer src="/assets/index.precompiled.js"></script>
<script defer src="/assets/render-index.js"></script>
```

Inside `render-index.js`, call `nunjucks.render('index.njk', { name: 'Ada' })` for a synchronous precompiled template, or use its callback form if the project registered async work. This pattern assumes default browser registration and that all referenced templates were precompiled.

## Compatibility and host integration

- `nunjucks.installJinjaCompat()` opts into a partial compatibility layer for selected Jinja/Python-style semantics, such as compatibility lookups and bracket slices. It can change runtime/parser behavior beyond one template; don't enable it casually in a shared process. Verify the affected release, host lifecycle and behavior before migrating templates that depend on it.
- Eleventy and other hosts can ship custom tags, shortcodes, filters, globals, preprocessing or data-layer behavior. Check their configuration and installed version, and use their build command as the integration test. A standalone Nunjucks render only establishes stock behavior for the environment you assembled.
- Render only trusted template source. Restrict template selection to allowed names, keep secrets and powerful objects out of template context, and apply escaping appropriate to each output context. What survives an HTML test may still be unsafe or invalid in a URL, inline JavaScript, CSS, or another format.
