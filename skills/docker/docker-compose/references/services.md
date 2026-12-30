# Service fields: images, processes, dependencies and runtime controls

Paths begin with `services.*`, where `*` is the service name. [I/O and integrations](service-io.md) covers service networking, mounts, configs/secrets, hooks, providers and AI models; [build/deploy/develop](build-deploy-develop.md) covers those three service subsections. Short syntax is not necessarily equivalent to an empty long-form mapping. Check the target CLI for platform and version restrictions.

## Images, processes and identity

| Field path | Shape and meaning |
| --- | --- |
| `services.*.image` | OCI/Docker image reference, e.g. `redis:7-alpine` or `registry.example.com/team/app@sha256:…`. A digest is immutable; a tag can move. An image may be built rather than named explicitly. |
| `services.*.build` | Build context string or mapping. See [build/deploy/develop](build-deploy-develop.md). |
| `services.*.pull_policy` | Common values: `always`, `never`, `missing` (also `if_not_present`), `build`; refresh policies include `daily`, `weekly`, and `every_<duration>` on supporting Compose versions. `missing` can still refresh the `latest` tag. When `image` and `build` coexist, the policy governs pull/build choice. |
| `services.*.platform` | Target OS/architecture[/variant], e.g. `linux/arm64/v8`. Influences image selection and builds. Does not provide emulation by itself. |
| `services.*.command` | String or argument list overriding the image CMD. Null uses the image default; `[]` or `''` clears it. Do not assume Compose adds a shell for a string: request the intended shell explicitly if you need operators or variable expansion. |
| `services.*.entrypoint` | String or argument list overriding the image ENTRYPOINT. Null uses the default; `[]` or `''` clears it. A non-null override also dismisses the image's default CMD; set `command` if arguments are needed. |
| `services.*.container_name` | Fixed name; prevents more than one replica and can collide across projects. For interservice reachability prefer the service DNS name. |
| `services.*.hostname` | Container's hostname. Not a replacement for a service's network alias. |
| `services.*.domainname` | Container's domain name. |
| `services.*.user` | User or UID, optionally with group/GID (`"1000:1000"`). Overrides image default when set. |
| `services.*.group_add` | Extra group names or IDs; affects permission checks on mounted files/devices. |
| `services.*.working_dir` | Overrides image working directory. |
| `services.*.init` | Inject a small init process, if supported, to forward signals and reap children. |
| `services.*.stdin_open` | Keep standard input open (akin to interactive stdin). |
| `services.*.tty` | Allocate a pseudo-TTY; not a readiness or “keep alive” guarantee. |
| `services.*.attach` | Toggle automatic output attachment in Compose on versions supporting the key; not a replacement for logging driver settings. |
| `services.*.stop_signal` | Stop signal; check image defaults and OS support. |
| `services.*.stop_grace_period` | Duration before forced termination, e.g. `30s`; account for graceful shutdown. |
| `services.*.restart` | Runtime restart policy: `no`, `always`, `on-failure[:N]`, `unless-stopped` as supported. Quote `"no"` for YAML portability. Distinct from `depends_on.*.restart` and `deploy.restart_policy`. |
| `services.*.scale` | Default replica count in supporting implementations. Keep consistent with `deploy.replicas` when both are present. |

Example with a container shell and a literal Compose dollar escape:

```yaml
services:
  task:
    image: busybox:1.36
    environment:
      MESSAGE: "hello"
    command: ["/bin/sh", "-c", 'printf "%s\n" "$$MESSAGE"']
```

`$$MESSAGE` passes `$MESSAGE` to the container shell without Compose substituting it from the host.

## Dependencies, profiles and health

| Field path | Shape and meaning |
| --- | --- |
| `services.*.depends_on` | Service-name list or keyed mapping. Short form is ordered startup/shutdown, not readiness. |
| `services.*.depends_on.*.condition` | `service_started`, `service_healthy` or `service_completed_successfully`; use a useful health check or one-shot exit status for the latter two. |
| `services.*.depends_on.*.restart` | Restart a dependent after a Compose-controlled update/restart of the dependency; not the container engine's automatic restart policy. |
| `services.*.depends_on.*.required` | Defaults to true. False allows warning rather than requiring the dependency to be available, where supported. |
| `services.*.healthcheck` | Overrides an image HEALTHCHECK or adds one. Runs inside the target container, so its binaries and credentials must exist there. |
| `services.*.healthcheck.test` | `['CMD', 'program', 'arg']` is exec form; `['CMD-SHELL', '…']` or a string uses the container's default shell. `['NONE']` disables. |
| `services.*.healthcheck.interval` | Time between normal probes. |
| `services.*.healthcheck.timeout` | Per-probe timeout. |
| `services.*.healthcheck.retries` | Consecutive failures before unhealthy. |
| `services.*.healthcheck.start_period` | Initialization grace window; early failures are treated specially. |
| `services.*.healthcheck.start_interval` | Probe interval during initialization; check Compose and Engine availability. |
| `services.*.healthcheck.disable` | Set true to disable an inherited image health check; `extends` has an additional restriction when inheriting this mapping. |
| `services.*.profiles` | List of activation profiles. Services without profiles are normally active. `--profile` or `COMPOSE_PROFILES` activates named profiles. Explicitly targeting a profiled service activates it and its dependencies for that operation, not every service sharing its profile. Ensure referenced profiled dependencies can also be activated. |
| `services.*.extends` | Inherit from a service in the same or another file. See [composition](composition.md); does not import referenced services or resources. |
| `services.*.extends.file` | Optional file holding the service definition; omitted means the current file. Relative paths follow the base Compose file for an extend/patch flow. |
| `services.*.extends.service` | Name of the referenced service. |

Other namespace or service references, such as `network_mode: service:…`, can also affect dependencies. Circular dependencies are invalid. An unhealthy status alone is not a general automatic restart trigger. Applications still need their own bounded connection retry/backoff after startup.

## Environment, labels and logging

| Field path | Shape and meaning |
| --- | --- |
| `services.*.environment` | Mapping (`KEY: value`) or list (`KEY=value`). Bare `KEY` (or a null mapping entry) asks Compose to resolve it; if unresolved, it is unset. `KEY: ""` is explicitly empty. Overrides service `env_file` for the same name, even for intentional empty/unset entries. Quote boolean-looking values. |
| `services.*.env_file` | File path or ordered list of paths/objects. Injects container environment values, not a new project interpolation source. Later entries override earlier ones. |
| `services.*.env_file[].path` | Required file path in the object form. |
| `services.*.env_file[].required` | Defaults true; false permits a missing file on supporting versions. |
| `services.*.env_file[].format` | `raw` on supporting versions preserves characters such as quotes and dollar signs without standard env value parsing/interpolation. |
| `services.*.labels` | Mapping or `key=value` list of container labels. The `com.docker.compose` prefix is reserved. Not image labels or Swarm service labels. |
| `services.*.label_file` | Path or ordered list of label files; later files win; inline `labels` override them. Availability varies by version. |
| `services.*.annotations` | Mapping or `key=value` list of container annotations, where supported; separate from labels. |
| `services.*.logging` | Container logging configuration. Driver availability/options are backend-specific. |
| `services.*.logging.driver` | Logging driver, e.g. `local` or `json-file`. |
| `services.*.logging.options` | Driver option mapping. Use strings where options are string-valued, e.g. `max-size: "10m"`. |

See [composition and environment](composition.md) for the two different precedence rules and `.env` syntax.

## CPU, memory, I/O and process limits

| Field path | Shape and meaning |
| --- | --- |
| `services.*.cpu_count` | Number of usable CPUs, platform-dependent. |
| `services.*.cpu_percent` | Usable CPU percentage, platform-dependent. |
| `services.*.cpu_shares` | Relative CPU scheduling weight; not a hard cap. |
| `services.*.cpu_period` | CFS period in microseconds on supported platforms. |
| `services.*.cpu_quota` | CFS quota in microseconds on supported platforms. |
| `services.*.cpu_rt_runtime` | Real-time CPU runtime, as microseconds or a duration; kernel/daemon support required. |
| `services.*.cpu_rt_period` | Real-time CPU period, as microseconds or a duration; kernel/daemon support required. |
| `services.*.cpus` | Fractional CPU cap, e.g. `0.5`; when both are set, keep consistent with `deploy.resources.limits.cpus`. |
| `services.*.cpuset` | CPU list/range, e.g. `"0,2-3"`. |
| `services.*.mem_limit` | Container memory cap, e.g. `256m`; align with `deploy.resources.limits.memory`. |
| `services.*.mem_reservation` | Soft memory reservation, e.g. `128m`; align with `deploy.resources.reservations.memory`. |
| `services.*.mem_swappiness` | Percentage `0`–`100` controlling anonymous-page swapping on supporting hosts. |
| `services.*.memswap_limit` | Combined memory and swap limit, meaningful with a memory limit. Equal to the memory cap disallows additional swap; `-1` allows host-available swap where supported. |
| `services.*.oom_kill_disable` | Control OOM-killer behavior; use extreme care, as it can affect host reliability. |
| `services.*.oom_score_adj` | OOM selection adjustment (`-1000` to `1000` on Linux). |
| `services.*.pids_limit` | Maximum process count (`-1` for unlimited on supported targets); keep in sync with deploy limits if both set. |
| `services.*.shm_size` | Size of runtime `/dev/shm` (distinct from `build.shm_size`). |
| `services.*.ulimits` | Map of per-limit integers or soft/hard pairs. |
| `services.*.ulimits.*.soft` | Soft value for a named limit. |
| `services.*.ulimits.*.hard` | Hard value for a named limit. |
| `services.*.blkio_config` | Block-I/O controls; requires matching host devices and appropriate support. |
| `services.*.blkio_config.weight` | Relative aggregate block-I/O weight. |
| `services.*.blkio_config.weight_device` | List of per-device weights. |
| `services.*.blkio_config.weight_device[].path` | Device path. |
| `services.*.blkio_config.weight_device[].weight` | Per-device weight. |
| `services.*.blkio_config.device_read_bps` | List of per-device read throughput limits. |
| `services.*.blkio_config.device_read_bps[].path` | Device path. |
| `services.*.blkio_config.device_read_bps[].rate` | Rate in bytes per second (or a supported byte-size string). |
| `services.*.blkio_config.device_write_bps` | List of per-device write throughput limits. |
| `services.*.blkio_config.device_write_bps[].path` | Device path. |
| `services.*.blkio_config.device_write_bps[].rate` | Write-rate limit. |
| `services.*.blkio_config.device_read_iops` | List of per-device read operations-per-second limits. |
| `services.*.blkio_config.device_read_iops[].path` | Device path. |
| `services.*.blkio_config.device_read_iops[].rate` | Read operations per second. |
| `services.*.blkio_config.device_write_iops` | List of per-device write operations-per-second limits. |
| `services.*.blkio_config.device_write_iops[].path` | Device path. |
| `services.*.blkio_config.device_write_iops[].rate` | Write operations per second. |

## Isolation, permissions and devices

| Field path | Shape and meaning |
| --- | --- |
| `services.*.umask` | Initial file creation mask; Compose 5.7.0+ with supporting Engine. Use an explicit octal integer such as `0o027`; omitted/null leaves runtime behavior unchanged. |
| `services.*.read_only` | Make the container root filesystem read-only; individual mounts can still be writable. |
| `services.*.cap_add` | Add OS capabilities; prefer narrowly scoped additions. |
| `services.*.cap_drop` | Remove OS capabilities. |
| `services.*.privileged` | Broad privileges; avoid defaults that depend on it. |
| `services.*.security_opt` | Runtime security options, e.g. `no-new-privileges:true` on supporting backends. |
| `services.*.use_api_socket` | Allows a container to interact with the underlying container-engine API using delegated access; highly sensitive and version-dependent. |
| `services.*.cgroup` | `host`/`private` cgroup namespace selection where supported. |
| `services.*.cgroup_parent` | Parent cgroup placement. |
| `services.*.ipc` | IPC namespace selection, for example `shareable` or `service:worker`. |
| `services.*.pid` | PID namespace selection; host-level sharing changes isolation. |
| `services.*.uts` | UTS namespace mode, e.g. `host` where supported. |
| `services.*.userns_mode` | User namespace mode, variant support depends on runtime. |
| `services.*.isolation` | Container isolation technology such as Windows process/Hyper-V modes; backend-dependent. |
| `services.*.runtime` | Alternate OCI runtime name if configured. |
| `services.*.sysctls` | Map or `key=value` list of namespaced kernel settings. Compose is not a host sysctl editor. |
| `services.*.storage_opt` | Map of driver-specific writable-layer options. |
| `services.*.devices` | Device mappings (`HOST:CONTAINER[:PERMISSIONS]`) or supported CDI selectors; target device/runtime must exist. |
| `services.*.device_cgroup_rules` | List of cgroup device-controller access rules; validate platform support. |
| `services.*.gpus` | `all` or a list of device requests with GPU capability implicit; requires the appropriate host hardware/runtime and Compose version. |
| `services.*.gpus[].capabilities` | Additional driver/device capabilities when supported by the request schema. |
| `services.*.gpus[].driver` | GPU driver name. |
| `services.*.gpus[].count` | Number of requested devices or `all`; do not combine with explicit IDs in a request. |
| `services.*.gpus[].device_ids` | Explicit GPU device IDs. |
| `services.*.gpus[].options` | Driver-specific request options. |
| `services.*.credential_spec` | Windows container credential spec for gMSA. Use only on a supporting target. |
| `services.*.credential_spec.file` | File-backed spec; consult target OS/engine path rules. |
| `services.*.credential_spec.registry` | Windows registry-backed spec. |
| `services.*.credential_spec.config` | Reference to a top-level config for the credential spec. |

Sources: [Service-specific keys](https://docs.docker.com/reference/compose-file/services/), [Shared container fields](https://docs.docker.com/reference/compose-file/container-spec/), [Shared workload fields](https://docs.docker.com/reference/compose-file/workload-spec/), [Docker Compose release notes](https://docs.docker.com/compose/releases/release-notes/).
