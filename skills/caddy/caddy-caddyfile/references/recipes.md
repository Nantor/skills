# Recipes and verification cases

The files under `assets/` are separate examples, **not** one config to import wholesale. Run only one at a time in a test environment. Sample listeners are deliberately loopback-bound. Use the skill directory as the working directory for examples using `./assets/site`. Proxy/FCGI examples require your own test upstreams for runtime behavior. The assets were reviewed and packaged without executing Caddy here; use your own stock or target-matching binary to check them.

| Recipe | What to exercise |
| --- | --- |
| [01 · Hello](../assets/01-hello.caddyfile) | GET `http://127.0.0.1:8080/`: 200 with fixed body. |
| [02 · Static files](../assets/02-static.caddyfile) | `/` serves fixture; `/missing.txt` is 404; no directory listing by default, header policy and compression intentional. The fixture body exceeds `encode`'s default 512-byte minimum, so a request with `Accept-Encoding: gzip`/`zstd` returns a `Content-Encoding` header and a compressed body. |
| [03 · SPA and API](../assets/03-spa-and-api.caddyfile) | Both `/api` and `/api/items?limit=2` go to the test backend at `:9000` with path/query preserved. `/settings/profile` returns the SPA HTML. `/apix` is not sent to the API. Decide whether missing asset requests should also land on the HTML fallback; add an assets-only branch if not. |
| [04 · Strip a prefix](../assets/04-strip-prefix.caddyfile) | `/app` redirects to `/app/`; `/app?view=1` retains its query; `/app/profile` reaches the upstream as `/profile`, and `/application` is a local 404. Update the app's base URL if it generates external links/cookies. |
| [05 · Load balancing](../assets/05-balanced-proxy.caddyfile) | Start endpoints on `:9001` and `:9002` with healthy `/healthz` responses and distinct bodies. Check distribution with both healthy, then check the still-healthy upstream is used after the other fails its checks. |
| [06 · Proxy error distinctions](../assets/06-error-handling.caddyfile) | A real upstream 503 is intercepted and gets the first body; an upstream connection failure gets the `handle_errors` body; a normal upstream status/body passes through. |
| [07 · PHP-FPM](../assets/07-php-fpm.caddyfile) | Placeholder path and backend must be supplied. Verify static file, script, front-controller behavior and a trailing-slash directory index; ensure no source or files outside the publication directory are served. |
| [08 · Health and private metrics](../assets/08-private-metrics.caddyfile) | `:8080/healthz` returns 200 and `:8080/metrics` is not the scrape endpoint. `127.0.0.1:9081/metrics` returns exposition output; verify the listener is not reachable off-device. Access log output appears on the application listener. |
| [09 · Local TLS](../assets/09-local-tls.caddyfile) | No automatic redirect listener is desired. Verify `https://localhost:8443/` using `--cacert <local-root.pem>` against the fixture's CA; don't bypass verification. Auto-install is disabled, but running this fixture creates local CA/cert state, so use test-only storage. |
| [10 · Imports and arguments](../assets/10-imports/Caddyfile) | Adapt the parent, not the imported site fragment. The runtime response uses `demo` or a trusted single-token `SERVICE_LABEL` set before adaptation. The snippet is expanded from a separate imported file. |
| [11 · Shared named route](../assets/11-named-route.caddyfile) | Two ports use the same named route. This uses experimental syntax; verify support in the exact release. |
| [12 · CEL and map](../assets/12-cel-and-map.caddyfile) | `GET /catalog?format=compact` returns the compact view; `/catalog/featured` uses the default view; `POST /catalog` or `GET /catalogue` takes the 404 branch. |

For a single trusted example, from the skill folder:

```bash
caddy fmt --diff assets/03-spa-and-api.caddyfile
caddy adapt --config assets/03-spa-and-api.caddyfile --adapter caddyfile --pretty
caddy validate --config assets/03-spa-and-api.caddyfile --adapter caddyfile
```

## Patterns that require your own environment

### Public HTTPS

Use a domain you control (the `example.com` addresses here are placeholders) with DNS to Caddy, reachable challenge ports or DNS-01, persistent storage, and a reachable app:

```caddyfile
app.example.com {
	encode zstd gzip
	reverse_proxy 127.0.0.1:9000
}
```

### Preserve a path before authentication, then rewrite

Require an actual bcrypt hash from `caddy hash-password`. The user runs it in their own terminal at the interactive prompt (omit `--plaintext` so the password stays out of process arguments and shell history) and sets the result as `DOCS_PASSWORD_HASH` in the service environment. Do not ask for the password or the hash, and do not run the command with a password supplied in the conversation. Confirm the deployed release supports global placeholders for basic auth; otherwise use its documented injection mechanism in a protected config. Use TLS. A named matcher deliberately includes both the exact path and subtree. Literal `route` keeps the original path visible to auth, before stripping:

```caddyfile
app.example.com {
	@docs path /docs /docs/*
	handle @docs {
		route {
			basic_auth bcrypt {
				reader {env.DOCS_PASSWORD_HASH}
			}
			uri strip_prefix /docs
			reverse_proxy 127.0.0.1:9000
		}
	}
	handle {
		respond "Not found" 404
	}
}
```

For `forward_auth`, substitute the verified service, verification URI and a minimal `copy_headers` list. Test both successful and rejected requests and ensure the downstream cannot be reached around Caddy. See [proxy](proxy.md).

### mTLS: choose client trust explicitly

Supply your own PEM trust root file. Server-side public TLS and validation of client certificates are separate. Verify HTTPS with the actual listener/hostname and a valid client cert; absence or invalid chain should fail.

```caddyfile
admin.example.com {
	tls {
		client_auth {
			mode require_and_verify
			trust_pool file /etc/caddy/client-ca.pem
		}
	}
	reverse_proxy 127.0.0.1:9000
}
```

### Wildcard DNS-01 (custom build)

For illustration, `dns cloudflare ...` needs the `dns.providers.cloudflare` module in your pinned binary and scoped credentials in the service environment. Replace both domain and provider setup as needed; never use real tokens in examples. Keep the wildcard Host's fallback intentional, and declare the apex separately if needed.

```caddyfile
*.example.com {
	tls {
		dns cloudflare {env.CLOUDFLARE_API_TOKEN}
	}
	@known host app.example.com
	handle @known {
		reverse_proxy 127.0.0.1:9000
	}
	handle {
		respond "Unknown host" 404
	}
}
```

### NGINX/Apache/Traefik migration

Translate intent rather than spelling. Map virtual hosts to site keys, listener flags to address/bind/server options, and location precedence to path matchers and `handle` or `route`. For `proxy_pass`-style replacements, check whether the upstream originally got the full or stripped path and preserve query behavior. Map frontend and upstream TLS/trust separately. Do not silently replace auth, body limits, caching, redirect codes, access logs, or forwarded header trust. Verify routing with a small table of representative positive, negative and boundary paths before replacing the old ingress.

Sources: [Caddy common patterns](https://caddyserver.com/docs/caddyfile/patterns), [HTTPS](https://caddyserver.com/docs/automatic-https), [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), [basic auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth), [TLS](https://caddyserver.com/docs/caddyfile/directives/tls).
