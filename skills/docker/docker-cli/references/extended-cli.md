# Extended Docker CLI families

Use this reference only when the user explicitly names an extended feature or inspection shows the workload belongs to it. Start from `docker <family> --help` and verify installed plugin, version, OS and permissions; do not assume the existence of any optional command.

## Swarm (existing authorized cluster)

- Verify the context addresses the intended manager and confirm cluster status. A healthy local container does not prove a replicated service is healthy. Use read-only `docker --context "$CTX" node ls`, `docker --context "$CTX" service ls`, `docker --context "$CTX" service ps "$SERVICE"`, and `docker --context "$CTX" stack services "$STACK"` as appropriate. Summarize task failures; don't dump cluster names or task logs unnecessarily. Service logs require compatible logging drivers and a bounded window.
- `docker stack deploy` is a cluster-wide mutation and uses the legacy Compose v3 file format, not the full modern Compose spec. Review stack format, registry accessibility from workers, networks, routing mesh exposure, placement and secrets. Build and publish images separately. Don't automatically send registry credentials to agents, enable Swarm, or deploy over an existing stack.
- Use a named service/reviewed stack for an approved rollout. Verify desired vs actual replicas, task failures and external readiness. `docker service rollback SERVICE` reverts a prior service configuration, not volumes, database migrations, registry changes, or a whole-stack rollout. Manager membership, cluster secrets/configs, service and stack removals all require explicit scope confirmation.

## Desktop, plugins and extras

| Family | Use and guardrails |
| --- | --- |
| `docker desktop` | Desktop-specific; check `docker desktop --help`, then `docker desktop status` if supported. A Desktop restart or engine switch disrupts workloads; confirm before changing anything. |
| `docker plugin` | Engine-managed plugins, distinct from CLI plugins such as Compose. Inspect `docker plugin ls` first. Installation or enablement can grant daemon-host access; don't auto-install or approve privilege prompts. |
| `docker scout` | Optional image analysis per organizational policy. Check availability and required authentication; confirm what leaves the host before analyzing a private image. |
| `docker init` | Can generate or modify Docker project files. Review existing files first, don't overwrite them without authorization, and verify the resulting diff. It is not a daemon initializer. |
| `docker manifest` / `docker buildx imagetools` | Prefer approved, explicitly scoped `imagetools inspect` for read-only registry manifest inspection; creation, annotation or publication can modify local or remote state. Verify digest and exact target. |
| Other families | `docker --help` and the official CLI index are the inventory for additional Desktop, experimental, plugin and vendor-specific commands. Do not invent syntax or assume that unsupported plugins are required for core Docker workflows. |

**Official Docker docs:** [CLI command index](https://docs.docker.com/reference/cli/docker/) · [Deploy a Swarm stack](https://docs.docker.com/engine/swarm/stack-deploy/) · [Stack deploy](https://docs.docker.com/reference/cli/docker/stack/deploy/) · [Service rollback](https://docs.docker.com/reference/cli/docker/service/rollback/).
