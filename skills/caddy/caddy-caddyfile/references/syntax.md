# Syntax and composition

## File shape and tokenization

- Place the optional unkeyed `{ ... }` global-options block first, at most once. Use `(snippet)` and `&(named-route)` declarations outside site blocks. Put ordinary directives and request matcher declarations in the site that needs them. Top-level `import` can insert site blocks or other tokens valid at that position. In a normal HTTP config, include at least one site; `tls_automate_names` (v2.11.6+) is an example that permits an otherwise globals-only config.
- An address list introduces a site. With one site, the site's braces are optional; with multiple sites, put each site in braces. Use unique addresses; there is no inheritance or fallback from a more specific matched site to another site.
- A directive starts a line. Arguments are line-oriented and whitespace-delimited. An opening block brace must be whitespace-separated and end the line, and the closing brace goes on its own line. A parent defines which subdirectives it accepts; nesting arbitrary directives is not supported.
- `#` starts a comment at the start of a token, not midway through a token. Double quotes make one token, with `\"` for embedded quotes. Backticks quote a token literally, including embedded double quotes. Quoted tokens may span lines. Quoted literal brace support was fixed in v2.11.6; verify if targeting an older parser. Single quotes are not the general Caddyfile quoting syntax (they can be part of a CEL expression inside a quoted token).
- A heredoc starts with `<<MARKER` and ends with `MARKER`. The indentation of the closing marker is stripped from content, and an extra blank line retains a final newline. Additional arguments such as a response code can follow the closing marker. Use `\<<` to escape the opener.
- In upstream syntax synopses `<arg>` is a metavariable, `[...]` is optional, `|` lists alternatives, and `...` means repetition; those marks are not literal input unless documented otherwise. Syntax is directive-specific; there is no universal subdirective or duration grammar.

```caddyfile
http://localhost:8080 {
	bind 127.0.0.1
	respond <<TEXT
		one token
		across two lines
		TEXT 200
}
```

## Site address selection vs listener selection

The ordinary address is built from an optional `http://` or `https://`, optional host and optional port; at least one component must make the address meaningful. Do not append a path (legacy/deprecated); use a path matcher. A hostname or IP in a site address constrains incoming `Host`. Use the most-specific site, not imagined inheritance. Use IPv6 brackets, for example `http://[::1]:8080`, when an IPv6 literal appears in a site address with a port.

| Site address | Usual interpretation with standard ports |
| --- | --- |
| `example.com` | HTTPS, named Host, public certificate automation if eligible and reachable |
| `localhost` / `localhost:8443` | HTTPS, local CA, even on the custom port |
| `127.0.0.1` | HTTPS for that IP Host; normally a local certificate for loopback |
| `http://example.com` | Explicit HTTP, named Host |
| `:8080` | HTTP, any Host, on port 8080 |
| `:443` / `https://` | HTTPS, any Host; a usable certificate policy is still required |
| `http://` | HTTP on configured HTTP port, any Host |
| `*.example.com` | One wildcard label; not the apex and not a multi-label subdomain |

List multiple equivalent addresses separated by whitespace or commas plus whitespace; a trailing comma also continues the list onto the next line. The global `http_port` and `https_port` affect inference; avoid contradictory explicit scheme/port combinations. Site addresses can use `{$SITE}` but not runtime placeholders. `0.0.0.0` in the site key is not a generic wildcard Host. Use a hostless key for catch-all and `bind` or `default_bind` for interfaces. For durations, prefer explicit units like `250ms`, `30s`, `5m`, `24h` (Caddy also supports `d` in many duration fields). Use sizes like `10MiB` only in fields that accept those units; do not confuse bytes with bits. The listener and upstream dial grammars are context-specific; see [network addresses](https://caddyserver.com/docs/conventions#network-addresses) for `network/address`, TCP/UDP, Unix sockets, IPv6, port ranges, and release/platform-dependent named file-descriptor addresses. For example, `unix//run/service.sock` identifies a filesystem Unix socket in contexts that support it; it is not an ordinary HTTP site URL.

## Reuse and expansion phases

| Mechanism | When and how |
| --- | --- |
| `{$NAME}` or `{$NAME:default}` | Pre-parse text expansion; may produce nothing, part of a token, several tokens, or new lines. Can configure addresses/directive arguments. Keep environment values trusted. |
| `import <snippet-or-file-or-glob> [<args...>]` | Token expansion before directives are interpreted; valid in different contexts, not as an argument on another directive's line. Literal path must exist (empty imported files can warn); an unmatched glob is allowed. A relative path is relative to the file containing the import; final segment `*` skips dotfiles. |
| `{args[n]}`, `{args[:]}`, `{args[:m]}`, `{args[n:]}`, `{args[n:m]}` | Import arguments are zero-based. Scalar form can be embedded in a token. Slices are standalone, unquoted tokens; end index is exclusive. Legacy `{args.N}` is deprecated. |
| `{block}`, `{blocks.key}` | Experimental v2.9+ import block substitution. The first splices the supplied block; the second selectively uses keyed content. Confirm exact syntax and parser fixes on target version. |
| `{env.NAME}`, `{file./absolute/path}`, `{system.*}`, `{time.now.*}` | Global placeholder families; availability and evaluation phase depend on the receiving field. Do not confuse `{file./absolute/path}` with request-path shorthands. Do not expose file-backed secrets in responses/logs. |
| `{path}`, `{header.Name}`, `{vars.name}`, etc. | Runtime values in fields that explicitly support them. HTTP request data is not generally available when configuring a listener or TLS automation. `\{` can escape a placeholder opening. |

```caddyfile
(shared-headers) {
	header X-Content-Type-Options nosniff
	header X-Service {args[0]}
}
http://localhost:8080 {
	bind 127.0.0.1
	import shared-headers docs
	respond "docs"
}
```

Snippets inline tokens at the import site; they are not inheritable virtual hosts. `&(name) { ... }` and `invoke [<matcher>] name` are experimental named routes, useful for sharing provisioned HTTP handlers rather than duplicating them. Use unique names; named routes may invoke other named routes, but do not create cycles. `invoke` does not accept snippet-style arguments. Importing inside a named route is supported from v2.11.6. See [recipes](recipes.md) for samples.

## Standard HTTP placeholder shorthands by family

- Current URI and parts: `{uri}`, `{%uri}`, `{path}`, `{%path}`, `{path.*}`, `{dir}`, `{file}`, `{file.base}`, `{file.ext}`, `{query}`, `{%query}`, `{?query}`, `{query.*}`. For original request data after a rewrite use `{orig_method}`, `{orig_uri}`, `{orig_path}`, `{orig_dir}`, `{orig_file}`, `{orig_query}`, `{orig_?query}`. Distinguish escaped from decoded paths, and `{query}` from `{?query}` (prefixed when present).
- Request metadata: `{scheme}`, `{method}`, `{host}`, `{hostport}`, `{port}`, `{labels.*}`, `{header.*}`, `{cookie.*}`. Placeholders may consume values controlled by the client; do not use them unvalidated as authority, upstream, secret path, or redirect target.
- Peer vs client: `{remote}`, `{remote_host}`, `{remote_port}`, `{client_ip}`. The latter depends on known proxy trust when behind a proxy.
- HTTP TLS metadata: `{tls_version}`, `{tls_cipher}`, `{tls_client_subject}`, `{tls_client_issuer}`, `{tls_client_serial}`, `{tls_client_fingerprint}`, `{tls_client_certificate_pem}`, `{tls_client_certificate_der_base64}`. Do not expose identity/certificate material unnecessarily.
- Produced by processing: `{vars.*}`, `{re.*}`, `{file_match.*}`, `{err.*}`, `{rp.*}`, `{resp.*}`, `{upstream_hostport}`. Authenticated identity can be read through `{http.auth.user.id}` where supported and after successful authentication. Namespaces and availability depend on the producing handler/matcher and phase; do not use captured values before the match.

Canonical references: [concepts and full shorthand mappings](https://caddyserver.com/docs/caddyfile/concepts), [conventions and global placeholders](https://caddyserver.com/docs/conventions), [`import`](https://caddyserver.com/docs/caddyfile/directives/import), [`invoke`](https://caddyserver.com/docs/caddyfile/directives/invoke), [`bind`](https://caddyserver.com/docs/caddyfile/directives/bind), [v2.11.6 release](https://github.com/caddyserver/caddy/releases/tag/v2.11.6).
