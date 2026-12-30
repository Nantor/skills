# Build, deploy and develop extensions

These are service subsections, not top-level keys. A Compose implementation can accept the file syntax without implementing every optional behavior. Build requires a compatible builder; deploy settings depend on the orchestrator/runtime; develop settings require a compatible local Compose watch workflow.

## Build

A `build: ./dir` string selects the build context; the default Dockerfile is `Dockerfile` in that context. A context can also be a supported Git/remote context. Use paths relative to the project for portability, and verify a remote context's trust and pinning before building. In long syntax, `dockerfile` is relative to the build context when it is not absolute. For local contexts, `.dockerignore` controls what is sent. If `build` and `image` coexist, `image` gives the image name and `pull_policy` governs pull vs build; when a policy is absent, Compose can try pulling the named image and build if unavailable. Do not assume `image` means “always build.”

| Field path | Shape and meaning |
| --- | --- |
| `services.*.build.context` | Path or supported remote context. Default context is typically `.` when the object omits it. |
| `services.*.build.dockerfile` | Alternative Dockerfile path. Mutually exclusive with `dockerfile_inline`. |
| `services.*.build.dockerfile_inline` | Inline Dockerfile text (YAML block scalar is useful). Mutually exclusive with `dockerfile`. |
| `services.*.build.args` | Build ARG values as a map or `NAME[=VALUE]` list. Distinct from container env; do not use for secrets. |
| `services.*.build.additional_contexts` | Map or `NAME=VALUE` entries for named extra contexts. A capable builder may support local, remote, image or `service:NAME` contexts; verify support and dependency ordering. |
| `services.*.build.cache_from` | List of build cache import sources, e.g. a registry ref or `type=…,key=value` entry. |
| `services.*.build.cache_to` | List of cache exporters using backend-specific `type=…,key=value` syntax. Unsupported cache backends can be ignored by the builder. |
| `services.*.build.no_cache` | Disable reuse of cached build instruction results. Does not itself refresh the base image. |
| `services.*.build.pull` | Request a fresh pull of base images; separate from service-level image pulling. |
| `services.*.build.platforms` | List of build platforms. When set, include the service's configured platform. Multi-platform output may require a suitable builder and image store/export. |
| `services.*.build.target` | Dockerfile stage to build. |
| `services.*.build.tags` | Extra names/tags for the built image in addition to the service `image` reference, where supported. |
| `services.*.build.labels` | Image metadata labels, map or list. Distinct from service container labels. |
| `services.*.build.extra_hosts` | Host mappings for build containers, not the service container after launch. |
| `services.*.build.network` | Build-time network mode for Dockerfile `RUN` steps. Not service `network_mode`. |
| `services.*.build.isolation` | Build container isolation technology; platform-dependent. |
| `services.*.build.privileged` | Privileged build mode, if allowed by the builder; avoid unless strictly required. |
| `services.*.build.entitlements` | Extra builder entitlements, subject to explicit builder policy. Do not enable broadly. |
| `services.*.build.shm_size` | Shared-memory size during builds. |
| `services.*.build.ulimits` | Build worker ulimits as a mapping of scalar values or soft/hard pairs. |
| `services.*.build.ulimits.*.soft` | Build-time soft limit. |
| `services.*.build.ulimits.*.hard` | Build-time hard limit. |
| `services.*.build.ssh` | List of SSH agent or key grants, typically `default` or `ID=PATH`; use with a matching BuildKit `RUN --mount=type=ssh` instruction. Review what can use the forwarded credentials. |
| `services.*.build.secrets` | List of top-level secret names or long grants. Use matching BuildKit `RUN --mount=type=secret` IDs rather than persisting values in Dockerfile ARG, ENV or layers. |
| `services.*.build.secrets[].source` | Top-level secret name. |
| `services.*.build.secrets[].target` | Build secret ID used by the Dockerfile, not the service runtime mount path. |
| `services.*.build.secrets[].uid` | Requested numeric owner UID where supported. |
| `services.*.build.secrets[].gid` | Requested numeric owner GID where supported. |
| `services.*.build.secrets[].mode` | Requested permissions where supported; check builder behavior. |
| `services.*.build.provenance` | Boolean or supported parameter string for build provenance attestations. Check the feature version and exporter. |
| `services.*.build.sbom` | Boolean or supported parameter string for software-bill-of-materials attestations. Check the builder and exporter. |

Important distinctions: build secrets are not automatically runtime secrets; args are not secrets; build network settings do not configure the application network; image labels do not become service labels in the model merely because names match. A service that only has `build` can be used locally; set a registry-qualified `image` name when a built image must be published.

## Deploy

| Field path | Shape and meaning |
| --- | --- |
| `services.*.deploy` | Desired deployment policy mapping. Determine which fields the target actually applies; passing `config` is not evidence of orchestration support. |
| `services.*.deploy.mode` | `replicated`, `global`, `replicated-job` or `global-job` when the orchestrator supports the chosen scheduling mode. |
| `services.*.deploy.replicas` | Replica count where applicable. Use non-negative count as allowed by the backend; keep it consistent with `scale`. |
| `services.*.deploy.endpoint_mode` | `vip` or `dnsrr` service-discovery selection on supporting backends. |
| `services.*.deploy.labels` | Orchestrator service labels, not container labels. |
| `services.*.deploy.placement` | Scheduler placement rules. |
| `services.*.deploy.placement.constraints` | List of mandatory node filters for supporting schedulers. |
| `services.*.deploy.placement.preferences` | Ordered placement preferences. |
| `services.*.deploy.placement.preferences[].spread` | Node-label/property by which the scheduler should spread replicas. |
| `services.*.deploy.placement.max_replicas_per_node` | Placement cap where the target implements it. |
| `services.*.deploy.resources` | CPU, memory, PID and device requirements by limit/reservation. They are not all treated the same locally and in a scheduler. |
| `services.*.deploy.resources.limits` | Hard caps supported by the target. |
| `services.*.deploy.resources.limits.cpus` | CPU cap, e.g. `"0.50"`. |
| `services.*.deploy.resources.limits.memory` | Memory cap, e.g. `256M`. |
| `services.*.deploy.resources.limits.pids` | Process limit. |
| `services.*.deploy.resources.reservations` | Requested capacity/device access for placement or assignment. |
| `services.*.deploy.resources.reservations.cpus` | Reserved CPU capacity. |
| `services.*.deploy.resources.reservations.memory` | Reserved memory. |
| `services.*.deploy.resources.reservations.devices` | Device request list. Include `capabilities`; check actual device plugin/runtime support. |
| `services.*.deploy.resources.reservations.devices[].capabilities` | Required capabilities (all listed capabilities must match); e.g. `['gpu']`. Prefix driver-specific capabilities where required. |
| `services.*.deploy.resources.reservations.devices[].driver` | Optional driver name. |
| `services.*.deploy.resources.reservations.devices[].count` | Number of devices or `all`, not combined with `device_ids`. |
| `services.*.deploy.resources.reservations.devices[].device_ids` | Explicit device IDs, not combined with `count`. |
| `services.*.deploy.resources.reservations.devices[].options` | Driver-dependent options mapping. |
| `services.*.deploy.resources.reservations.generic_resources` | Scheduler-specific generic resource reservations; confirm target support. |
| `services.*.deploy.resources.reservations.generic_resources[].discrete_resource_spec` | Requested discrete resource description. |
| `services.*.deploy.resources.reservations.generic_resources[].discrete_resource_spec.kind` | Scheduler-defined resource name. |
| `services.*.deploy.resources.reservations.generic_resources[].discrete_resource_spec.value` | Requested quantity. |
| `services.*.deploy.restart_policy` | Backend restart policy, distinct from per-service `restart`. |
| `services.*.deploy.restart_policy.condition` | `none`, `on-failure` or `any`. |
| `services.*.deploy.restart_policy.delay` | Delay between restart attempts. |
| `services.*.deploy.restart_policy.max_attempts` | Maximum attempts subject to how the target evaluates the restart window. |
| `services.*.deploy.restart_policy.window` | Period used to determine restart success/failure. |
| `services.*.deploy.update_config` | Rolling update policy on supporting orchestrators; not a local Compose rolling-update guarantee. |
| `services.*.deploy.update_config.parallelism` | Number of tasks to update concurrently; `0` typically means all at once. |
| `services.*.deploy.update_config.delay` | Delay between batches. |
| `services.*.deploy.update_config.failure_action` | Update failure response, e.g. `pause`, `continue` or `rollback`. |
| `services.*.deploy.update_config.monitor` | Per-task monitoring duration. |
| `services.*.deploy.update_config.max_failure_ratio` | Maximum tolerated failure fraction. |
| `services.*.deploy.update_config.order` | `stop-first` or `start-first`; check simultaneous port/resource conflicts. |
| `services.*.deploy.rollback_config` | Rolling rollback policy when the target implements rollback. |
| `services.*.deploy.rollback_config.parallelism` | Number of concurrent rollback tasks. |
| `services.*.deploy.rollback_config.delay` | Delay between rollback batches. |
| `services.*.deploy.rollback_config.failure_action` | Rollback failure response, e.g. `pause` or `continue`. |
| `services.*.deploy.rollback_config.monitor` | Per-task rollback monitoring duration. |
| `services.*.deploy.rollback_config.max_failure_ratio` | Maximum tolerated rollback failure fraction. |
| `services.*.deploy.rollback_config.order` | `stop-first` or `start-first` when rolling back. |

## Develop/watch

| Field path | Shape and meaning |
| --- | --- |
| `services.*.develop` | Development configuration. It does not make an ordinary `up` session automatically watch files; use `docker compose watch` or `up --watch` where supported. |
| `services.*.develop.watch` | Ordered rule definitions for watching local project paths. |
| `services.*.develop.watch[].action` | `sync` (copy), `rebuild` (rebuild and recreate), `restart`, `sync+restart`, or `sync+exec`; action support is version-specific. |
| `services.*.develop.watch[].path` | Source path to watch, resolved relative to the project. |
| `services.*.develop.watch[].target` | Destination in the container for sync actions; not a host path. |
| `services.*.develop.watch[].ignore` | Ignore patterns, interpreted relative to the watched path. Check interaction with existing ignore rules. |
| `services.*.develop.watch[].include` | Filter paths with include patterns where implemented; verify syntax with the target. |
| `services.*.develop.watch[].initial_sync` | Synchronize existing files before starting sync-style watch on supporting versions. |
| `services.*.develop.watch[].exec` | Container execution settings for `sync+exec`; verify the watch action supports this block. |
| `services.*.develop.watch[].exec.command` | Required command in exec settings; runs in the target container. |
| `services.*.develop.watch[].exec.user` | Run as this user. |
| `services.*.develop.watch[].exec.privileged` | Elevated execution when permitted and supported. Avoid by default. |
| `services.*.develop.watch[].exec.working_dir` | Command working directory. |
| `services.*.develop.watch[].exec.environment` | Additional/overriding command environment. |

Use `sync` for source changes the app can reload, and `rebuild` for build inputs such as dependency manifests. Synchronization requires usable container tools and a user with write access to the destination. Watch can change running containers; a read-only config validation is different from executing watch actions.

## Target-specific notes

- Docker's current `build.network` reference lists BuildKit modes `default`, `none`, and `host`; don't assume an application network declared in the Compose file is available at image-build time. `build.pull` refreshes base images; `build.no_cache` does not. `provenance` and `sbom` are different attestations (Compose 2.39.0+).
- Watch `path` is a concrete file/directory, not a glob. Use `include`/`ignore` patterns for filtering. `.dockerignore` also affects sync. Watch needs writable targets; avoid overlapping a sync target with a bind mount. For image-only projects, check the exact CLI: `rebuild` needs `build`, while Docker's implementation notes allow non-build watch rules on supported versions.
- `docker compose up` is single-node even on a Swarm-enabled Engine. `docker stack deploy` uses the legacy v3 format and does not build service images. Treat placement, routing mesh, updates and rollback as orchestrator-specific; check the target even when fields pass schema checks.

Sources: [Build](https://docs.docker.com/reference/compose-file/build/), [Deploy](https://docs.docker.com/reference/compose-file/deploy/), [Develop](https://docs.docker.com/reference/compose-file/develop/), [Watch](https://docs.docker.com/compose/how-tos/file-watch/), [Swarm stack deployment](https://docs.docker.com/engine/swarm/stack-deploy/).
