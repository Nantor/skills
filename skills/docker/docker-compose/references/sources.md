# Complete Compose file-format reference map

**Reference baseline:** Compose Specification [`2109aa2`](https://github.com/compose-spec/compose-spec/tree/2109aa20513b6aa60c40c994b7b1496911734187) plus the published Docker Compose file reference, reviewed 2026-12-24. Docker Docs is a rolling implementation reference, not the same snapshot. The pinned spec is not tied to a particular Docker Compose CLI or Engine release.

**How to use:** Start with the offline guides for the common form, examples and cross-field rules. Open the matching official page for full prose and edge cases; inspect the [pinned JSON Schema](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/schema/compose-spec.json) for exact structural alternatives and restrictions. Use [release notes](https://docs.docker.com/compose/releases/release-notes/) and the target CLI/backend for feature availability. Do not treat schema-only fields or values as supported by every implementation. `spec.md` alone does not cover the separately maintained build, deploy, develop and top-level models chapters.

| Topic | Docker implementation | Pinned upstream chapter |
| --- | --- | --- |
| Reference index | [Docker Docs](https://docs.docker.com/reference/compose-file/) | [00-overview.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/00-overview.md) |
| Status and optional support | — | [01-status.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/01-status.md) |
| Application model | [Docker Docs](https://docs.docker.com/compose/intro/compose-application-model/) | [02-model.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/02-model.md) |
| Files, filenames and discovery | [Docker Docs](https://docs.docker.com/reference/cli/docker/compose/) | [03-compose-file.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/03-compose-file.md) |
| Project `name` and obsolete `version` | [Docker Docs](https://docs.docker.com/reference/compose-file/version-and-name/) | [04-version-and-name.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/04-version-and-name.md) |
| Services: service-only attributes | [Docker Docs](https://docs.docker.com/reference/compose-file/services/) | [05-services.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/05-services.md) |
| Shared container fields | [Docker Docs](https://docs.docker.com/reference/compose-file/container-spec/) | [container_spec.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/container_spec.md) |
| Shared workload fields and `extends` | [Docker Docs](https://docs.docker.com/reference/compose-file/workload-spec/) | [workload_spec.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/workload_spec.md) |
| Jobs: experimental in Docker | [Docker Docs](https://docs.docker.com/reference/compose-file/jobs/) | [jobs.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/jobs.md) |
| Named networks and IPAM | [Docker Docs](https://docs.docker.com/reference/compose-file/networks/) | [06-networks.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/06-networks.md) |
| Named volumes | [Docker Docs](https://docs.docker.com/reference/compose-file/volumes/) | [07-volumes.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/07-volumes.md) |
| Configs | [Docker Docs](https://docs.docker.com/reference/compose-file/configs/) | [08-configs.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/08-configs.md) |
| Secrets | [Docker Docs](https://docs.docker.com/reference/compose-file/secrets/) | [09-secrets.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/09-secrets.md) |
| OCI model resources | [Docker Docs](https://docs.docker.com/reference/compose-file/models/) | [models.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/models.md) |
| YAML anchors, aliases and fragments | [Docker Docs](https://docs.docker.com/reference/compose-file/fragments/) | [10-fragments.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/10-fragments.md) |
| `x-` extensions, byte values and durations | [Docker Docs](https://docs.docker.com/reference/compose-file/extension/) | [11-extension.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/11-extension.md) |
| Variable interpolation | [Docker Docs](https://docs.docker.com/reference/compose-file/interpolation/) | [12-interpolation.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/12-interpolation.md) |
| Multi-file merge, `!reset` and `!override` | [Docker Docs](https://docs.docker.com/reference/compose-file/merge/) | [13-merge.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/13-merge.md) |
| Modular Compose `include` | [Docker Docs](https://docs.docker.com/reference/compose-file/include/) | [14-include.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/14-include.md) |
| Profiles | [Docker Docs](https://docs.docker.com/reference/compose-file/profiles/) | [15-profiles.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/15-profiles.md) |
| Build | [Docker Docs](https://docs.docker.com/reference/compose-file/build/) | [build.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/build.md) |
| Deploy | [Docker Docs](https://docs.docker.com/reference/compose-file/deploy/) | [deploy.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/deploy.md) |
| Develop and Watch | [Docker Docs](https://docs.docker.com/reference/compose-file/develop/) | [develop.md](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/develop.md) |

- [Single-file core specification](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/spec.md), [schema notes](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/schema/README.md), [maintained compose-go schema](https://github.com/compose-spec/compose-go/blob/main/schema/compose-spec.json).
- Docker-specific supporting references: [CLI `config`](https://docs.docker.com/reference/cli/docker/compose/config/), [trust model](https://docs.docker.com/compose/trust-model/), [file composition](https://docs.docker.com/compose/how-tos/multiple-compose-files/), [interpolation and dotenv](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [container environment precedence](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/), [project names](https://docs.docker.com/compose/how-tos/project-name/), [Compose history and versioning](https://docs.docker.com/compose/intro/history/), [Swarm stack deploy](https://docs.docker.com/engine/swarm/stack-deploy/).
- If a Docker page moves or the reference grows, check the [Docker Docs index](https://docs.docker.com/llms-full.txt). The index is a URL listing; retrieve the actual page text.

## Exact upstream docs offline (optional)

The ZIP contains original field guides, not verbatim upstream docs. To add the upstream chapters and schema after extraction, run this **once yourself** from the skill directory (Python 3.9+ and HTTPS access to GitHub):

```bash
python3 scripts/fetch_reference.py
```

This copies the pinned Markdown chapters, image assets used by the spec, JSON Schema, license and notice to `references/upstream/`; it records the commit and checksums in `SNAPSHOT.json`. It does not execute any downloaded code, load Docker, or use project files or secrets. Alternatively download the ZIP for the same commit from GitHub on an approved connection and pass the local path as `--archive`. The script does not authenticate a locally supplied ZIP; use a trusted copy. A preexisting `references/upstream/` is not overwritten. Keep the upstream [LICENSE](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/LICENSE) and [NOTICE](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/NOTICE) with any redistributed snapshot. To update the pin, review the tree, chapter manifest and schema before replacing the snapshot.

Then list fields from the local schema without network access:

```bash
python3 scripts/schema_fields.py --prefix 'services.*.deploy'
python3 scripts/schema_fields.py --prefix 'jobs.*.triggers'
```

The listing follows local references, alternatives, named fields, dynamic maps (`*`) and arrays (`[]`). It is a lookup index, not a schema validator or a promise of runtime support. The JSON Schema itself is authoritative for constraints; some nested fields are only meaningful on certain branches. If the script or web access is unavailable, use the bundled field guide and flag exact upstream details you could not confirm.

## Selected Docker Compose feature floors

These are **feature-specific minimums**, not a general file or Engine version. Verify release-specific regressions, Docker Engine/API, platform, and builder separately. Refer to the pages above and [release notes](https://docs.docker.com/compose/releases/release-notes/).

| Compose CLI | Feature |
| --- | --- |
| 2.17.0 | `build.additional_contexts`, `depends_on.<service>.restart` |
| 2.20.0 | `include`, `depends_on.<service>.required`, `attach` |
| 2.20.2 | `healthcheck.start_interval` |
| 2.22.0 | `develop.watch` |
| 2.23.0 | Watch `sync+restart` |
| 2.23.1 | Top-level `configs.<key>.content` and `.environment` |
| 2.24.0 | Service-level `env_file` long syntax `required` |
| 2.24.4 | `!override` |
| 2.26.0 | `ports[].app_protocol` |
| 2.27.1 | Per-attachment `networks.<key>.driver_opts` |
| 2.30.0 | `gpus`, service `env_file[].format`, `post_start` and `pre_stop` |
| 2.32.0 | Watch `restart` and `sync+exec` |
| 2.32.2 | `label_file` |
| 2.33.1 | `enable_ipv4`, `gw_priority` (also check Engine support) |
| 2.34.0 | Watch `include` filter |
| 2.35.0 | Image mounts and `image.subpath` |
| 2.36.0 | `provider`, `networks.<key>.interface_name` |
| 2.38.0 | Top-level and service-level `models` |
| 2.39.0 | Build `provenance` and `sbom` |
| 5.3.0 | `pre_start` init containers |
| 5.7.0 | `networks.<key>.use_service_name_alias`; release notes announce `umask` |
| 5.8.0 | Experimental scheduled `jobs`; Docker Engine 29.10.0+ with its jobs extension enabled |

### Schema versus implementation

Examples of structural fields needing care: `pull_policy: refresh`/`pull_refresh_after` are present in schema but not documented as portable Docker Compose inputs; `env_file` paths and dependency graphs need project-aware checks; BuildKit and the runtime determine whether accepted options take effect. The schema may accept partial maps that the CLI rejects in a fully resolved project. Cross-check the same CLI revision that the user will run.
