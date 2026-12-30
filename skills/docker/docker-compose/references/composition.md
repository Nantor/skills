# Composition: merge, include, extends, profiles and environment

## Choosing how to assemble an application

| Mechanism | Use it for | Relative-path baseline and collision behavior |
| --- | --- | --- |
| Multiple `-f` files | Environment-specific changes to one model | The first/base file's project directory is the usual baseline, including for paths written in overrides; `--project-directory` can change the baseline. Later files merge or replace according to field rules. |
| `include` | Compose independent applications and use their resources | Each include has its own project-directory context by default. Do not rely on includes to merge duplicate resource names. |
| `extends` | Inherit one service definition | Base-file path rules apply. Only the service definition is reused, not its dependency/resource graph. |
| YAML anchors and `x-*` | Reuse YAML mapping fragments in a document | Lexically local to the YAML; not resource imports. YAML `<<` only merges mappings. |
| Service `profiles` | Opt-in services in the assembled model | Activation filters services; does not rewrite paths or merge definitions. |

### Multiple files and merge rules

Run the CLI with the same order in validation, CI and deployment:

```bash
docker compose -f compose.yaml -f compose.prod.yaml config -q
```

- **Mapping:** recursively merge keys; a later scalar at the same key normally replaces the earlier value.
- **Sequence:** generally append. A later `ports: []` is not a reliable way to clear a base sequence.
- **Command exceptions:** `command`, `entrypoint`, and `healthcheck.test` are replaced by the later value, not concatenated.
- **Unique resources:** merge entries with the same identity, append entries with different identities. `volumes`, service `secrets`, and service `configs` use `target`; `ports` uses host IP, target port, published port, and protocol together. A different published port often creates an additional binding rather than changing the old one.
- **`!reset`:** remove the inherited attribute using its type's default/null. A valid placeholder such as `ports: !reset []` is conventional; the tagged value itself does not become an ordinary override.
- **`!override`:** bypass normal merge for a complete replacement, on supporting Compose versions (`ports: !override ["127.0.0.1:8443:443"]`). Tools that treat the file as generic YAML may reject these Compose tags.
- Compose interpolates values **per file before merging**. A required variable in a base file can therefore fail even if the corresponding setting would be replaced by an overlay.

A patch/overlay need not be a standalone, valid application. Check the final project model, not each overlay as if it were independently runnable. `COMPOSE_FILE` can also supply a file list, with a platform-appropriate separator; explicit `-f` is clearest in CI.

### Include definitions

| Field path | Shape and meaning |
| --- | --- |
| `include[].path` | Compose file path or a list of files merged into the included application. A single path can use scalar short syntax directly as the list item. Verify target support and origin if using a remote source. |
| `include[].project_directory` | Override the included application's path base (otherwise normally the included file's parent). |
| `include[].env_file` | Path or ordered list of env files used as defaults for interpolation of the included application. The including project's environment can override those defaults. |

```yaml
include:
  - path: ./components/cache/compose.yaml
    env_file: ./components/cache/cache-defaults.env
services:
  app:
    image: example/app:1.2
    depends_on:
      - cache
```

The `cache` service must actually be defined by the included file. This snippet illustrates the dependency and uses a placeholder application image. Includes can be nested on supporting CLIs. The main file set is merged before application resources from includes are incorporated. A duplicate definition is not a supported overlay. Treat remote includes as external inputs and inspect the resolved documents before applying them.

### Extends

```yaml
services:
  worker:
    extends:
      file: ./common.yaml
      service: base-worker
    environment:
      QUEUE: reports
```

Use `extends.service` without `extends.file` for the same file. The resulting service is named by the current map key (`worker` here), not by the base service's name. Referenced networks, volumes, secrets, configs, namespaces and services are **not** imported automatically by `extends`; declare or include them in the resulting model. Reject cycles. Extends has its own field rules: map keys can override, certain sequence values deduplicate, and others (e.g. list-form `dns`, `dns_search`, `env_file`, `tmpfs`) can retain duplicates. Mounts are replaced by target. In an extends healthcheck merge, a child cannot set `disable: true` unless the referenced healthcheck also sets it. Check final output rather than fully equating extends with `-f` merges.

### Profiles

Unprofiled services are candidates for every ordinary invocation. Activate profiled services with `--profile NAME`, multiple `--profile` flags or comma-separated `COMPOSE_PROFILES`; `--profile '*'` enables all profiles on supporting versions. Use a targeted service operation for a single profiled tool: Compose starts the selected service and its dependency graph, not every peer sharing that profile. An incompatible profile assignment on a required dependency can invalidate the model when profiles are filtered. Top-level resources are not assigned service profiles by putting `profiles` on the resource.

## Interpolation: values in the Compose model

Compose substitutes `$VAR` and `${VAR}` in values. It does not interpolate arbitrary YAML keys. For fields that accept a `KEY=VALUE` list (for example labels or environment), use that syntax if the string playing the role of the key needs interpolation. YAML quoting is not a portable substitute for `$$` in a Compose value.

| Expression | If `VAR` is unset | If `VAR` is set to an empty string |
| --- | --- | --- |
| `${VAR}` | Warn and use an empty string unless the context sets a value | Empty string |
| `${VAR:-fallback}` | `fallback` | `fallback` |
| `${VAR-fallback}` | `fallback` | Empty string |
| `${VAR:?message}` | Fail | Fail |
| `${VAR?message}` | Fail | Empty string |
| `${VAR:+word}` | Empty string | Empty string |
| `${VAR+word}` | Empty string | `word` |
| `$$VAR` | Literal `$VAR` passed onward | Literal `$VAR` passed onward |

For a nonempty `VAR`, direct/default/required forms produce its value; alternative forms with `+` produce `word`. Nested substitutions can express a fallback chain; arbitrary shell parameter expansions are not supported. With `CMD-SHELL` or a shell command, use `$$VAR` when the **container's** shell should expand the value rather than Compose.

### Which variables Compose can interpolate

- Shell/process environment takes priority over env-file defaults.
- Without a CLI `--env-file` override, a working-directory `.env` may participate; if that file redirects the project via `COMPOSE_FILE`, the project's `.env` can be loaded with lower priority. Project directory and working directory need not match.
- CLI `--env-file` explicitly supplies lookup input. With multiple such flags, later files override earlier ones in current implementations; process environment can still win. A CLI env-file path is interpreted from the invocation context (typically the current working directory), unlike service `env_file` entries in the model. `COMPOSE_ENV_FILES` or env-file disabling controls can affect defaults on supporting versions.
- `docker compose ... config --environment` prints the lookup input for interpolation, values included. Do not run it where the output reaches the conversation or a log. To trace a variable, use `config --variables` where supported for the names and defaults the model references, then check whether each name is set in the shell or env file without printing its value. An env file's availability to interpolation does not itself put every variable into any container.

## Container environment: values available to the launched process

1. For a one-off invocation, an explicit `docker compose run -e NAME=value ...` takes precedence for that container. Passing a bare name has separate lookup/inheritance behavior.
2. A service's `environment` declarations override its `env_file` declarations for the same variable. Interpolated entries first get their value from the **project lookup** above. `KEY: ""` is empty; `KEY:` asks for resolution and can result in an unset value.
3. Service `env_file` declarations provide values for keys not overridden in `environment`. Later files override earlier ones. Their paths follow Compose model path rules; long syntax can specify `required: false` or `format: raw` on supporting versions.
4. Image `ENV` supplies defaults when no Compose/runtime value overrides them.

Example: running with shell `REDIS_TAG=7-alpine` and a project `.env` containing `APP_MODE=dev` does not inject either variable automatically:

```yaml
services:
  cache:
    image: "redis:${REDIS_TAG:-7-alpine}"
    environment:
      APP_MODE: "${APP_MODE:-dev}"
```

The tag affects the image reference. Only `APP_MODE` is explicitly sent to the container by these declarations. This example illustrates wiring, not a claim that Redis uses `APP_MODE`.

### `.env` and service env-file text syntax

Use `KEY=value` lines, blank lines and `#` comments. In standard parsing, unquoted and double-quoted values can interpolate; single-quoted values are literal. Whitespace before an inline comment matters for an unquoted value. In a quoted value, put a trailing comment after the closing quote. Double quotes support familiar escapes such as `\n`; single-quoted values can be multiline in supporting parsing. Prefer `KEY=` for a deliberately empty value; a bare key represents an unset value in the service env-file grammar. `format: raw` changes parsing for that service env file; it is not a general escape hatch for YAML. Do not shell-source an untrusted env file or commit credential values.

## Implementation details to verify

- `include` was introduced in Docker Compose 2.20.0; `!override` requires 2.24.4+. `include` is not a general override mechanism: avoid collisions and confirm the result with the target CLI. For an explicit module overlay use that `include` entry's ordered `path` list, rather than relying on sibling-module conflicts to merge or fail.
- Compose YAML string quoting is not a reliable way to suppress the Compose interpolation phase. Use `$$`. This differs from single quotes in dotenv files, which are documented as literal. Docker's current dotenv docs accept `=` or `:` delimiters; prefer `=` for interoperability. Do not `source` dotenv files as shell scripts.
- Profile gating also applies to jobs on implementations that support them. An inactive dependency isn't normally activated by a reference; the specification exempts optional `depends_on` entries (`required: false`). Check the actual operational profile combinations, not only all profiles together.
- `extends` and `depends_on` apply differently to jobs. See [Jobs](jobs.md) and the [workload specification](https://docs.docker.com/reference/compose-file/workload-spec/). `extends` is not supported by `docker stack deploy`.

Sources: [Merge](https://docs.docker.com/reference/compose-file/merge/), [Include](https://docs.docker.com/reference/compose-file/include/), [Interpolation](https://docs.docker.com/reference/compose-file/interpolation/), [Profiles](https://docs.docker.com/compose/how-tos/profiles/), [Variable sources](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [Container precedence](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/).
