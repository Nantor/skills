# Build, validate, and troubleshoot

Use the repository's build/CI commands first. These commands are for a POSIX shell and a local checkout, not a deployment. Use a disposable workspace or test instance and sanitized fixtures.

## Pin dependencies and build

For a new standalone example, put the Go files at the module root. Set `CADDY_VERSION` to the exact v2 tag you intend to test and choose the Go version required by that Caddy release and the project. Initialize once, using the real module path for a published plugin or the reserved example path below for a local demo. `go get` and `go mod tidy` update module metadata; do not rerun them just to verify an existing project.

```sh
: "${CADDY_VERSION:?Set CADDY_VERSION to the target Caddy v2 tag}"
go mod init example.com/caddy-demo-label
go get "github.com/caddyserver/caddy/v2@$CADDY_VERSION"
go mod tidy
```

Use the repository-approved `xcaddy` version. From the plugin module root, when the plugin package is also at the root:

```sh
: "${CADDY_VERSION:?Set CADDY_VERSION to the target Caddy v2 tag}"
GO_MODULE=$(go list -f '{{.Module.Path}}' .) || exit 1
mkdir -p ./bin
xcaddy build "$CADDY_VERSION" --with "$GO_MODULE=." --output ./bin/caddy
```

In a workspace, run from the intended module root and verify that `GO_MODULE` matches its `go.mod`. For a plugin package in a subdirectory, ensure the build blank-imports the **package** path and replaces the **module** path with the directory containing `go.mod`. Inspect the generated build module or use a small dedicated build module if the local layout or replacements require it. For release builds, pin Caddy, external plugin revisions, xcaddy, and the Go toolchain. Check the version in the resulting binary rather than assuming dependency resolution kept the requested tag.

## Check compilation, registration, and configuration

```sh
go test ./...
go vet ./...
go test -race ./...   # When relevant and supported by the toolchain/platform.

./bin/caddy version
./bin/caddy build-info
./bin/caddy list-modules --skip-standard --packages --versions
./bin/caddy adapt --config ./Caddyfile --adapter caddyfile --pretty
./bin/caddy validate --config ./Caddyfile --adapter caddyfile
```

Confirm the exact module ID appears (for the example: `http.handlers.demo_label`). Inspect adaptation warnings, and confirm the JSON contains the expected module short name, fields, matchers, and handler order. `adapt` alone only translates configuration; `validate` also loads and provisions modules without starting the config. For a JSON-only project, run `./bin/caddy validate --config ./caddy.json` with no Caddyfile adapter. An invalid-config test must produce a nonzero exit and a relevant message, not just fail for an unrelated missing file or binary.

## Smoke-test the example locally

For the [example Caddyfile](http-middleware.md), make sure port 8080 is available and start the custom binary in the foreground:

```sh
./bin/caddy run --config ./Caddyfile --adapter caddyfile
```

In a separate terminal:

```sh
curl --fail --silent --show-error --include http://127.0.0.1:8080/demo
curl --fail --silent --show-error --include http://127.0.0.1:8080/other
```

Expect HTTP 200 and body `OK` for both. Expect `X-Demo-Label: docs` for `/demo` only. Stop the foreground process with Ctrl+C. To test reload behavior for a stateful extension, use a separate disposable instance with an isolated loopback admin address and test data, then verify that valid changes take effect and a rejected configuration leaves the prior behavior intact. Do not issue reload commands against a shared instance as part of routine verification.

## Diagnose the first failing layer

| Symptom | Check next |
| --- | --- |
| Custom build fails | Read the first Go error; verify toolchain constraints, selected Caddy version, module root versus package import path, workspace settings, and required replacements in the build module. |
| Module is missing from `list-modules` | Run the newly built binary by path. Check the blank import, build tags, `init` registration, and full Caddy module ID. |
| `unrecognized directive` | Check that the binary includes the package, the Caddyfile directive is registered and spelled correctly, and the directive is used in the correct scope. JSON module registration alone doesn't register a top-level Caddyfile directive. |
| `directive … is not ordered` | Use `route`, a global `order` option, or a verified version-compatible registered default. Inspect the adapted JSON. |
| `adapt` succeeds but `validate` fails | Read the config path and module in the error. Inspect namespace, JSON fields, defaults, required local resources, `Provision`, and `Validate`. |
| Validation passes but behavior is wrong | Check the actual routes and matchers, handler order, downstream errors, or a prior terminal response. Reproduce with the project's local integration fixture. |
| Only parallel requests or reloads fail | Run race-enabled tests with concurrent requests and independently provisioned instances. Check shared state, goroutine exit, and resource ownership. |

## Upstream documentation

- [xcaddy usage](https://github.com/caddyserver/xcaddy)
- [Caddy command line](https://caddyserver.com/docs/command-line)
- [Go modules reference](https://go.dev/ref/mod)
- [Go race detector](https://go.dev/doc/articles/race_detector)
