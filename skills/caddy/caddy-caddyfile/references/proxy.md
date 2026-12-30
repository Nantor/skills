# Reverse proxy, response handling, and FastCGI

## Upstream address and trust design

`reverse_proxy [<matcher>] [<upstreams...>]` accepts inline upstreams, a `to` subdirective, or `dynamic`. For ordinary HTTP upstreams use explicit service names/ports; choose `https://` for TLS, or `h2c://` only for a cleartext HTTP/2 upstream when required. Use documented Caddy network addresses for Unix sockets. URLs used as static upstreams cannot contain path, query or fragment; express URI changes separately. Schemes imply a shared transport for that proxy; split proxies if transport settings differ. In containers `localhost` refers to that container, not automatically a peer or its host. A static dial address with a placeholder (no URL scheme, port required) is not independently balanced/tracked per resolved backend; never allow arbitrary client input to select a destination.

`header_up` and `header_down` mutate the request sent to the upstream and the response coming from it. Caddy normally manages `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Forwarded-Host`; do not manually pass untrusted forwarding inputs. When behind a known proxy, configure server `trusted_proxies`, `trusted_proxies_strict` and `client_ip_headers` as appropriate. In v2.11+, an HTTPS upstream normally gets a rewritten Host, and the original Host is available via `X-Forwarded-Host`. Older releases may need `header_up Host {upstream_hostport}`. HTTP Host and TLS SNI are separate; when dialing by IP while the TLS cert names a DNS name, configure `tls_server_name` and the correct trust pool, plus the upstream HTTP Host if the application requires it. Do not disable cert verification to make an origin work. Forward original public scheme and Host correctly so the application can build redirects and cookies.

Proxy-level `method` and `rewrite` operate on a clone; changes are scoped to the proxy. Use external `rewrite` / `uri` when later handling should see the modified request. `handle` preserves a path prefix, `handle_path` strips it. `/api/*` does not include `/api`.

## Subdirective inventory by family

| Family | Options in the current reference |
| --- | --- |
| Upstream selection | `to <upstreams...>`, `dynamic <module> ...` |
| Load balancing | `lb_policy <policy> ...`, `lb_retries <count>`, `lb_try_duration <duration>`, `lb_try_interval <duration>`, `lb_retry_match` |
| Active health | `health_uri`, `health_upstream`, `health_port`, `health_interval`, `health_passes`, `health_fails`, `health_timeout`, `health_method`, `health_status`, `health_request_body`, `health_body`, `health_follow_redirects`, `health_headers` |
| Passive health | `fail_duration`, `max_fails`, `unhealthy_status`, `unhealthy_latency`, `unhealthy_request_count` |
| Streaming/buffering | `flush_interval`, `request_buffers`, `response_buffers`, `stream_timeout`, `stream_close_delay`, `proxy_status_name` (current v2.11 patch releases). Verify release-specific buffer options against the pinned parser. |
| Request customization | `trusted_proxies`, `header_up`, `header_down`, `method`, `rewrite`, `transport <module>` |
| Response customization | Named response matchers, `replace_status`, `handle_response`, context-only `copy_response`, `copy_response_headers` |

Stock load-balancing policies: `random` (default), `random_choose`, `first`, `round_robin`, `weighted_round_robin`, `least_conn`, `ip_hash`, `client_ip_hash`, `uri_hash`, `query`, `header`, `cookie`. Several have selectors or fallback sub-blocks; look up actual argument order and constraints. Retries are disabled by default. When enabled, configure bounded retry windows and avoid replaying non-idempotent requests without explicit application support. After a connection succeeds, the default retry matcher is GET only. `lb_retry_match` accepts request matcher syntax without `@name`; multiple occurrences are alternatives. Current releases also evaluate expressions referring to upstream response placeholders against the received response (v2.11.3+ with later fixes). Distinguish failed connects from errors after a request may have reached the upstream.

Active checks can use `health_uri` or `health_port` for static upstreams. Positive `fail_duration` enables passive health tracking. Targets must respond as expected to the configured Host, method, status and endpoint. Do not blindly retry a backend’s normal application errors or use health probes that mutate state. WebSocket proxying normally works with standard configuration. For gRPC, verify HTTP/2 on the relevant leg; plaintext upstream gRPC normally needs an explicit h2c transport, whereas HTTPS uses negotiated HTTP/2. Review streaming timeouts and buffering for SSE/long polling; do not set buffering indiscriminately. v2.11.7+ supports `Incremental: ?1`; a conflicting buffer configuration can yield 501 with optional `Proxy-Status`. Reloads can close upgraded connections; `stream_close_delay` can ease reconnect bursts.

## Transport modules

- `transport http`: options include `read_buffer`, `write_buffer`, `max_response_header`, `dial_timeout`, `dial_fallback_delay`, `response_header_timeout`, `expect_continue_timeout`, `read_timeout`, `write_timeout`, `resolvers`, `proxy_protocol`, `tls`, `tls_client_auth`, `tls_trust_pool`, `tls_server_name`, `tls_timeout`, `tls_curves`, `tls_renegotiation`, `tls_except_ports`, `tls_insecure_skip_verify`, `keepalive`, `keepalive_interval`, `keepalive_idle_conns`, `keepalive_idle_conns_per_host`, `max_conns_per_host`, `versions`, `compression`, and `network_proxy`. Confirm legacy and newly added options in the [HTTP transport section](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#the-http-transport). `network_proxy none` and `network_proxy url <url>` are distinct from constructing a public forward proxy. If using PROXY protocol outbound, coordinate with the upstream. The TLS bypass knob is not a production solution.
- `transport fastcgi`: `root`, `split`, `env`, `resolve_root_symlink`, `dial_timeout`, `read_timeout`, `write_timeout`, `capture_stderr`. Separate application and Caddy paths when files are mounted at different locations. `php_fastcgi` is normally the easier choice for PHP sites.
- Installed plugins may implement other transports. A JSON module ID by itself does not prove Caddyfile support. Use [operations](operations.md) before proposing one.

## Built-in dynamic upstreams

| Module | Options |
| --- | --- |
| `dynamic srv [<full_name>]` | `service`, `proto`, `name`, `refresh`, `resolvers`, `dial_timeout`, `dial_fallback_delay` |
| `dynamic a [<name> <port>]` | `name`, `port`, `refresh`, `resolvers`, `dial_timeout`, `dial_fallback_delay`, `versions ipv4 ipv6` |
| `dynamic multi` | Nested dynamic sources, e.g. `a` and `srv`; append their results. |

The proxy asks dynamic sources on proxy-loop iterations, including retries. DNS results can be cached. Dynamic results are preferred; configured static fallback is relevant when dynamic lookup fails, not a general guarantee that any unhealthy result activates fallback. Active health checks do not run for dynamic upstreams; passive tracking and balancing favor stable target identities. Check the release's exact error/empty-result handling and test discovery/outage behavior before rollout.

## Distinguish response-status handling from handler errors

A valid upstream 503 response is not necessarily a Caddy handler error. Use the mechanism that matches the failure type:

- `reverse_proxy` can define a response matcher `@name status 5xx`, with optional `header` criteria. `replace_status [@name] <code>` changes status. A matching `handle_response [@name] { ... }` runs a handler route; deliberately produce a replacement or forward the original. If it writes neither, handling continues with handlers ordered after the proxy, rather than automatically forwarding the original upstream body. Within the route, `copy_response [<matcher>] [<status>]` writes the upstream response; `copy_response_headers [<matcher>] { include ... }` or its `exclude` variant copies selected headers without copying the body. These two directives are not valid at site level. Use `{rp.status_code}`, `{rp.status_text}` and `{rp.header.<field>}` where documented. Do not blindly copy a body-specific `Content-Length` into a different response.
- `intercept` can wrap other response producers, including `file_server`/plugins. It also supports named `status`/`header` criteria, `replace_status`, and `handle_response`. If no replacement body is written, the original body is forwarded as documented. Its placeholders start `{resp.status_code}`, `{resp.header.<field>}`. See the parent’s reference for execution/timing and first-match behavior.
- `handle_errors` handles returned handler errors, such as a connection failure that the proxy raises, or explicit `error`. It is not a normal upstream-status interceptor. Use a restrained error page and avoid exposing backend exception details.

## Auth gateways and PHP

- `forward_auth [<matcher>] <upstream>`: `uri <verification_uri>`, `copy_headers Field [Before>After ...]`, plus `reverse_proxy` subdirectives. It sends a GET clone and forwards original method/URI to the verifier via `X-Forwarded-Method` and `X-Forwarded-Uri`. On 2xx it can copy selected auth response headers and continue handling; otherwise the auth response goes back to the client. Keep the app unreachable without that ingress if it trusts the identity headers. Use a patched target version and test that identity is sourced only from the verifier. Keep auth in the actual protected branch, before the app proxy; consider rewrites that run earlier by default.
- `php_fastcgi [<matcher>] <upstream>`: `root`, `split`, `index`, `try_files`, `env`, `resolve_root_symlink`, `capture_stderr`, `dial_timeout`, `read_timeout`, and `write_timeout`, plus the proxy options. The shortcut expands to directory canonicalization, file selection and FastCGI proxying. Common default candidates are `{path} {path}/index.php index.php`; fallback and directory matching changed in v2.11 patches. Usually pair with a public web `root` and `file_server` for assets; do not expose the project/secret root or route PHP source to static serving. Confirm mounted paths and service UID, and check intended trailing-slash, static and PHP routes.

Canonical sources: [reverse proxy, module options and placeholders](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), [forward auth](https://caddyserver.com/docs/caddyfile/directives/forward_auth), [PHP](https://caddyserver.com/docs/caddyfile/directives/php_fastcgi), [intercept](https://caddyserver.com/docs/caddyfile/directives/intercept), [response matchers](https://caddyserver.com/docs/caddyfile/response-matchers), [release notes](https://github.com/caddyserver/caddy/releases).
