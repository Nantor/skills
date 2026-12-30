# Validation, migration and troubleshooting

## Validate the effective project without deploying it

Work from a trusted set of files, confirm the active Docker context, and use the intended working directory, shell variables, project name, overlays, profiles and env options. Compose validation can still read local files and may need to resolve includes; inspect untrusted inputs first. These commands are not deployment steps:

```bash
docker compose version
docker compose -f compose.yaml config -q
docker compose -f compose.yaml -f compose.prod.yaml --profile ops config -q
```

Use only the command matching your actual files/profiles. `config -q` is a quiet normalization/consistency check. To inspect the model without acting on it, relevant CLI options may include `config --services`, `--profiles`, `--images`, `--volumes`, `--variables`, and `--no-interpolate`. Verify options with the installed CLI. Plain `config`, `config --format json`, and `config --environment` print resolved values, including credentials supplied through the environment. Do not run them where the output reaches the conversation, a CI log, or a shared transcript; when the full rendered model is needed, the user runs it locally and shares only the redacted part in question. Limit outputs to what you actually need and redact env values, registry credentials, URLs, config contents and local paths where sensitive. Inspection with modes like `--no-interpolate` is not a substitute for a normal effective-model check.

| Check level | Verifies | Does not verify |
| --- | --- | --- |
| Strict YAML parse | Document syntax and, with a duplicate-rejecting loader, duplicate keys | Compose fields, merge rules, or runtime compatibility |
| Pinned Compose JSON Schema | Structural shapes and named fields as modeled by that revision | CLI/backend support, target reference resolution, or the documentation's semantics |
| Target `docker compose config -q` | The target CLI can parse, interpolate, assemble and check this input model | Image presence, credentials, architecture, network/volume existence, host permissions, actual app startup or full deployment behavior |
| Target integration test (separate, authorized) | The environment can actually apply the model and the workloads behave as expected | Portability to other implementations or environments |

JSON Schema tools normally see YAML converted to JSON-shaped data. Raw `!reset` / `!override` operands, `${VAR}` occupying numeric fields, and partial overlay files are examples where one-file raw schema validation can mislead. Use Compose to interpret the project when possible. The optional [schema field listing](sources.md) aids lookup, not YAML instance validation.

## Common failures

| Symptom | First checks and likely fix |
| --- | --- |
| `Additional property … is not allowed` / unknown field | Check nesting (service vs top level), spelling and target CLI version. Omit `version:` on modern Compose; changing it does not enable unsupported keys. |
| Undefined volume, network, secret, config, or service | Inspect complete `-f` and include order, profile activation and logical names. `extends` does not import dependencies; `external` still needs a declaration and a real resource. |
| Unexpected port or duplicate binding | Compare unique port identities from all overlays. Use an explicit `!override` (where supported) to replace the list; ensure no host port conflict. |
| Service cannot reach a neighbor | Use the neighbor's service name and container port on a shared network. `localhost` means the caller container itself, and `ports` does not alter DNS. |
| Connection refused only during startup | Short `depends_on` is not readiness. Add a meaningful health check and `condition: service_healthy`, and make clients retry transient failures. |
| Missing/empty environment variable | Trace interpolation versus injection separately; inspect `--env-file`, shell, service `env_file`, `environment`, quoted empties and bare keys. Shell syntax within containers may require `$$` to avoid host expansion. |
| File mount created a directory or hides expected contents | Resolve the source from the correct base and check path type/permissions. Prefer long bind syntax with `create_host_path: false` for a required file. |
| Service disappears unless explicitly targeted | Check `profiles` on it and its dependencies, CLI profiles and `COMPOSE_PROFILES`. |
| Multiple replicas fail | Remove unnecessary `container_name` or fixed host bindings, check scale/replicas consistency, and review shared volume write semantics. |
| Deployment policy seems ignored | Determine whether local Compose, Swarm or a third-party implementation is actually applying that part of `deploy`. Model acceptance is not a capability guarantee. |
| `exec format error` or incompatible image | Check host, service `platform`, image manifest, builder and any configured emulation; YAML validity does not imply the image can run. |
| Watch sync fails | Check CLI feature version, source path/patterns, tools in the image and permissions at the container target. |
| No such external resource | Confirm the Docker context, actual resource name and provisioning procedure before any modifications. |
| Unexpected project/recreated resource names | Check `-p`, `COMPOSE_PROJECT_NAME`, top-level `name` and project-directory selection. Preserve volume identity during migration. |

## Migration checklist

- Identify source and target executables and how each is called. Old `docker-compose` v1 files, modern `docker compose`, and Swarm `docker stack deploy` have different field and execution support. Do not convert by bumping `version:`.
- Validate with the exact target runtime's tooling. Swarm can use legacy-format inputs and has different support for `build`, `.env` processing, `depends_on` conditions, profiles, includes, hooks and development features. Use prebuilt registry images and target-native equivalents where required; do not assume all settings are silently honored or safely ignored.
- Inspect `network_mode`, host port binding, Linux-vs-Windows paths/devices, SELinux, Docker Desktop path sharing, remote contexts, rootless limits and Compose release support for new syntax.
- Preserve project/resource identity and check backup and rollback plans before changing volume ownership, names or deployment scope. Never use data-removal operations to diagnose a parsing problem.
- Separate keep-as-is, equivalent rewrite, intentional behavior change and unsupported behavior in the migration summary. Mark untested claims explicitly.

## Security-sensitive validation inputs

`docker compose config` does not start containers, but it is not a sandbox. Review all loaded files and symlinks, including remote includes, `extends`, `env_file`, `label_file`, file-backed configs and secrets. For untrusted samples, use static review or a disposable, restricted environment with no sensitive files, credentials, Docker socket, or unnecessary network access. Avoid digest resolution for local-only validation. `--no-interpolate` and `--no-env-resolution` change what is checked and are not guaranteed redaction. `--no-consistency` is not a validation mode. See the [Compose trust model](https://docs.docker.com/compose/trust-model/) and [`config` flags](https://docs.docker.com/reference/cli/docker/compose/config/).
