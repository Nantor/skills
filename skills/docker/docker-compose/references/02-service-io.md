# Service networking, mounts and integrations

## Network attachment and discovery

| Field path | Shape and meaning |
| --- | --- |
| `services.*.networks` | List of logical network names or mapping from names to per-attachment settings. With neither `networks` nor a special `network_mode`, Compose uses its `default` network. |
| `services.*.networks.*.aliases` | Network-scoped alternate DNS names. A shared alias need not resolve deterministically to one service. |
| `services.*.networks.*.use_service_name_alias` | Boolean, default true. Disable implicit service-name advertisement on this network only; explicit aliases still work. Requires Compose 5.7.0+. Not an isolation control. |
| `services.*.networks.*.interface_name` | Request a specific interface name in the container; newer Compose support required. |
| `services.*.networks.*.ipv4_address` | Static IPv4 address; the declared network IPAM subnet must cover it. |
| `services.*.networks.*.ipv6_address` | Static IPv6 address; enable IPv6 and configure suitable IPAM. |
| `services.*.networks.*.link_local_ips` | Link-local addresses to set on that attachment, backend-dependent. |
| `services.*.networks.*.mac_address` | Per-network MAC address on supporting targets. |
| `services.*.networks.*.driver_opts` | Map of options for this network attachment, not the network-level driver options. |
| `services.*.networks.*.gw_priority` | Highest gateway priority selects the default gateway. Version/backend support applies. |
| `services.*.networks.*.priority` | Attachment ordering preference; not a promise about interface numbering or default routing. |
| `services.*.network_mode` | Share or select a network namespace, e.g. `none`, `host`, `service:NAME`, `container:NAME`. Do not also set `networks`. Host mode changes isolation and is incompatible with publishing container ports. Support varies by OS/runtime.  Docker also supports `bridge` for its default bridge, not the Compose project's default network. |
| `services.*.mac_address` | Service/container MAC; rejected or constrained on some newer Engines. Prefer the per-attachment setting if available. |
| `services.*.links` | Legacy list of service names or `SERVICE:ALIAS`. Not needed for ordinary service DNS; not a substitute for a shared network. |
| `services.*.external_links` | Link to containers outside this application where supported; external networking and discovery must already work. |
| `services.*.dns` | Custom DNS server, or list of servers. |
| `services.*.dns_opt` | List of resolver options. |
| `services.*.dns_search` | Custom DNS search domain, or list of domains. |
| `services.*.extra_hosts` | Static host-to-IP mappings, either a map or a list such as `['demo.test=192.0.2.10']`. This is host-entry configuration, not dynamic service discovery. |

## Ports

| Field path | Shape and meaning |
| --- | --- |
| `services.*.expose` | List of container ports/ranges, optionally with protocol. Does not publish to the host or act as a firewall. A process must actually listen and peers must share a network. |
| `services.*.ports` | List of short mappings or long objects for host publication. Short: `[HOST_IP:][HOST_PORT:]CONTAINER_PORT[/PROTOCOL]`; quote whole strings, and use brackets for a literal IPv6 host in short form. Use equal-sized ranges for explicit short-form range mappings. Omitting the host port can allocate one dynamically. |
| `services.*.ports[].name` | Human-readable mapping name, where supported. |
| `services.*.ports[].target` | Container port. |
| `services.*.ports[].published` | Host port or supported host range; write it as a quoted string in long syntax. |
| `services.*.ports[].host_ip` | Host binding address (e.g. `127.0.0.1`). Some backends do not support it. Omitting the address commonly makes a port broadly reachable. |
| `services.*.ports[].protocol` | Transport protocol, ordinarily `tcp` or `udp`; default TCP. |
| `services.*.ports[].app_protocol` | Application protocol hint such as `http` for capable implementations. Does not add TLS or enforce the protocol. |
| `services.*.ports[].mode` | `ingress` or `host` publishing intent on supporting orchestrators. This is distinct from `network_mode: host`. |

```yaml
services:
  web:
    image: nginx:alpine
    ports:
      - name: local-http
        target: 80
        published: "8080"
        host_ip: 127.0.0.1
        protocol: tcp
```

From a peer on the same project network, use `http://web:80`. From the Docker host, use `http://127.0.0.1:8080` with this binding. A remote Docker context publishes on that context's host, not necessarily on the machine running the CLI.

## Filesystems and mounts

| Field path | Shape and meaning |
| --- | --- |
| `services.*.volumes` | List of service mounts. Short syntax: `[SOURCE:]TARGET[:MODE]`. Named volume sources need a top-level declaration; bind sources are paths (use `./` or `../` for relative paths to distinguish them); omit source for an anonymous volume. Common modes: `ro`, `rw`, and backend-specific SELinux `z`/`Z`. |
| `services.*.volumes[].type` | Long-form mount kind: `bind`, `volume`, `tmpfs`, plus version/platform-dependent `image`, `npipe` and `cluster`. Do not assume the target implements every schema enum. |
| `services.*.volumes[].source` | Host path, volume name, image reference or other type-specific source. Omit for an anonymous volume or tmpfs. |
| `services.*.volumes[].target` | Path inside the container. Use an absolute path appropriate to the container OS. |
| `services.*.volumes[].read_only` | Make the mount read-only for the container. Does not make the source immutable elsewhere. |
| `services.*.volumes[].consistency` | Platform-specific consistency hint; may have no effect. |
| `services.*.volumes[].bind` | Bind-only options. |
| `services.*.volumes[].bind.propagation` | Bind propagation policy, e.g. `rprivate`; requires OS/runtime support. |
| `services.*.volumes[].bind.create_host_path` | Make the source directory if missing; explicitly use `false` when a missing source should be an error. Short syntax can create a directory, even where you intended a file bind. |
| `services.*.volumes[].bind.recursive` | Schema/release-notes option for including submounts: `enabled`, `disabled`, `writable`, `readonly`; kernel and Engine support vary. |
| `services.*.volumes[].bind.selinux` | `z` (shared) or `Z` (private) relabeling where supported. Host-side effects require care. |
| `services.*.volumes[].volume` | Named/anonymous volume options. |
| `services.*.volumes[].volume.labels` | Present in the schema; prefer top-level volume `labels` for portable named-volume metadata. |
| `services.*.volumes[].volume.nocopy` | Do not populate an initially empty volume from the container's mountpoint contents. |
| `services.*.volumes[].volume.subpath` | Use a subdirectory within the volume on supporting targets; the backend can require it to exist. |
| `services.*.volumes[].tmpfs` | In-memory mount options on supporting platforms. |
| `services.*.volumes[].tmpfs.size` | Mount limit in bytes or a supported size string. |
| `services.*.volumes[].tmpfs.mode` | File mode in octal notation; check exact YAML scalar type with the target. |
| `services.*.volumes[].image` | Image mount options; requires suitable Compose and Engine support. |
| `services.*.volumes[].image.subpath` | Select a subdirectory of the image mount. |
| `services.*.tmpfs` | Container path or list of tmpfs mounts; compact path/options syntax is target-dependent. For explicit size/mode prefer long `volumes` syntax where available. |
| `services.*.volumes_from` | Mount another service's or container's volumes; append `:ro`/`:rw`, and use `container:` for an external container reference where supported. Prefer explicit shared named volumes in new files. |

Relative builds and binds have different path rules from remote Docker daemon paths. Verify project/daemon location. A mount also hides any image contents at its target; an empty mount is not proof that the image shipped no files.

## Consuming configs and secrets

Declarations under top-level `configs` or `secrets` do not grant access. Grant only the named resources each service requires. See [top-level definitions](04-resources.md) for source options.

| Field path | Shape and meaning |
| --- | --- |
| `services.*.configs` | List of config names or long grants. Short syntax normally mounts `/<config-name>` for Linux or a backend-appropriate Windows path. |
| `services.*.configs[].source` | Logical top-level config name. |
| `services.*.configs[].target` | Name/path at which the config is presented in the container. |
| `services.*.configs[].uid` | Owner UID, usually expressed as a quoted numeric string. |
| `services.*.configs[].gid` | Owner GID, usually expressed as a quoted numeric string. |
| `services.*.configs[].mode` | Requested permissions (default commonly `0444`); a writable bit does not make a config writable. |
| `services.*.secrets` | List of secret names or long grants. Short syntax commonly exposes `/run/secrets/<secret-name>` in Linux containers. The application must read the file; no environment variable is automatically set. |
| `services.*.secrets[].source` | Logical top-level secret name. |
| `services.*.secrets[].target` | Custom target filename or supported absolute container path. |
| `services.*.secrets[].uid` | Requested owner UID, usually quoted. |
| `services.*.secrets[].gid` | Requested owner GID, usually quoted. |
| `services.*.secrets[].mode` | Requested file permissions (commonly default `0444`); write bits are not honored as ordinary writable permissions. |

Local Docker Compose may implement file-backed secrets/configs as bind mounts and not apply the requested `uid`, `gid` or `mode` overrides. Verify actual permissions. Service secrets and `build.secrets` are separate grants; one does not imply the other.

## Lifecycle hooks, providers and models

| Field path | Shape and meaning |
| --- | --- |
| `services.*.pre_start` | Sequence of ephemeral init containers that must finish before the service starts. Uses shared container fields, not workload fields. |
| `services.*.post_start` | List of container commands to run after starting, where supported. Timing relative to the main process is not guaranteed; not a readiness mechanism. |
| `services.*.post_start[].command` | Required command for the hook. Specify shell behavior explicitly if needed. |
| `services.*.post_start[].user` | User for the hook. |
| `services.*.post_start[].privileged` | Run the hook with elevated privileges, if authorized and supported. |
| `services.*.post_start[].working_dir` | Working directory for the hook. |
| `services.*.post_start[].environment` | Hook-specific environment overlay, inherited from the service when not overridden. |
| `services.*.pre_stop` | List of commands before a Compose-controlled stop; will not generally run when a container exits itself or is abruptly killed. |
| `services.*.pre_stop[].command` | Required command for the hook. |
| `services.*.pre_stop[].user` | User for the hook. |
| `services.*.pre_stop[].privileged` | Hook privilege control. |
| `services.*.pre_stop[].working_dir` | Hook working directory. |
| `services.*.pre_stop[].environment` | Hook-specific environment overlay. |
| `services.*.provider` | Delegate lifecycle of a service to an external provider on supporting Compose versions. A provider-managed service is not an ordinary container definition. Treat provider code as executable and verify its provenance before applying. |
| `services.*.provider.type` | Required provider type/identifier. Check which provider implementation is selected. |
| `services.*.provider.options` | Provider-specific option mapping; there is no generic portable meaning for the option keys. |
| `services.*.models` | List of logical model names or mapping with per-model bindings. Requires an implementation and backend that support model resources. |
| `services.*.models.*.endpoint_var` | Override the variable name provided to the service for the serving endpoint. |
| `services.*.models.*.model_var` | Override the variable name provided for the model ID. |

Provider outputs can be exposed to dependents as prefixed environment variables in supporting implementations. For model-related generated variables, use explicit bindings rather than assuming a naming convention. Check provider/model behavior against the specific implementation, especially when credentials or remote resources are involved.

### Init containers and model bindings

- `pre_start` (Docker Compose 5.3.0+) runs after dependency conditions are satisfied and before the main process starts. Steps inherit unspecified container fields; overrides follow Compose merge rules. Failed steps gate startup; successful unchanged steps are normally skipped on subsequent `up`/runtime restart and can rerun on service recreation. The specification defines `pre_start[].per_replica`, default `false`, but Docker’s [init container guide](https://docs.docker.com/compose/how-tos/init-containers/) says `true` is not supported yet. Use a shared named volume or bind mount for output; single shared init steps cannot address replica-local anonymous volumes or tmpfs.
- Prefer setting both `endpoint_var` and `model_var` explicitly. Docker shows normalized key defaults with `_URL` and `_MODEL` suffixes in its model guide, while the general specification describes the plain normalized key for the model identifier. A supported model runner is also required.
- Docker Compose ignores `uid`, `gid`, and `mode` for file-backed config/secret mounts. Docker documents these controls for environment-backed secrets; do not assume identical permission handling across sources or platforms.

Sources: [Service-specific keys](https://docs.docker.com/reference/compose-file/services/), [Shared container fields](https://docs.docker.com/reference/compose-file/container-spec/), [Shared workload fields](https://docs.docker.com/reference/compose-file/workload-spec/), [Docker Compose release notes](https://docs.docker.com/compose/releases/release-notes/).
