# Matchers, evaluation order, and routing

## Request matcher syntax

If a directive documents `[<matcher>]`, that token normally comes first: `*` (all), `/path` (single inline path), or `@name`. You can often omit `*`; include it when a path-like argument would otherwise become a matcher. `root /srv/www` no longer needs `*` on v2.8+, but `root * /srv/www` is useful when writing for older versions. Define `@name` in the site; outer named matchers can be referenced in nested route scopes. Keep locally defined matchers local. Different matcher types in a set are ANDed; repeated same-type entries have type-specific merging rules.

```caddyfile
@api {
	path /api /api/*
	method GET HEAD
}
respond @api "read-only API"
```

## Standard request matcher inventory

This groups the built-ins, not plugin matchers. Use the [official request matcher grammar](https://caddyserver.com/docs/caddyfile/matchers) for full forms, CEL function signatures, and defaults.

| Matcher | Form and behavior |
| --- | --- |
| [`client_ip`](https://caddyserver.com/docs/caddyfile/matchers#client-ip) | `client_ip <ip-or-cidr...>`; OR across values. Derived address from a trusted proxy or immediate peer otherwise. `private_ranges` is a shortcut, not a default trust policy. |
| [`expression`](https://caddyserver.com/docs/caddyfile/matchers#expression) | `expression <CEL>` or `@name` followed by one quoted CEL token. Boolean `&&`, `\|\|`, `!`, nested parentheses, matcher functions and placeholder expressions. Use one expression per set (enforced in v2.11.8+); combine conditions explicitly. |
| [`file`](https://caddyserver.com/docs/caddyfile/matchers#file) | `file [<candidates...>]`, or `root`, `try_files`, `try_policy`, `split_path` block. Default candidate is `{path}`. `first_exist`, `first_exist_fallback`, `smallest_size`, `largest_size`, `most_recently_modified`; `first_exist_fallback` assumes the last candidate exists. Directory candidates use a trailing slash. A final `=404` style error is supported with `first_exist`. Emits `{file_match.relative}`, `.absolute`, `.type`, `.remainder`. |
| [`header`](https://caddyserver.com/docs/caddyfile/matchers#header) | `header <Field> [<value>]`, `!Field` for absence. `*` can express existence, prefix, suffix or substring depending on placement. Same-field alternatives OR; different fields AND. |
| [`header_regexp`](https://caddyserver.com/docs/caddyfile/matchers#header-regexp) | `header_regexp [<name>] <field> <RE2>`; one pattern per field, different fields AND. |
| [`host`](https://caddyserver.com/docs/caddyfile/matchers#host) | `host <names...>`; OR across hosts. Usually redundant for one named site; useful under a wildcard site. |
| [`method`](https://caddyserver.com/docs/caddyfile/matchers#method) | `method <verbs...>`; OR. Prefer uppercase, especially in CEL and for older releases. |
| [`not`](https://caddyserver.com/docs/caddyfile/matchers#not) | `not <matcher ...>` or `not { ... }`. The block negates the conjunction; repeated one-line `not` entries negate each condition separately and AND their results. |
| [`path`](https://caddyserver.com/docs/caddyfile/matchers#path) | `path <patterns...>`; OR. Exact and case-insensitive by default; supports prefix/suffix/substring/glob forms. See path distinctions below. |
| [`path_regexp`](https://caddyserver.com/docs/caddyfile/matchers#path-regexp) | `path_regexp [<name>] <RE2>`; runs on decoded path, one pattern per set. Use CEL for alternatives that cannot be combined directly. |
| [`protocol`](https://caddyserver.com/docs/caddyfile/matchers#protocol) | `protocol http`, `https`, `grpc`, or a concrete/minimum HTTP version such as `http/2+`. One per set. |
| [`query`](https://caddyserver.com/docs/caddyfile/matchers#query) | `query <key=value...>` or `query ""` for no query params. Keys exact; distinct keys AND, values for same key OR. `key=*` accepts any value for that key. Invalid query strings fail to match. |
| [`remote_ip`](https://caddyserver.com/docs/caddyfile/matchers#remote-ip) | `remote_ip <ip-or-cidr...>`; direct peer or connection address supplied by PROXY protocol. OR across values. |
| [`tls`](https://caddyserver.com/docs/caddyfile/matchers#tls) | `tls` for TLS requests, `tls early_data` for QUIC 0-RTT. v2.11.8+ CEL support includes `tls()`, `tls('complete')`, `tls('early_data')`. This is not the site `tls` directive or a TLS handshake matcher. |
| [`url_pattern`](https://caddyserver.com/docs/caddyfile/matchers#url-pattern) | v2.11.6+. `url_pattern <pattern>` with optional `base_url` and `ignore_case`. Relative patterns match any origin; absolute patterns also match scheme/host/port where applicable. Captures `{http.url_pattern.<component>.<group>}`. Default case-sensitive; one per set. |
| [`vars`](https://caddyserver.com/docs/caddyfile/matchers#vars) | `vars <variable-or-placeholder> <values...>`; OR across values for the selected variable. Match only after the value is produced where applicable. |
| [`vars_regexp`](https://caddyserver.com/docs/caddyfile/matchers#vars-regexp) | `vars_regexp [<name>] <variable-or-placeholder> <RE2>`; one pattern per variable, and the matcher matches as soon as **any** variable's regexp matches (OR across variables, like `vars`). Use the bare variable name (no braces) to match a value set by the `vars` directive — e.g. `vars_regexp user '^admin'` for `vars user admin`; braces (`{user}`) resolve as a placeholder instead. If several conditions must all hold, express the conjunction explicitly in a single `expression` matcher (e.g. `@v expression vars_regexp('user', '^admin') && path('/admin/*')`), since a `vars_regexp` set alone cannot AND its entries on current versions. |

For regular expressions use Go/RE2 syntax, not PCRE. Captures use `{re.<name>.<group>}` (group `0` is the full match) or `{re.<group>}`; unqualified captures can be overwritten. Since v2.8 a named Caddyfile matcher can supply the default regex name; prefer explicit names if multiple regex matchers are involved. In CEL, Caddy preprocesses placeholder braces into function calls; when a matcher function must receive a literal placeholder string, see the required escaping in the matcher docs. Use quoted CEL/backticks or heredocs to avoid accidentally splitting the expression.

| Pattern | Matches | Does not match |
| --- | --- | --- |
| `/api` | `/api` | `/api/`, `/api/items` |
| `/api*` | `/api`, `/api/items`, `/apix` | `/other` |
| `/api/*` | `/api/`, `/api/items` | `/api`, `/apix` |
| `@api path /api /api/*` | exact `/api` and subtree | `/apix` |

`path` matches the path component, not the query. Paths are cleaned and normally decoded; literal escape sequences and `%*` allow matching escaped spans as documented. Compare how Caddy and the upstream interpret routes if auth or access boundaries depend on the path. For `header` and `query`, repeated incoming fields can hold arrays of values; do not interpret match success as proof of a single canonical value.

## Effective handler order

From earliest incoming handler to latest, using current canonical spellings:

```text
tracing → map → vars → fs → root → log_append → log_skip → log_name → log_level
→ header → copy_response_headers → request_body → timeouts → redir
→ method → rewrite → uri → try_files
→ basic_auth → forward_auth → request_header → encode → push → intercept → templates
→ invoke → handle → handle_path → route
→ abort → error → copy_response → respond → metrics → reverse_proxy → php_fastcgi
→ file_server → acme_server
```

`log_level` is v2.11.8+. `copy_response_headers` and `copy_response` only apply in proxy response handling. Deprecated `skip_log` and `basicauth` are separate compatibility names ordered near their replacements. Site/global settings and parse-time directives are not ordinary entries in the chain. Confirm the [reference order](https://caddyserver.com/docs/caddyfile/directives#directive-order) and [pinned adapter source](https://github.com/caddyserver/caddy/blob/v2.11.9/caddyconfig/httpcaddyfile/directives.go) for exact behavior.

- Repeated instances of one directive with comparable single-path matchers normally sort most-specific path first. Ignore trailing `*` for length; exact wins for otherwise identical paths; equally long patterns are ordered alphabetically by the current documented algorithm. Named matcher with only one path can also qualify. Other matchers retain source order and can separate groups of comparable paths. Matcherless instances normally go last. `vars` and `log_level` reverse specificity so specialized settings can take effect last; verify non-path ordering on older versions.
- `handle` and `handle_path` at the same nesting level are mutually exclusive. A matcherless `handle` is the fallback; its contents are normally sorted. `handle_path /prefix/*` also strips `/prefix` and cannot use `@matcher`. If the app expects the prefix or emits absolute links rooted elsewhere, solve the app's base-URL/cookie behavior explicitly.
- `route` preserves its immediate child order; separate `route` blocks are not inherently exclusive. A terminal handler will still prevent later handlers from running. Use `route` for deliberate sequencing or an otherwise unordered plugin, and global `order` only when the change should apply to the whole config. Handlers that wrap a response receive it in reverse chain order.
- `handle_errors [<status...>]` selects on returned Caddy handler errors; can target integers such as `404` and classes such as `5xx`. Error placeholders include `{err.status_code}`, `{err.status_text}`, `{err.message}`, `{err.trace}`, `{err.id}`. Do not expose internal errors publicly. `respond 404` and a normal upstream 404 do not in themselves invoke `handle_errors`. Use fallback after specific error blocks; overlapping specific blocks are source-order sensitive on current versions.

## Response and handshake matchers

HTTP **response** matchers in `reverse_proxy`, `intercept`, or a parent’s own response clause are distinct from `@name` request matchers. Standard response criteria are `status` (including `4xx`/`5xx` classes where documented) and `header`, combined as documented by the parent. Proxy placeholders for intercepted statuses and headers differ from `intercept` placeholders. See [response matchers](https://caddyserver.com/docs/caddyfile/response-matchers) and [proxy](proxy.md). TLS connection-policy matchers run at the handshake, not after HTTP routing; see [TLS](tls.md).
