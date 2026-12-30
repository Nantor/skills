# TLS, automatic HTTPS, ACME, and PKI

## Select the certificate strategy

| Situation | Prefer |
| --- | --- |
| Reachable public domain | Use its domain as site address and allow stock automatic HTTPS to manage certificates and redirects; default CA selection can vary with version and account settings. |
| Local/private environment | `tls internal` or the automatic local default for `localhost`. Each intended client needs the correct CA root in its trust store. `skip_install_trust` avoids automatic OS/browser trust-store changes. |
| Certificate already managed elsewhere | `tls <cert.pem> <key.pem>`; both readable by the service and SANs covering the host. The cache is shared across sites; a matching loaded cert can suppress automation unless explicitly overridden. |
| Public wildcard or no inbound challenge ports | DNS-01 with a compatible, installed provider and scoped credentials. A wildcard Host does not include the apex. |
| Dynamic tenant domains | Use `tls { on_demand }` with a global permission check, after designing and testing an authoritative allowlist. |
| Manage a certificate but do not serve the name | `tls_automate_names <names...>` global option on v2.11.6+. |
| Front proxy terminates TLS, by design | Configure the intended Caddy leg explicitly (`http://` only for the intended private cleartext leg, or separate verified TLS). Avoid redirect loops. |

`auto_https off` disables automation and redirects, not HTTPS inference. `disable_redirects` keeps cert automation, `disable_certs` keeps automatic redirects, and `ignore_loaded_certs` allows automation despite already-loaded certs. `tls_automate_names` is an explicit automation override. Leave secure protocol/cipher defaults alone unless the user has a real interoperability or compliance need.

## ACME and certificate issuance

- **HTTP-01:** CA must reach external TCP 80. **TLS-ALPN-01:** CA must reach external TCP 443. An internal remap is possible via real forwarding; a Caddy setting alone cannot change the external challenge ports. **DNS-01:** provider writes TXT records to the authoritative DNS; required by typical public CAs for wildcards. When enabled, it normally disables other challenge types unless otherwise configured; no inbound challenge connection is needed for DNS-01.
- Check authoritative A/AAAA, public reachability, firewalls, NAT, CDN/ingress placement, resolver propagation, service UID, and persistent writable storage. Use the CA's staging environment for tests; staging certificates are not normally trusted by clients. Do not delete certificate assets, account state or storage locks as a first response to ACME failures.
- **On demand:** configure `on_demand_tls { ask ... }` or its permission module globally plus site `on_demand`. The HTTP authorization service receives `?domain=<name>`; 2xx permits, other results deny. Keep it fast, private and fail-closed. Do not approve arbitrary names or treat obsolete rate-limit settings as authorization.
- **ECH:** use `ech <public_name>` and a provider capable of publishing the required DNS records. The outer public name needs an appropriate cert; client and DNS support are required. This is not a blanket privacy guarantee.

## Site `tls` syntax inventory

Inline form when needed: `tls internal`, `tls force_automate`, `tls <account-email>`, or `tls <cert-file> <key-file>`. Options block may provide the following, subject to combination/version rules in the [TLS directive docs](https://caddyserver.com/docs/caddyfile/directives/tls):

| Family | Subdirectives |
| --- | --- |
| Handshake | `protocols <min> [<max>]`, `ciphers <suites...>`, `curves <groups...>`, `alpn <values...>`. Current normal defaults cover TLS 1.2–1.3; TLS 1.3 cipher choices aren't configurable here. |
| File loading / key behavior | `load <folders...>`, `key_type`, `reuse_private_keys`, `force_automate`, `renewal_window_ratio`. Keep key rotation and protect file access. |
| ACME shortcuts | `ca`, `ca_root`, `dns`, `propagation_timeout`, `propagation_delay`, `dns_ttl`, `dns_challenge_override_domain`, `resolvers`, `eab`. Don't mix incompatible explicit issuers and shorthand. `dns_challenge_override_domain` specifies the full target when challenge DNS is delegated. |
| Issuance vs retrieval | `on_demand`, `issuer <module>`, `get_certificate <module>`. Issuers take a CSR; managers retrieve an existing cert at handshake. |
| Peer/client authentication | `client_auth` with `mode`, `trust_pool`, `verifier`. |
| Debugging | `insecure_secrets_log <file>` exists for isolated debugging; never include it in deployable examples, since the file exposes TLS session secrets. |

**Standard issuer families:**

- `issuer acme [<directory>]`: `dir`, `test_dir`, `email`, `timeout`, `disable_http_challenge`, `disable_tlsalpn_challenge`, `alt_http_port`, `alt_tlsalpn_port`, `eab`, `trusted_roots`, `dns`, propagation `propagation_timeout`/`propagation_delay`/`dns_ttl`, `dns_challenge_override_domain`, `resolvers`, `preferred_chains`, `profile`. Check versioned source for extra module-specific options such as `network_proxy` and distinguish them from unprefixed site shortcuts.
- `issuer internal`: `ca <id>`, `lifetime <duration>`, `sign_with_root`; leave root signing direct use off. Use the named authority from the `pki` global block when needed.
- `issuer zerossl <api_key>`: `validity_days`, `alt_http_port`, `dns`, `propagation_delay`, `propagation_timeout`, `resolvers`, `dns_ttl`. That module uses the ZeroSSL proprietary API, unlike `issuer acme` pointing to ZeroSSL's ACME directory.

**Standard certificate managers:** `get_certificate tailscale` (runtime permission and Tailscale HTTPS must be configured; often implicit for `.ts.net`) and `get_certificate http <url>` (protected, trusted endpoint; response includes certificate chain and private key). This is retrieval, not issuance. Choose managed TLS instead unless you have a separate renewal system.

**mTLS:** use `mode require_and_verify` and a scoped trust pool, e.g. `trust_pool file /etc/caddy/client-ca.pem` inside `client_auth`. `mode require` alone only requires a certificate; `request` does not verify, and `verify_if_given` permits absence. `verifier leaf` and loader modules `file`, `folder`, `pem` can pin accepted leaf certs where supported. Trust pool families include `inline` (`trust_der`), `file` (`pem_file`), `pki_root` / `pki_intermediate` (`authority`), `storage` (`storage`, `keys`), and `http` (`endpoints`, `tls`); verify the version's `system` and `combined` module support and Caddyfile form. Keep `strict_sni_host` enabled. Explicitly configure client auth on every intended host; do not rely on wildcard inheritance (especially v2.11.6+). Test missing, invalid, and valid client certs with intended Host/SNI and a verified server chain.

**Handshake matcher boundary:** `tls` in HTTP request matching is not handshake policy matching. Detailed listener TLS policy matchers are documented under [native JSON connection policies](https://caddyserver.com/docs/json/apps/http/servers/tls_connection_policies/). Stock handshake-matcher modules include `sni`, `sni_regexp`, `remote_ip`, `local_ip`, and `not` (v2.11.8+) in the `tls.handshake_match` namespace. See the [release-tagged matcher source](https://github.com/caddyserver/caddy/blob/v2.11.9/modules/caddytls/matchers.go) for their forms. Some policy controls are JSON-only in the stock adapter. Do not invent a `tls` site subdirective from a JSON property; use only contexts explicitly exposing those TLS matchers.

Canonical sources: [Automatic HTTPS](https://caddyserver.com/docs/automatic-https), [site TLS](https://caddyserver.com/docs/caddyfile/directives/tls), [global options](https://caddyserver.com/docs/caddyfile/options), [embedded ACME endpoint](https://caddyserver.com/docs/caddyfile/directives/acme_server), [module registry](https://caddyserver.com/docs/modules/), [releases](https://github.com/caddyserver/caddy/releases).
