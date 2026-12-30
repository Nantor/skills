# Global options and listener settings

The unkeyed global block is optional and, if present, is first. These settings configure the adapter, application defaults, or actual server/listener objects. Do not confuse site-level directives with identically named global options. Inventory follows the [global options reference](https://caddyserver.com/docs/caddyfile/options), supplemented by the [v2.11.9 adapter registration source](https://github.com/caddyserver/caddy/blob/v2.11.9/caddyconfig/httpcaddyfile/options.go) where noted. Module parameters follow the loaded module's parser, not a universal syntax.

## General, admin, and server lifecycle

| Global option | Parameters and purpose |
| --- | --- |
| `debug` | Sets the default runtime logger to DEBUG; use only as needed. |
| `http_port`, `https_port` | `<port>`; internal HTTP and HTTPS port mapping/defaults, typically 80/443. It does not change standard public ACME reachability requirements. |
| `default_bind` | `<hosts...>`; default bind interfaces for sites without an explicit `bind`. The v2.11 adapter also supports a `protocols` sub-block option; verify listener-specific behavior on your release. Inspect generated and runtime listeners, especially the automatic HTTP redirect listener. |
| `order` | `<directive> first`, `last`, `before <directive>`, or `after <directive>`. Global override of handler sort order. |
| `storage` | `<module> [<args...>]` with module-specific options. Default `file_system`; `storage file_system /path/to/data` overrides location. Persist and protect certificate/key data. |
| `storage_clean_interval` | `<duration>` (stock default `24h`); `off` is also accepted in supported versions. |
| `storage_check` | `off` disables pre-ACME storage check; source-verified option, not in all docs. Do not use it to mask certificate storage problems. |
| `admin` | `<address>` or `off`, with `origins <origins...>` and `enforce_origin` for address mode. Defaults to `localhost:2019` unless `CADDY_ADMIN` overrides it; explicit config wins. Use loopback or a permissioned Unix socket in a directory owned by the service. Origin checks are not authentication. `off` disables the API, including CLI/API reload. |
| `persist_config` | `off` disables autosave of active JSON. Separate from certificate storage and site files. |
| `log` | `[<name>]` with `output`, `format`, `level`, `include`, `exclude`; configures process/named loggers. Separate from site access logging. See [observability](observability.md). |
| `grace_period` | `<duration>` for draining HTTP servers during stop/reconfiguration. |
| `shutdown_delay` | `<duration>` before drain begins. `{http.shutting_down}` and `{http.time_until_shutdown}` let health-check endpoints signal graceful removal before retirement. |
| `metrics` | Collection toggle with optional `per_host`, `observe_catchall_hosts`, `otlp`; do not nest inside `servers`. See [observability](observability.md). |

## TLS and certificate defaults

| Global option | Parameters and purpose |
| --- | --- |
| `auto_https` | `off`, `disable_redirects`, `disable_certs`, `ignore_loaded_certs`; **not** a selector for plain HTTP. |
| `tls_automate_names` | `<names...>`; cert automation without HTTP routes (v2.11.6+). Can repeat; overrides general automation-off for these explicit names. |
| `email` | `<address>`; ACME contact default. |
| `default_sni` | `<name>` if client sent no SNI in ClientHello. |
| `fallback_sni` | `<name>` when original SNI does not find a cached cert; experimental and topology-specific. |
| `local_certs` | Use Caddy's internal CA by default, including public-looking names. |
| `skip_install_trust` | Do not attempt to install Caddy's local root into trust stores. Does not disable issuance. |
| `acme_ca` | `<directory_url>`; alternate ACME directory, e.g. staging for tests. |
| `acme_ca_root` | `<PEM_file>`; trust root for connecting to the ACME endpoint, not mTLS client trust. |
| `acme_eab` | `key_id` and `mac_key` in a dedicated block; treat both as operator-supplied config and protect the MAC key. |
| `acme_dns` | `<provider> [<args...>]` or module-specific block. Requires a compiled provider. Some builds support bare `acme_dns` using global `dns`—verify target. |
| `dns` | Default DNS provider module and options for applicable DNS contexts. v2.10+. |
| `tls_resolvers` | `<resolvers...>` for TLS DNS operations; more-specific resolvers win. v2.11.2+. |
| `ech` | `<public_names...>` with optional `dns` provider block/args. v2.10+; provider and compatible client/DNS setup required. |
| `on_demand_tls` | `ask <endpoint>` or `permission <module> [<options...>]`; restricts issuance, does not enable it. Remove legacy `interval`/`burst` throttles on current Caddy. |
| `key_type` | `ed25519`, `p256`, `p384`, `rsa2048`, or `rsa4096`. Use defaults unless constrained by policy. |
| `cert_issuer` | `<module> [<args...>]`; can repeat, tried in order. Module options belong in its own segment. |
| `renew_interval` | `<duration>` between certificate maintenance scans. |
| `cert_lifetime` | `<duration>` requested for ACME certificates, experimental and CA-dependent. |
| `ocsp_interval` | `<duration>` for OCSP staple checks. |
| `ocsp_stapling` | `off` disables stapling. |
| `renewal_window_ratio` | `<ratio>` of lifetime remaining, with CA ARI behavior as applicable. |
| `preferred_chains` | `smallest`, or `root_common_name` / `any_common_name` inside a block; issuer configuration may override. |

## `servers [<listener_address>]` subtree

The optional key is a **real listener address**, not a Host. Use `servers :443` only if the listener is actually `:443`; `bind` can change it to `127.0.0.1:443` or similar. Unkeyed settings apply to remaining servers. Automatic HTTPS can create an HTTP listener after adaptation; if you need the port-80 server to pick up `servers` settings, explicitly declare an HTTP site and check runtime sockets. Do not assume adapter output shows every runtime listener.

| Suboption | Grammar or meaning |
| --- | --- |
| `name` | `<name>`; useful in metrics/logs. |
| `listener_wrappers` | Nested modules, applied in declaration order. Stock options include `tls` (placement marker), `http_redirect` (redirect cleartext received on a TLS port), `proxy_protocol` (restrict trusted peers). If needed, place `http_redirect` or `proxy_protocol` before `tls` according to topology. PROXY parser options: `timeout`, `allow`, `deny`, `fallback_policy`. The documented policies are `ignore`, `use`, `reject`, `require`, and `skip`; verify exact behavior in the target release and restrict trusted peers. |
| `timeouts` | `read_header <duration>`, `read_body <duration>`, `read_body_idle <duration> [<min_rate>]`, `write <duration>`, `write_idle <duration> [<min_rate>]`, `write_max_chunk <size>`, `idle <duration>`. Whole-transfer timeouts differ from inactivity limits; optional idle min rates are bytes/sec. In current v2.11, route `timeouts` can override matching idle settings. Test long uploads and streaming. |
| `keepalive_interval`, `keepalive_idle`, `keepalive_count` | TCP keepalive probe interval, time before probing, and number of probes. Distinct from HTTP connection idle timeout and upstream keepalive. |
| `0rtt` | `off` disables QUIC early data. Evaluate replay risk for non-idempotent routes and consider the relevant TLS matcher behavior. |
| `trusted_proxies` | `<IP-source-module> [<args...>]`; stock `static <CIDRs...>`. None trusted by default. Trust only the actual proxies. |
| `trusted_proxies_strict` | Right-to-left parsing of forwarding chain; suitable for proxies that append their hop. v2.8+. |
| `trusted_proxies_unix` | Trust Unix socket connections; ensure socket access is restricted. |
| `client_ip_headers` | `<headers...>` in lookup priority; default `X-Forwarded-For`. Applies with proxy trust. |
| `trace` | DEBUG handler-level tracing, experimental. May log configuration details; not for routine production use. |
| `max_header_size` | `<size>`; stock v2.11.6+ default `16KiB`. Oversized headers produce 431. |
| `enable_full_duplex` | Experimental simultaneous body reading and response writing for HTTP/1; test client compatibility. |
| `expected_underscore_headers`, `expected_dot_headers` | Experimental tightly scoped exceptions for required incoming header names; use only if necessary. Consider CGI/FastCGI aliasing and reject ambiguous identity inputs. |
| `log_credentials` | Turns off built-in access log redaction of credential-bearing headers. Avoid. |
| `protocols` | Space-separated `h1`, `h2`, `h2c`, `h3`; current ordinary default `h1 h2 h3`. HTTP/3 needs UDP reachability as well. Only enable cleartext HTTP/2 when required. |
| `strict_sni_host` | `[on\|insecure_off]`; when enabled checks that HTTP Host corresponds to handshake SNI (421 on mismatch). Automatically enabled with mTLS; leave it enabled there. |

## Filesystems, PKI, and events

- `filesystem <name> <module> { ... }` defines a named filesystem; `fs <name>` uses it for site requests, while `file_server { fs ... }` uses a handler-specific filesystem module. Stock builds do not include general alternate filesystem modules; `xcaddy --embed` is a custom build path, not default behavior.
- `pki { ca [<id>] { ... } }` configures authorities (`local` if no id). CA fields: `name`, `root_cn`, `intermediate_cn`, `intermediate_lifetime`, `maintenance_interval`, `renewal_window_ratio`; `root` and `intermediate` include `format`, `cert`, `key`. The default format is PEM files. For a custom intermediate signed by an offline root, use the exact release parser/docs and provision-validate, rather than assuming the Caddyfile permits an absent `root key` path. Keep the real root key offline when appropriate.
- `events { on <event> <handler> [<args...>] }` registers module-specific callbacks. Discover event names and payload in the emitting module. Stock event emission does not imply an installed handler; for example `exec` comes from a plugin. Review callbacks for side effects and avoid incorporating untrusted data into command strings.

Also see [automatic HTTPS](https://caddyserver.com/docs/automatic-https), [admin API](https://caddyserver.com/docs/api), [network and duration conventions](https://caddyserver.com/docs/conventions), and [release notes](https://github.com/caddyserver/caddy/releases).
