# Application model and top-level keys

Use this chapter for the whole-project shape. The field tables in this bundle are original offline summaries; confirm implementation-sensitive behavior and exact accepted schema forms against the target. Paths use `*` for dynamic keys and `[]` for list items.

## Top-level fields

| Field path | Shape and meaning |
| --- | --- |
| `version` | Obsolete informational version string in modern Compose. Does not select an old schema or disable new validation rules. Omit in new files. |
| `name` | Optional project name. Used when no higher priority project-name override exists; Compose exposes the selected project name for interpolation as `COMPOSE_PROJECT_NAME`. |
| `include` | List of separate Compose applications to incorporate. Each entry is a file path or a mapping. See [composition](05-composition.md). |
| `services` | Map of service names to service definitions. A service is a workload template, not necessarily a single container. |
| `jobs` | Experimental in Docker Compose. Map of named run-to-completion workloads with triggers; service and job names share a namespace. See [Jobs](08-jobs.md). |
| `networks` | Map of logical networks, optional for the implicit `default` network. |
| `volumes` | Map of named volumes. Does not declare host binds. |
| `configs` | Named non-secret config sources. Services must opt in to consume them. |
| `secrets` | Named secret sources. Services or builds must opt in. |
| `models` | Named AI model resources, where supported by the target Compose/model backend. |

`x-*` defines extension data in extension-supported locations; it is not an ordinary runtime setting. Use an extension at top level to hold YAML anchors or private metadata that tooling outside Compose consumes. `fragments`, `merge`, `profiles`, `interpolation`, `build`, `deploy` and `develop` are **not** top-level keys; several are doc topics or service keys. A particular backend or plugin can support more or fewer keys than a given schema snapshot.

## Filenames and project scope

- Prefer `compose.yaml`; `compose.yml`, `docker-compose.yaml` and `docker-compose.yml` are common recognized alternatives. Use explicit `-f` options to remove ambiguity about discovery and overrides. The conventional implicit override is `compose.override.yaml` when using default discovery.
- Project-name selection, highest priority first: `-p`, `COMPOSE_PROJECT_NAME`, top-level `name:` (last effective value if multiple files supply it), project-directory basename, then working-directory basename when no config file is specified. Default project directory usually follows the first Compose file, and can be overridden. Use lowercase letters, digits, hyphens and underscores; start with a lowercase letter or digit.
- Resource map keys are in-project handles. Platform names are often project-scoped; explicit resource `name:` or `external: true` changes lookup/naming. `container_name` opts out of normal container naming and prevents scaling that service to multiple replicas.

## YAML details that change meaning

- Use spaces for indentation. Quote numeric-looking strings, boolean-looking environment values, octal-looking file modes and compact port mappings. Avoid duplicate keys and accidental nulls. Use `key: null` only when the specific field gives null a useful meaning; omission, null and empty string/list are not generally interchangeable.
- Anchors (`&name`) and aliases (`*name`) are local to a YAML document and do not cross files. YAML merge key `<<` merges mappings; it does not append lists. Resolve YAML aliases before interpreting Compose interpolation or multi-file merge.
- A short string usually has field-specific grammar; do not convert it mechanically without checking semantics. Maps and lists that look interchangeable may differ in env inheritance, merge identity or duplicate handling.
- Common value kinds include byte sizes (`64m`, `1g`), durations (`1500ms`, `1m30s`), paths relative to the relevant project, string maps and platform strings (`linux/arm64`). The accepted units, defaults and quoting vary by field.

## Minimal model

```yaml
name: web-demo
services:
  web:
    image: nginx:alpine
    ports:
      - "127.0.0.1:8080:80"
```

This creates a service named `web`, attaches it to the implicit network, and publishes container TCP port 80 on loopback host port 8080. Other services on the same project network would use `web:80`, not `localhost:8080`.
