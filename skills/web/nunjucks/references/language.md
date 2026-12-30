# Template language — stock Nunjucks 3.2.x

Use the installed version and actual environment when exact semantics matter. This guide separates ordinary syntax from compatibility and implementation-sensitive cases. For built-in names see [Stock built-ins](built-ins.md); for probes see [Validation](validation.md).

## Delimiters, output, and whitespace

| Default syntax | Behavior |
| --- | --- |
| `{{ expression }}` | Evaluate and emit a value. |
| `{% statement %}` | Execute a template tag. |
| `{# comment #}` | Omit a template comment from output. HTML comments do not disable template parsing. |
| `{% raw %}…{% endraw %}` | Emit the body literally. |
| `{% verbatim %}…{% endverbatim %}` | Alternate spelling for literal blocks. |

Literal template text passes through unchanged except for whitespace rules. `{%-`, `-%}`, `{{-`, and `-}}` trim whitespace on the adjacent outside edge: a leading hyphen trims before the tag, a trailing one after it. This can join lines or remove intentional spaces between inline elements. At environment level, `trimBlocks` removes a following newline after a block tag, and `lstripBlocks` strips indentation before a block tag on a line whose prefix is whitespace. Both default to off. For comment hyphens, line-ending details, and literal blocks containing delimiter-like text, test exact output rather than extrapolating from Jinja. Custom delimiters are an [environment setting](javascript.md#configuration).

```njk
A {{- "B" -}} C {# omitted #}
{% raw %}{{ literal_example }}{% endraw %}
```

In HTML mode, normal interpolated values are HTML-escaped by default. Missing/null-like output normally renders empty; `throwOnUndefined` is a rendering option, not static checking. Distinguish undefined, `none`, and falsy values when designing fallbacks. Escaping is not validation, and `safe` marks trust; it does not sanitize.

## Expressions

| Family | Syntax / example | Notes |
| --- | --- | --- |
| Scalar values | `"text"`, `'text'`, `42`, `3.14`, `true`, `false`, `none` | Use simple literals; don't assume the full JS or Python literal grammar. |
| Collection literals | `[1, 2, 3]`, `{name: "Ada", "display-name": "Ada L."}` | Arrays and objects, not Python tuple or dict objects. |
| Regex | `r/foo/gi` | Nunjucks regex literal notation; matching/replacement follows JS regex behavior. Verify dialect and flag support at the lexer. |
| Lookup | `user.name`, `user["display-name"]`, `items[0]`, `record[key]` | Use bracket access for computed keys or keys with punctuation. Avoid Jinja's negative indexing and slices in stock templates. |
| Calls | `format(user.name)`, `user.label()`, `field("email", label="Email")` | Calls exposed functions/methods or macros; named argument handling depends on the callee. Not arbitrary JS. |
| Arithmetic | `+`, `-`, `*`, `/`, `//`, `%`, `**`, unary `+`/`-` | `//` floors the quotient. Use parentheses instead of assuming JavaScript or Python operator precedence/associativity. |
| Strings | `given ~ " " ~ family` | `~` concatenates as text. `+` also follows JS-like addition/coercion; use it for arithmetic when intended. |
| Comparisons | `==`, `!=`, `===`, `!==`, `<`, `<=`, `>`, `>=` | Prefer strict equality if type distinctions matter. Don't rely on Python chained comparison semantics. |
| Logic | `and`, `or`, `not` | JS-like truthiness and short-circuiting. Empty arrays and objects are truthy. `and`/`or` are not JS `&&`/`\|\|` syntax. |
| Membership | `needle in haystack`, `needle not in haystack` | Array membership, string containment, or object key lookup. Not an arbitrary iterable protocol; guard unsuitable inputs. |
| Tests | `value is defined`, `value is not none`, `count is divisibleby(3)` | Calls a named environment test, not a filter. `is none` runs the test registered as `null`; see [built-in tests](built-ins.md#tests). |
| Filter chain | `value \| trim \| upper`, `items \| join(", ")` | Each passes its result to the next filter. Use parentheses around larger expressions where needed. |
| Inline conditional | `"yes" if condition else "no"` | Provide the `else` explicitly for predictable output. Not JS `condition ? a : b`. |
| Grouping | `(a + b) * c` | Group operators, filter inputs, and boolean conditions explicitly. |

Example:

```njk
{% set label = (user["display-name"] | default("Guest")) ~ "!" %}
{{ label if user.active else "Inactive" }}
{% if role in ["owner", "editor"] and user.email is defined %}Can edit{% endif %}
```

## Statements at a glance

| Open / continuations | Close | Purpose |
| --- | --- | --- |
| `if`, `elif` / `elseif`, `else` | `endif` | Choose among conditions. Prefer the `elif` spelling for portability. |
| `switch`, `case`, `default` | `endswitch` | Select a matching case. |
| `for … in …`, `else` | `endfor` | Iterate; `else` handles no iterations. |
| `asyncEach … in …`, `else` where supported by the pinned release | `endeach` | Async iterations run in sequence. |
| `asyncAll … in …`, `else` where supported by the pinned release | `endall` | Async iterations run concurrently; output is collected in input order. |
| `set target = expression` | — | Assign a template value. |
| `set target` | `endset` | Capture a rendered body as a value. |
| `extends template` | — | Select a parent layout. |
| `block name` | `endblock` | Define an inheritance override point. |
| `include template [ignore missing]` | — | Render another template inline. |
| `import template as name [with context / without context]` | — | Import a namespace of exports. |
| `from template import name [as alias], … [with context / without context]` | — | Import selected exports. |
| `macro name(parameters)` | `endmacro` | Define a reusable template function. |
| `call[(parameters)] macroCall` | `endcall` | Supply a renderable body to a macro's `caller`. |
| `filter name[(arguments)]` | `endfilter` | Apply a filter to a captured body. |
| `raw`, `verbatim` | `endraw`, `endverbatim` | Disable template parsing inside a literal section. |

The bracket notation in this table denotes optional syntax, not literal square brackets. Closing and continuation tags belong to their enclosing construct; they are not standalone statements.

## Branches and loops

```njk
{% if account.admin %}
  Admin
{% elif account.active %}
  Member
{% else %}
  Guest
{% endif %}

{% switch state %}
  {% case "new" %}New
  {% case "done" %}Done
  {% default %}Unknown
{% endswitch %}
```

Avoid relying on grouped/empty `case` labels or fall-through until you've rendered an exact test with your formatting. A typed discriminator is safer than mixing string and numeric case values. Don't emit content before the first case that you expect to be rendered.

```njk
{% for item in items %}
  {{ loop.index }}. {{ item.title }}{% if not loop.last %};{% endif %}
{% else %}
  No items
{% endfor %}

{% for key, value in options %}{{ key }}={{ value }} {% endfor %}
{% for a, b in pairs %}{{ a }}:{{ b }} {% endfor %}
```

Standard `loop` fields: `index` and `index0` (1- and 0-based), `revindex` and `revindex0` (from the end), `first`, `last`, and `length`. A nested loop has its own `loop`; capture an outer index before nesting if needed. For non-array iterables, sparse arrays, object ordering, multi-target destructuring, and async loop `else` or metadata, check the target runtime. Precompute filtering/sorting in JavaScript or use stock filters rather than Jinja's inline filtered `for`, recursive loop helpers, or `break`/`continue` tags.

```njk
{% asyncEach item in items %}
  {% include "async-item.njk" %}
{% endeach %}

{% asyncAll id in ids %}
  {{ id | lookupLabel }}
{% endall %}
```

`lookupLabel` is a **custom async filter**. The compiler can lift a normal loop when it sees registered async operations in its own template, but async work inside a separately compiled include can be hidden from it. Use `asyncEach` there when output must be sequential. `asyncAll` does not make side effects ordered and is not a concurrency limiter. Use the callback renderer and test errors as well as output. See [JavaScript integration](javascript.md#async-rendering).

## Assignment and capture

```njk
{% set title = "Report" %}
{% set summary %}{{ title }} summary{% endset %}
{{ summary }}
```

A captured body is stored as an ordinary string, not a safe one. With `autoescape: true`, markup written in the body is escaped when the capture is output (`{% set s %}<strong>Report</strong>{% endset %}{{ s }}` prints `&lt;strong&gt;Report&lt;/strong&gt;`), and a value interpolated inside the body is escaped there and again on output (`A & B` ends up as `A &amp;amp; B`). Build markup with a macro, or capture only plain text.

`set` creates or updates a binding. Depending on frames and existing bindings, an assignment can update an outer variable while a newly introduced variable stays local. `if`, `for`, macro bodies, blocks, imports, and includes should not all be treated as the same scope. Avoid accumulating or mutating shared state in templates, especially in `asyncAll`; prepare aggregate values upstream. Test capture and filter-block escaping with real input; don't patch double escaping by blindly adding `safe`. See the [scope probes](validation.md#behavior-probes) for patterns worth checking, including multiple targets and names introduced inside a loop.

## Inheritance, composition, and exports

**`layout.njk`**

```njk
<title>{% block title %}Site{% endblock %}</title>
<main>{% block content %}{% endblock %}</main>
```

**`page.njk`**

```njk
{% extends "layout.njk" %}
{% block title %}Reports — {{ super() }}{% endblock %}
{% block content %}
  {% include "report.njk" %}
  {% include "optional-note.njk" ignore missing %}
{% endblock %}
```

- `extends` selects a parent; use it near the top. Put child display output inside blocks. Block names match across inheritance levels; `super()` renders the corresponding parent block. For nested blocks, call `super()` inside the intended override.
- `extends`, `include`, and imports can use a template-name expression. The loader must be able to resolve it. Never use an unchecked user-controlled name. Do not assume Jinja's list-of-fallbacks syntax or explicit include context modifiers work.
- `include` renders another template inline with the current context; use it for partials, not for exporting variables. `ignore missing` handles a missing template, not syntax errors or errors in an existing template.
- `import` and `from` load exported bindings, notably top-level macros and assignments. Leading `_` is for private names. Imports don't see caller locals by default; `with context` requests caller context. `without context` makes the default explicit. Environment globals are distinct from caller locals. Prefer explicit parameters for reusable macros.

```njk
{% import "forms.njk" as forms %}
{{ forms.field("email", "Email") }}
{% from "forms.njk" import field as input %}
{{ input("name", "Name") }}
```

## Macros, caller bodies, and filter blocks

```njk
{% macro field(name, label, type="text") %}
  <label>{{ label }} <input name="{{ name }}" type="{{ type }}"></label>
{% endmacro %}
{{ field("email", "Email address", type="email") }}

{% macro panel(title) %}
  <section><h2>{{ title }}</h2>{{ caller() }}</section>
{% endmacro %}
{% call panel("Notice") %}<p>{{ message }}</p>{% endcall %}
```

Call blocks can declare arguments passed back by the macro. Macros are synchronous template helpers, not safe places to hide asynchronous loaders, filters, or extensions. Macro output is rendered template content; every interpolation inside it still needs the correct escaping for its context. Use simple positional/default parameters; don't assume Jinja's implicit `varargs` or `kwargs` are available.

```njk
{% macro eachRow(rows) %}
  {% for row in rows %}{{ caller(row, loop.index) }}{% endfor %}
{% endmacro %}
{% call(row, number) eachRow(rows) %}
  <p>{{ number }}. {{ row.name }}</p>
{% endcall %}

{% filter replace("  ", " ") %}First  second{% endfilter %}
```

Use one filter per `filter` block. If you need a pipeline, capture the body with `set` and apply an ordinary filter chain to the captured value, testing any change in safe-string behavior.

## Compatibility traps

- Nunjucks is neither Jinja nor a JavaScript expression evaluator. Do not assume Python methods, Jinja slices, `namespace`, `loop.cycle`, `self`, `do`, `with`, `autoescape`, translation tags, scoped/required blocks, JavaScript optional chaining, or arbitrary assignment to object properties. Look for host extensions before diagnosing an unfamiliar tag.
- `installJinjaCompat()` is opt-in and only a partial compatibility layer. Confirm which behaviors the host enabled; don't add it just to make a single expression parse.
- Internal AST names (for example `IfAsync`) and parser quirks are not portable public syntax. Use the documented spelling for normal `if` even if a particular parser accepts an internal tag.
- In YAML, plaintext email, CSS, JavaScript, JSON, Markdown, or code generation, test the actual output format. HTML escaping is not a general-purpose serializer.
