# Stock filters, tests, and globals

This catalogue targets the stock Nunjucks 3.2.x environment without host registrations or compatibility mode. Use the installed engine as the authority on names: `node scripts/verify.cjs --inventory` lists its filters, tests, globals, and shared-function aliases. Within 3.2.x the stock names differ in one place: the `select` and `reject` filters exist from 3.2.2 onward. See [validation](validation.md) for version pinning and inventory comparison.

## Filters

In this table, arguments are positional and **exclude the piped value**. A question mark means optional. Use underscores or keyword arguments only if the target filter specifically supports them. JavaScript coercion, `SafeString` propagation, and treatment of `null` can differ by filter.

### Text, formatting, markup, and URLs

| Name | Arguments | What it does |
| --- | --- | --- |
| `capitalize` | — | Uppercases the first character and lowercases the rest. |
| `center` | `width?` | Pads with spaces to center text in the target width. |
| `dump` | `spaces?` | JSON serialization for inspection, optionally indented. HTML autoescaping still matters; not a `<script>` serializer. |
| `escape`, `e` | — | HTML-escapes unmarked values; respects values already marked safe. |
| `forceescape` | — | HTML-escapes even a value already marked safe; can double-escape entities. |
| `indent` | `width?`, `indentFirst?` | Indents lines with spaces, optionally including the first line. |
| `lower` | — | Converts text to lowercase. |
| `nl2br` | — | Converts line breaks to HTML breaks. Test how it escapes text in the actual environment. |
| `replace` | `old`, `replacement`, `maxCount?` | Replaces text; `old` can be an `r/…/flags` literal. Regex flags determine matching behavior for regex replacements. Don't assume the string count applies equally to regex input. |
| `safe` | — | Marks text safe for HTML autoescape. Does not validate, escape, or sanitize. |
| `string` | — | Converts a value to text. Not a structured serializer. |
| `striptags` | `preserveLinebreaks?` | Removes markup-like tags and normalizes whitespace. Not a sanitizer. |
| `title` | — | Capitalizes words. Not locale-sensitive title casing. |
| `trim` | — | Removes surrounding whitespace. |
| `truncate` | `length?`, `killWords?`, `end?` | Shortens text and adds a suffix (normally `...`); `killWords` permits breaking a word. Verify final length for exact layouts. |
| `upper` | — | Converts text to uppercase. |
| `urlencode` | — | Percent-encodes a string or encodes object/pair data as a query string. Not a safe-URL or scheme validator. |
| `urlize` | `trimUrlLimit?`, `nofollow?` | Recognizes URL/email-like text and builds links. Check how it renders with autoescape and do not pass untrusted output through `safe` to make links display. |
| `wordcount` | — | Counts words using the runtime's tokenization, not language-aware segmentation. |

```njk
{{ displayName | trim | upper }}
{{ "foo foo" | replace(r/foo/g, "bar") }}
{{ {q: search, page: 2} | urlencode }}
```

### Sequences and objects

| Name | Arguments | What it does |
| --- | --- | --- |
| `batch` | `size`, `fillWith?` | Groups consecutive items into fixed-size batches; optionally pads the final batch. Use a positive size. |
| `dictsort` | `caseSensitive?`, `by?` | Returns sorted key/value pairs; use `"key"` or `"value"` for `by`. |
| `first` | — | Gets the first item of a sequence. Guard empty input. |
| `groupby` | `attribute` | Groups records into an object keyed by the selected attribute. Use `for key, records in …`. Check missing attributes and nested paths. |
| `join` | `delimiter?`, `attribute?` | Joins items, optionally selecting an attribute from each. Pass the desired delimiter explicitly, including an empty one when joining without separators. |
| `last` | — | Gets the last item of a sequence. Guard empty input. |
| `length` | — | Counts items, characters, or object keys as appropriate. Probe on Map/Set or custom objects if relevant. |
| `list` | — | Converts strings and sequences to a list; ordinary objects yield entries with `key` and `value` fields. |
| `random` | — | Selects a random item; use fixed data in snapshots. |
| `reject` | `testName?`, `testArgument?` | Keeps items that fail the named test (default: `truthy`). Requires 3.2.2+. |
| `rejectattr` | `attribute` | Keeps items whose named attribute is falsy. Do not rely on Jinja-style additional test arguments. |
| `reverse` | — | Returns a string or sequence in reverse order. |
| `select` | `testName?`, `testArgument?` | Keeps items that pass the named test (default: `truthy`). Requires 3.2.2+. |
| `selectattr` | `attribute` | Keeps items whose named attribute is truthy. Do not rely on Jinja-style additional test arguments. |
| `slice` | `slices`, `fillWith?` | Distributes items into the requested number of groups, optionally padding. This is not array/substring slicing. Use a positive count. |
| `sort` | `reverse?`, `caseSensitive?`, `attribute?` | Sorts a list, optionally by an attribute. Probe mixed types and missing members instead of assuming locale ordering. |

```njk
{{ [1, 2, 3, 4] | select("even") | join(", ") }}
{{ users | selectattr("active") | sort(false, false, "name") | join(", ", "name") }}
{% for group, people in users | groupby("team") %}
  {{ group }}: {{ people | length }}
{% endfor %}
```

### Numbers and defaults

| Name | Arguments | What it does |
| --- | --- | --- |
| `abs` | — | Absolute value. |
| `default`, `d` | `fallback`, `boolean?` | Replaces `undefined` by default. Pass `true` to replace falsy values as well, including `0`, `false`, empty string, and `none`. |
| `float` | `fallback?` | Parses a floating-point number; uses the fallback for invalid input. Not a validator for a full numeric string. |
| `int` | `fallback?`, `base?` | Parses an integer; supply the fallback and radix explicitly if the defaults are not desired. Not full-input validation. |
| `round` | `precision?`, `method?` | Rounds at the specified decimal precision; recognized methods include `"common"`, `"ceil"`, and `"floor"`. |
| `sum` | `attribute?`, `start?` | Sums values or the selected attribute, optionally starting from an offset. Pass actual numeric data to avoid JS coercion surprises. |

```njk
{{ nickname | default("Guest") }}
{{ nickname | default("Guest", true) }}
{{ "ff" | int(0, 16) }}
{{ amounts | sum }}
```

## Tests

Use `expression is name` or `expression is name(argument)`. Negate with `is not`. Filters such as `select` and `reject`, and `env.getTest()`, look a test up by its registered name; the table lists those names.

| Test | Meaning |
| --- | --- |
| `callable` | Value is a function. |
| `defined`, `undefined` | Distinguishes `undefined` from present values. |
| `null` | Matches `null` exactly, not a missing value. In an `is` expression it can also be written `none`; see the note below. |
| `divisibleby(n)` | Number is divisible by `n`. |
| `even`, `odd` | Number is even or odd. Use numbers and probe negative/mixed values if needed. |
| `equalto(x)`, `eq(x)`, `sameas(x)` | Strict equality. |
| `ne(x)` | Inequality. |
| `ge(x)`, `le(x)` | Greater/less than or equal. |
| `greaterthan(x)`, `gt(x)` | Greater than. |
| `lessthan(x)`, `lt(x)` | Less than. |
| `truthy`, `falsy` | Boolean classification using JS-like truthiness. |
| `iterable` | Recognizes iterable values. Don't infer `for` behavior for special objects just from this test. |
| `mapping` | Recognizes mapping-like values; probe custom classes, arrays, and Map if a type distinction matters. |
| `number`, `string` | Type checks, not coercions. Test wrapped values and safe strings when the distinction matters. |
| `escaped` | Value is marked safe for autoescaping (a `SafeString`, such as the result of `safe` or `escape`). It does not inspect the text itself. |
| `lower`, `upper` | Case-sensitive text checks. Use on strings. |

```njk
{% if value is defined and value is not none %}{{ value }}{% endif %}
{% if count is divisibleby(5) %}Milestone{% endif %}
{% if flag is sameas(false) %}Explicitly disabled{% endif %}
{{ values | reject("null") | join(", ") }}
```

`none` is template syntax, not a registered test. In an `is` expression, `none` and `null` are both parsed as the null literal, which the compiler turns into a lookup of the `null` test, so `value is none` and `value is not none` work. Wherever a test is named by a string, use `null`: `select("null")`, `reject("null")`, and `env.getTest("null")` work, while `select("none")` throws `test not found: none`.

## Globals and special names

| Global | Use |
| --- | --- |
| `range(stop)` / `range(start, stop, step?)` | Generates numbers up to, but not including, `stop`. Pass a nonzero step for an explicit increment or descending sequence. |
| `cycler(...values)` | Creates a stateful helper with `.next()`, `.reset()`, and `.current`. Create it once per cycle; avoid side effects in parallel loops. |
| `joiner(separator?)` | Creates a stateful function that emits nothing on its first call and a separator on later calls. The default separator is a comma; pass the one you want explicitly. |

```njk
{% for i in range(0, 6, 2) %}{{ i }} {% endfor %}
{% set stripe = cycler("odd", "even") %}
{% for user in users %}<li class="{{ stripe.next() }}">{{ user.name }}</li>{% endfor %}
{% set comma = joiner(", ") %}
{% for user in users %}{{ comma() }}{{ user.name }}{% endfor %}
```

`loop` in iteration, `super()` inside an overridden block, and `caller()` for call blocks are special scoped names, not independently registered stock globals.

## Verify portability before substituting Jinja features

Do not assume Python/Jinja filters like `map`, `unique`, `tojson`, `items`, `attr`, `pprint`, or `xmlattr`; Jinja-style types such as `integer` or `sequence`; or globals like `namespace` or `dict`. A host may add them, and similar names can have different signatures. Inspect the installed environment and test actual calls; see [JavaScript integration](javascript.md#register-filters-tests-and-globals) for custom registration.
