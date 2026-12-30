# Logging, metrics, and tracing

## Access and process logs are distinct

- Site `log [<name>]` enables access logs. Suboptions: `hostnames <names...>`, `no_hostname`, `output`, `format`, `level`, and `sampling { interval ...; first ...; thereafter ... }` (write on separate lines in a Caddyfile). `hostnames` replaces implicit site mapping; `no_hostname` is useful with `log_name` routing. The level is a threshold. Access entries normally emit INFO except 5xx responses, normally ERROR.
- Global `log [<name>]` configures Caddy runtime/named loggers; `include` and `exclude` filter namespaces. For named access streams, the namespace is `http.log.access.<name>`; `log_name` must point to an available logger. `debug` changes the default runtime logger; it does not by itself enable site request logs.
- `log_append [<matcher>] <key> <value>` adds per-request data. Prefix the key with `<` to capture early where supported, so response fields may not be available; avoid body logging outside tightly scoped, explicitly authorized debugging. `log_skip [<matcher>]` excludes matched requests. `log_name [<matcher>] <names...>` selects alternative logger(s). `log_level [<matcher>] DEBUG|INFO|WARN|ERROR` (v2.11.8+) overrides emitted level, still subject to minimum logger level and `log_skip`.

## Output, encoding, and filtering

- Stock writer forms include `output stderr`, `stdout`, `discard`, `file <path>`, and `net <address>`. The network writer has `dial_timeout` and `soft_start`; consider availability, transport privacy, and blocking behavior.
- File output options include `mode`, `dir_mode` (verify version), `roll_disabled`, `roll_size`, `roll_interval`, `roll_minutes`, `roll_at`, `roll_compression` (v2.11.2+), version-dependent legacy `roll_uncompressed`/`roll_gzip`, `roll_local_time`, `roll_keep`, `roll_keep_for`, and `backup_time_format`. Size and time rotation can both apply; both retention limits interact. Do not assume file-writer options for the same filename change under a graceful reload; plan how they'll take effect. Ensure runtime UID can write the directory and restrict access.
- Encoders include `json`, `console`, `filter`, and `append` (plus release/build-specific wrappers such as journald). Common keys: `message_key`, `level_key`, `time_key`, `name_key`, `caller_key`, `stacktrace_key`, `line_ending`, `time_format`, `time_local`, `duration_format`, `level_format`. `format append` adds static or global-placeholder data to every entry, unlike the per-request `log_append`.
- `format filter` supports nested field paths like `request>uri`. Use `wrap` for underlying encoder, and specify rules directly or in `fields`. Built-in filter families: `delete`, `rename`, `replace`, `ip_mask`, `query`, `cookie`, `set_cookie`, `regexp`, `hash`. Prefer removal over reversible or weakly anonymized representations for secrets. Set-cookie filtering is release-sensitive (v2.11.6+). Fundamental logger fields have filtering limitations; see the [log reference](https://caddyserver.com/docs/caddyfile/directives/log#filter).
- By default access logs redact `Authorization`, `Proxy-Authorization`, `Cookie`, and `Set-Cookie`. Do not enable `log_credentials` as routine advice. Query strings, custom headers, client IPs, debug traces, and before/after config dumps may still be sensitive. Avoid posting full logs or environment dumps; use redacted, relevant entries.

```caddyfile
log {
	output stdout
	format filter {
		request>uri query {
			delete token
		}
		request>remote_ip ip_mask 24 48
		wrap json
	}
}
```

## Metrics and tracing

- Enable collection with global `metrics`; site `metrics [<matcher>]` exposes an HTTP Prometheus scrape handler (`disable_openmetrics` where supported). An admin endpoint can also expose telemetry; never publish admin access just to scrape it. Use a private/bound listener or deliberate authorization and test unintended access.
- Global `per_host` affects cardinality. `observe_catchall_hosts` may permit unbounded series on arbitrary hosts; prefer configured hostnames. `otlp` (v2.11.3+) exports metrics using the standard `OTEL_*` environment variables and a trusted collector.
- `tracing` configures OpenTelemetry spans; use W3C trace context as appropriate and configure the exporter outside the Caddyfile where documented. Read the directive's current syntax for `span` and attribute customization (`span_attributes` where available). `servers { trace }` is DEBUG-level handler diagnostics, not OpenTelemetry tracing, and may expose config details.

Canonical sources: [log directive](https://caddyserver.com/docs/caddyfile/directives/log), [global options](https://caddyserver.com/docs/caddyfile/options), [logging overview](https://caddyserver.com/docs/logging), [metrics guide](https://caddyserver.com/docs/metrics), [metrics directive](https://caddyserver.com/docs/caddyfile/directives/metrics), [tracing directive](https://caddyserver.com/docs/caddyfile/directives/tracing), [release notes](https://github.com/caddyserver/caddy/releases).
