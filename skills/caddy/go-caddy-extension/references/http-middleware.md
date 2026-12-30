# Caddy module design and HTTP middleware example

Use the pinned Caddy version as the source of truth for module contracts.

## Choose the extension point

| Behavior | Start here |
| --- | --- |
| Run logic before/after another HTTP handler, or produce a response | `http.handlers.<name>`; implement `caddyhttp.MiddlewareHandler`. |
| Decide which requests enter a route | `http.matchers.<name>`; inspect the target version's matcher interfaces. Use built-in matchers or CEL if sufficient. |
| Change how the built-in reverse proxy dials upstreams or chooses one | Inspect the reverse proxy host's transport or selection-policy contract rather than replacing the entire proxy. |
| Run a service managed by Caddy | Top-level `caddy.App` under `apps`; confirm `Start`/`Stop` and resource ownership. |
| Translate a different config format to Caddy JSON | Implement `caddyconfig.Adapter` and use `caddyconfig.RegisterAdapter`; an adapter is not a normal provisioned module. |

A host that loads child modules can use `json.RawMessage` or `caddy.ModuleMap`, the correct `caddy:"namespace=…"` and, where appropriate, `inline_key=…` tags, and `ctx.LoadModule` in `Provision`. Check interface assertions and return descriptive mismatch errors. Avoid circular app dependencies.

## Lifecycle, ordering, and inputs

- Lifecycle: fresh instance → JSON decode → `Provision` (if implemented) → read-only `Validate` (if implemented) → host use → `Cleanup` (if implemented). `Provision` can run during validation even when the instance never serves traffic. Own resources per instance where possible. For deliberate cross-reload sharing or module-owned listeners, check `caddy.UsagePool` and the Caddy listener helpers in the pinned version. Do not assume that old workers have stopped when a new instance is initialized.
- Use Caddy's structured logger from `ctx.Logger()` when needed, not the process-global Go logger. Keep the request path free of unbounded buffers, goroutines, and external calls. If wrapping `http.ResponseWriter`, preserve capabilities required by that path (for example, streaming and protocol upgrades) and integration-test them.
- A `route` block preserves literal directive order. Outside it, document the global `order` option (e.g. `order demo_label before respond` for the demo), or on a compatible version use `RegisterDirectiveOrder` after registering the directive when a stable default relative to a standard directive makes sense. The API was added in v2.8.0 and is marked experimental in its Go docs.
- `RegisterHandlerDirective` handles the optional leading matcher token. In a multi-option grammar, consume full token segments with `NextBlock`, reject unknown and duplicate options unless documented otherwise, and report errors with `ArgErr` or `Errf`. Keep parser and JSON behavior consistent.
- If supporting placeholders, resolve global values during provisioning only when appropriate and request placeholders from the request's Caddy replacer at execution time. Define missing-value behavior and validate expanded data before using it as a header, path, or URL. Do not expand arbitrary request-supplied strings as templates. Treat forwarded headers as untrusted unless Caddy's trusted proxy configuration establishes otherwise. Keep TLS verification enabled for outbound clients.

## Worked example: `demo_label`

This teaching example sets a fixed response header before handing control to the next handler. In a real configuration, use Caddy's built-in `header` directive for this simple behavior. The example keeps the directive and module short name the same for clarity; it intentionally has no placeholders and owns no resources.

Save as `handler.go` in a Go module whose root package is the plugin package. Choose an explicit Caddy v2 tag and use the corresponding Go toolchain. The [build reference](build-and-debug.md) covers first setup and checks.

```go
package demolabel

import (
	"errors"
	"net/http"
	"regexp"

	"github.com/caddyserver/caddy/v2"
	"github.com/caddyserver/caddy/v2/caddyconfig/caddyfile"
	"github.com/caddyserver/caddy/v2/caddyconfig/httpcaddyfile"
	"github.com/caddyserver/caddy/v2/modules/caddyhttp"
)

func init() {
	caddy.RegisterModule(DemoLabel{})
	httpcaddyfile.RegisterHandlerDirective("demo_label", parseCaddyfile)
}

// DemoLabel sets X-Demo-Label before calling the next handler.
type DemoLabel struct {
	Label string `json:"label"`
}

func (DemoLabel) CaddyModule() caddy.ModuleInfo {
	return caddy.ModuleInfo{
		ID:  "http.handlers.demo_label",
		New: func() caddy.Module { return new(DemoLabel) },
	}
}

var validLabel = regexp.MustCompile(`^[A-Za-z0-9_-]{1,32}$`)

func (m *DemoLabel) Validate() error {
	if !validLabel.MatchString(m.Label) {
		return errors.New("demo_label: label must contain 1–32 ASCII letters, digits, underscores, or hyphens")
	}
	return nil
}

func (m *DemoLabel) ServeHTTP(w http.ResponseWriter, r *http.Request, next caddyhttp.Handler) error {
	w.Header().Set("X-Demo-Label", m.Label)
	return next.ServeHTTP(w, r)
}

// UnmarshalCaddyfile parses one directive segment: demo_label [<matcher>] <label>.
// The adapter removes the matcher before calling this method.
func (m *DemoLabel) UnmarshalCaddyfile(d *caddyfile.Dispenser) error {
	if !d.Next() || !d.NextArg() {
		return d.ArgErr()
	}
	label := d.Val()
	if d.Next() {
		return d.Err("demo_label requires exactly one label and no block")
	}
	m.Label = label
	return nil
}

func parseCaddyfile(h httpcaddyfile.Helper) (caddyhttp.MiddlewareHandler, error) {
	m := new(DemoLabel)
	if err := m.UnmarshalCaddyfile(h.Dispenser); err != nil {
		return nil, err
	}
	return m, nil
}

var (
	_ caddy.Module                = (*DemoLabel)(nil)
	_ caddy.Validator             = (*DemoLabel)(nil)
	_ caddyfile.Unmarshaler       = (*DemoLabel)(nil)
	_ caddyhttp.MiddlewareHandler = (*DemoLabel)(nil)
)
```

Native JSON handler object (inside a route's `handle` array, not a standalone config):

```json
{"handler":"demo_label","label":"docs"}
```

Use this local `Caddyfile`. The route runs `demo_label` only for `/demo` and lets both paths reach `respond`.

```text
{
	admin off
	persist_config off
}

http://127.0.0.1:8080 {
	bind 127.0.0.1
	route {
		demo_label /demo docs
		respond "OK" 200
	}
}
```

### Test the handler contract

Save as `handler_test.go` beside the handler. Use a `caddyhttp.HandlerFunc` test double, not `http.HandlerFunc`, because the Caddy handler returns an error.

```go
package demolabel

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/caddyserver/caddy/v2/caddyconfig/caddyfile"
	"github.com/caddyserver/caddy/v2/modules/caddyhttp"
)

func TestDemoLabelPassThrough(t *testing.T) {
	m := &DemoLabel{Label: "docs"}
	if err := m.Validate(); err != nil {
		t.Fatal(err)
	}

	wantErr := errors.New("downstream failed")
	calls := 0
	next := caddyhttp.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) error {
		calls++
		if got := w.Header().Get("X-Demo-Label"); got != "docs" {
			t.Errorf("X-Demo-Label = %q; want docs before next handler", got)
		}
		return wantErr
	})

	w := httptest.NewRecorder()
	r := httptest.NewRequest(http.MethodGet, "/demo", nil)
	if err := m.ServeHTTP(w, r, next); !errors.Is(err, wantErr) {
		t.Fatalf("ServeHTTP error = %v; want %v", err, wantErr)
	}
	if calls != 1 {
		t.Errorf("next called %d times; want 1", calls)
	}
}

func TestDemoLabelConfig(t *testing.T) {
	for _, tc := range []struct {
		name, input, wantLabel          string
		wantParseErr, wantValidationErr bool
	}{
		{name: "valid", input: "demo_label docs", wantLabel: "docs"},
		{name: "missing", input: "demo_label", wantParseErr: true},
		{name: "extra", input: "demo_label docs extra", wantParseErr: true},
		{name: "block", input: "demo_label docs {\n unexpected\n}", wantParseErr: true},
		{name: "bad label", input: `demo_label "two words"`, wantLabel: "two words", wantValidationErr: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			m := new(DemoLabel)
			err := m.UnmarshalCaddyfile(caddyfile.NewTestDispenser(tc.input))
			if (err != nil) != tc.wantParseErr {
				t.Fatalf("parse error = %v; want error = %t", err, tc.wantParseErr)
			}
			if tc.wantParseErr {
				return
			}
			if m.Label != tc.wantLabel {
				t.Errorf("label = %q; want %q", m.Label, tc.wantLabel)
			}
			if err := m.Validate(); (err != nil) != tc.wantValidationErr {
				t.Errorf("validation error = %v; want error = %t", err, tc.wantValidationErr)
			}
		})
	}
}
```

The parser test uses a **single directive segment with no matcher**. Check matching and ordering through the Caddyfile adapter or a real local Caddy instance. For JSON parity, decode the handler object through Caddy using the correct route wrapper, and validate both a good value and a missing or invalid label.

## Upstream documentation

- [Extending Caddy](https://caddyserver.com/docs/extending-caddy)
- [Caddyfile support](https://caddyserver.com/docs/extending-caddy/caddyfile)
- [Placeholder support](https://caddyserver.com/docs/extending-caddy/placeholders)
- [`httpcaddyfile` Go API](https://pkg.go.dev/github.com/caddyserver/caddy/v2/caddyconfig/httpcaddyfile)
- [`net/http/httptest`](https://pkg.go.dev/net/http/httptest)
