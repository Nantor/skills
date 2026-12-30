# Validate the actual render path

Run the project's tests first. A standalone Nunjucks environment diagnoses stock behavior; it does not reproduce host-specific tags, registrations, caching, loader rules, or generated markup.

## Inspect and run

From the project or workspace package with Nunjucks installed, set `SKILL` to the directory containing this skill's `SKILL.md`, wherever it is installed:

```bash
SKILL=.agents/skills/nunjucks  # or .claude/skills/nunjucks, .opencode/skills/nunjucks, ~/.claude/skills/nunjucks, ...
node "$SKILL/scripts/verify.cjs"
node "$SKILL/scripts/verify.cjs" --inventory
node "$SKILL/scripts/verify.cjs" --inventory --strict-inventory
node "$SKILL/scripts/verify.cjs" --probe --expect-version=3.2.4
node "$SKILL/examples/render.cjs"
```

Use `--expect-version=` with the specific release you intend to test (3.2.4 is an example); omit it to test whichever installed package is resolved.

- **Default:** runs smoke checks for composition, tests, escaping, whitespace, custom delimiters, strict undefined, missing partials, sync rendering and async behavior. A failed assertion returns a nonzero exit status.
- **`--inventory`:** reports the resolved version/entry point, stock registration names, shared-function identities, and exposed API names. `catalogueOnly` lists names in the skill not found in the loaded registry; `runtimeOnly` lists additions or omissions to investigate. Separate functions implementing the same behavior may not appear as shared-function aliases.
- **`--strict-inventory`:** treats a name mismatch as an assertion failure. Use with `--inventory` to see the diff without running smoke checks, or alone to also run the smoke checks when inventory matches. The expected names follow the resolved release: `select` and `reject` are expected from 3.2.2 onward. This is a names check, not a guarantee about semantics or host registrations.
- **`--probe`:** prints release-sensitive results and any errors from individual probes. An error line can be the result being investigated; output is not a suite of expected assertions.

For a release audit, compare the catalogue and observed probe output with the lexer, parser, compiler, filters, tests, and globals in the resolved package. An editor grammar or a Jinja reference is not evidence of Nunjucks runtime support.

These scripts don't fetch or install dependencies. If the dependency is not locally installed, use the consuming project's normal dependency workflow or run against a separate scratch project using the exact target release. Verify findings before changing a shared project's environment.

## Behavior probes

Pin small snippets and assert **rendered strings** with the actual environment when behavior is important. To see spaces, CRLF, and newlines in failures, display the result via `JSON.stringify(output)`.

| Area | Cases to exercise |
| --- | --- |
| Expressions | `none` vs undefined, strict equality, membership, optional inline `else`, regex literals/flags and parenthesized arithmetic. |
| Scope | Existing outer binding vs first definition in a loop; imports with/without context; macro/block/include boundaries; private exports; nested loops' `loop` binding. |
| Composition | `super()` in multiple levels, relative paths, dynamic names from a controlled map, missing vs invalid partial, compile of all template dependencies for browser use. |
| Escaping | Untrusted text with `<`, `>`, `&`, and quotes; HTML attribute values; captured bodies and macro/filter output; false/0/empty string/null fallbacks. Validate URL schemes or embedded data separately from HTML escaping. |
| Whitespace | Exact bytes for tag-side hyphens, raw blocks, comments, `trimBlocks`/`lstripBlocks`, and LF vs CRLF. |
| Collections | Empty arrays/objects and loops; object pairs; nested/missing attributes; Map/Set where the application expects them. |
| Async | A delayed success and an error; start/finish vs output order in `asyncEach` and `asyncAll`; a separately compiled include; macros that should remain synchronous. |
| Browser/host | Run the actual host build; in browsers verify full/slim mode, all precompiled registry entries, custom runtime registrations and CSP. A Node precompile round trip is not a browser integration test. |

A scope probe for existing vs newly introduced variables:

```njk
{% set outer = "before" %}
{% for item in [1] %}
  {% set outer = "inside" %}
  {% set introduced = "inside" %}
{% endfor %}
outer={{ outer }}; introduced={{ introduced | default("missing") }}
```

## Diagnose a failure

1. **Unknown tag, filter, or test:** compare dialect, version, registrations, and precompile vs render setup. Don't replace the name with a Jinja equivalent without checking. Check error source path and line if available.
2. **Template not found:** check the loader roots and ordering, the requested name, relative lookup, and emitted browser bundle names. `ignore missing` is only for optional absence.
3. **Blank/undefined data:** render with a small explicit context. Check spelling, missing members, imports without context, frame boundaries, and `default` semantics. Temporarily test `throwOnUndefined` in a controlled environment.
4. **Unexpected escaping:** identify the output context and where the value gained or lost safety metadata. Avoid solving it by disabling escaping globally.
5. **Partial/empty asynchronous output:** call the callback renderer, check registration order, and make async work in included templates explicit to enclosing loops. Prefer preparing async data before rendering a macro.
6. **Stale output:** check the cache at each layer, reload precompiled artifacts after changes, and use a fresh environment for a minimal reproduction.
