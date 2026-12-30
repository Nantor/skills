# Top-level resources

Compose logical resource keys are how services refer to resources. The `name:` property identifies the real resource on the backend where the target supports it; an explicit name is generally not automatically project-prefixed. For an external resource, provision it outside the project and use only identity options such as `name:` with `external: true`; incompatible create-time settings can invalidate the model. Do not change a production resource's identity without reviewing data retention and rollback.

## Networks

| Field path | Shape and meaning |
| --- | --- |
| `networks.*.name` | Explicit platform network name, not scoped by the project. |
| `networks.*.driver` | Network driver, e.g. `bridge` on a single Docker host or `overlay` with supporting Swarm setup. Unavailable drivers fail on the target. |
| `networks.*.driver_opts` | Driver-specific key/value options; verify allowed keys/values and host scope. |
| `networks.*.attachable` | Allow standalone containers to attach where the driver/backend supports it. |
| `networks.*.internal` | Create a network isolated from external connectivity; does not prevent egress via a different network. |
| `networks.*.enable_ipv4` | Enable/disable IPv4 address assignment where supported. |
| `networks.*.enable_ipv6` | Enable IPv6 address assignment; requires a supporting driver/backend. |
| `networks.*.ipam` | IP address management settings. |
| `networks.*.ipam.driver` | IPAM driver. |
| `networks.*.ipam.options` | Driver-specific IPAM option map. |
| `networks.*.ipam.config` | List of configured subnet/pool objects. |
| `networks.*.ipam.config[].subnet` | Network CIDR, e.g. `192.0.2.0/24` for illustration. Choose a real non-conflicting range on the target. |
| `networks.*.ipam.config[].ip_range` | IPAM allocation subrange inside the subnet. |
| `networks.*.ipam.config[].gateway` | Configured network gateway address. |
| `networks.*.ipam.config[].aux_addresses` | Mapping of named auxiliary IP addresses for driver/IPAM use. |
| `networks.*.labels` | Network metadata, map or `key=value` list. |
| `networks.*.external` | Look up an existing network rather than creating it. Prefer a boolean and separate `name:` instead of the legacy object form. |
| `networks.*.external.name` | Legacy nested name accepted by some schema/CLI versions; migrate to sibling `name:`. |

To customize the implicit network, declare `networks: {default: …}`. For a shared external network, use e.g. `networks: {shared: {external: true, name: team-network}}` and attach services to `shared`. Services in different projects do not automatically share a network just because the logical resource key matches.

## Volumes

| Field path | Shape and meaning |
| --- | --- |
| `volumes.*.name` | Explicit platform volume name. Useful for fixed/shared identity; risk of unintended cross-project sharing. |
| `volumes.*.driver` | Named platform volume driver (`local` is a common default). |
| `volumes.*.driver_opts` | Driver-specific key/value options. Some options make nominal volumes depend on host paths or storage servers. |
| `volumes.*.labels` | Volume metadata as a map or list; not a mount option. |
| `volumes.*.external` | Existing platform-managed volume; Compose neither creates nor normally removes it as a project resource. Prefer boolean plus sibling `name:`. |
| `volumes.*.external.name` | Legacy nested external name; migrate to sibling `name:`. |

An empty logical declaration (e.g. `volumes: {db-data: {}}`) lets Compose choose platform defaults. It doesn't mount anything until a service references it. Project-managed volumes normally persist across container recreation; removing volumes is an explicit, potentially destructive operation. Named volumes, anonymous volumes and bind mounts have different lifecycle and portability characteristics.

## Configs and secrets

| Field path | Shape and meaning |
| --- | --- |
| `configs.*.name` | Explicit platform config identity. |
| `configs.*.file` | Load config payload from a file. |
| `configs.*.environment` | Read payload from a named environment variable where supported, not from an arbitrary inline component. |
| `configs.*.content` | Inline payload, often a block scalar; ordinary Compose interpolation can apply. Use for non-secret data only. |
| `configs.*.external` | Refer to a config already managed by the target. Existence and local backend support must be checked. |
| `configs.*.external.name` | Legacy external-name object form; prefer sibling `name:`. |
| `configs.*.labels` | Metadata where the backend represents configs as named objects. |
| `configs.*.template_driver` | Backend-specific templating option; not a portable way to guarantee rendered contents. |
| `secrets.*.name` | Explicit platform secret identity. |
| `secrets.*.file` | Load a secret from a host-side file. Protect the file outside Compose as well. |
| `secrets.*.environment` | Read a named environment variable using an implementation that supports environment-sourced secrets; not a portable `docker stack deploy` feature. |
| `secrets.*.external` | Look up a secret outside the project on a target that supports it; Compose does not create the external secret. |
| `secrets.*.external.name` | Legacy external-name object form; prefer sibling `name:`. |
| `secrets.*.labels` | Metadata only; do not put secret values in labels. |
| `secrets.*.driver` | Backend-specific secret driver, not necessarily implemented by local Docker Compose. |
| `secrets.*.driver_opts` | Driver-specific key/value options; do not put raw credentials here unless the target documents secure handling. |
| `secrets.*.template_driver` | Backend-specific templating field; verify support before use. |

Choose a single source for each resource. Example: `secrets: {db-password: {file: ./secrets/db-password.txt}}`, plus `secrets: [db-password]` on the service. Let the app read `/run/secrets/db-password` or use its documented file-based credential setting. Keep the backing file out of source control, protect its host permissions, and never share rendered configs or logs containing sensitive content. `configs` do not provide confidentiality. A local file-backed Compose secret mount is not the same as a cluster-managed encrypted secret.

## Models

| Field path | Shape and meaning |
| --- | --- |
| `models.*.model` | Model artifact/reference to run through a supported provider such as Docker Model Runner. The artifact naming syntax, availability and lifecycle are backend-specific. |
| `models.*.context_size` | Optional model context-window setting; supported ranges and units depend on the model runtime. |
| `models.*.runtime_flags` | Optional list of model-runtime arguments. Validate against the runner and model; not Compose CLI flags. |

A model definition is not a normal container definition. Attach it in `services.<name>.models` with a list entry or mapping, optionally overriding endpoint/model-ID environment variable names with `endpoint_var`/`model_var`. Confirm artifact availability, runtime configuration and resource requirements independently of YAML validation.

Sources: [Networks](https://docs.docker.com/reference/compose-file/networks/), [Volumes](https://docs.docker.com/reference/compose-file/volumes/), [Configs](https://docs.docker.com/reference/compose-file/configs/), [Secrets](https://docs.docker.com/reference/compose-file/secrets/), [Models](https://docs.docker.com/reference/compose-file/models/).
