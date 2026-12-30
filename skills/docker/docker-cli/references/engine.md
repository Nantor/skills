# Docker Engine and container operations

Examples use Bash/POSIX-style variable assignment; set `CTX` and any resource variables to verified, nonempty names or IDs first. Native Docker arguments are almost the same in PowerShell, but use `$ctx = 'verified-context-name'` and PowerShell-appropriate quoting and exit handling. Platform settings and flags depend on the **daemon** OS, not the shell OS.

## Target and capability checks (read-only)

```bash
command -v docker

docker --version
docker context ls
docker context show
docker context inspect --format '{{.Endpoints.docker.Host}}' "$CTX"
docker --context "$CTX" version
```

Inspect the endpoint locally; don't publish sensitive hostnames, paths or full context exports. `docker --version` is a CLI check only. `docker version` also queries the server and shows API versions; `DOCKER_API_VERSION` overrides negotiation. `docker --context "$CTX" info --format '{{.OSType}}/{{.Architecture}}'` gives engine OS/architecture without dumping all configuration. CLI variables and options can override defaults, and different `DOCKER_CONFIG` directories can define different contexts with the same name. If a host override is set, verify its effect or clear it only in an isolated shell when deliberately using a named context. Don't silently change the user's target, `docker context use` selection, or system permissions. Remote access should use policy-approved SSH or mutually authenticated TLS. Control of a conventional rootful daemon can amount to host-level control.

## Observe a single container

```bash
docker --context "$CTX" container ls -a --format 'table {{.ID}}\t{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
docker --context "$CTX" container inspect --format 'status={{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}{{if .State.Health}} health={{.State.Health.Status}}{{end}}' "$CONTAINER"
docker --context "$CTX" container logs --since 30m --tail 100 --timestamps "$CONTAINER"
docker --context "$CTX" container stats --no-stream "$CONTAINER"
docker --context "$CTX" container port "$CONTAINER"
```

- For approved inventory queries, add supported `container ls --filter` selectors (for instance `--filter status=exited`); name filters may partially match, so verify exact identity before action.
- Prefer narrow `--format` fields. `{{json .}}` or `--format json` is useful only when the specific command supports it and the full object is safe. Do not assume JSON results are always a single array. Do not dump `.Config.Env`, `container top` arguments, health command output, or logs into shared transcripts without review.
- `logs` is for container stdout/stderr as made available by its logging configuration. `--details` can expose additional metadata. `--follow`, `stats` without `--no-stream`, and `docker events` without `--until` can block. For recent container events, set both `--since` and `--until` and add an exact `--filter "container=$CONTAINER"`; the event backlog is limited. A stats sample cannot prove past resource use.
- More probes as needed: `container top` (process list), `container diff` (writable-layer changes, not a backup), `image ls --digests`, `image inspect`, and `network` or `volume` inspection. Avoid full output from private workloads.

## Lifecycle and basic use

| Intent | Command family | Key behavior |
| --- | --- | --- |
| Make a new container | `container create` / `container run` | `create` does not start it. `run` creates and starts it; `-d` detaches. Options go before the image; trailing arguments are for the container. Run can pull a missing image by default; `--pull never` is appropriate after verifying a trusted local image. `--rm` removes a disposable container on exit; don't use it when the stopped container is needed for evidence. |
| Start an existing one | `container start NAME` | Reuses existing configuration. Cannot apply a new image, port map, volume mount or environment values. |
| Stop or restart | `container stop NAME`, `container restart NAME` | Stop uses the configured stop signal and grace period before forced termination. Restart does not replace the image or apply config changes. Verify downtime and readiness. |
| Execute a known command | `container exec NAME EXECUTABLE ARG...` | Starts a process in an already running container. Do not assume an image has a shell; avoid `-it` in unattended execution. Use exact non-shell argv where possible. Check `--user` only when necessary; do not switch to root by default. |
| Copy an approved artifact | `container cp NAME:/path ./dest` or `container cp ./src NAME:/path` | Writes to the destination and can transfer sensitive data. Verify file ownership, path scope and overwrite behavior before use. Don't copy credentials or entire filesystems by default. |
| Remove a stopped container | `container rm NAME` | Removes its writable layer. Default removal leaves volumes; `-v` also targets associated anonymous volumes. Confirm what holds data. Avoid `rm -f` for normal operations. |

For Linux images, prefer a known non-root image user where supported; use targeted resource limits and the minimum mounts, capabilities and published ports. Compatibility-check `--read-only`, optional tmpfs for necessary write paths, and `--security-opt no-new-privileges=true` instead of granting broad access when an app fails. Changing hardening settings can break workloads: test in an isolated environment first. Avoid shell-form wrappers that prevent the actual app from receiving signals; use exec-form startup and consider `--init` when reaping needs it. See the [local example](../assets/demo/README.md).

## Understand disk use before cleaning

```bash
docker --context "$CTX" system df -v
docker --context "$CTX" container ls -a
docker --context "$CTX" image ls --digests
docker --context "$CTX" volume ls
```

Do not sum image sizes naively: layers can be shared. Separate image/build-cache use from volumes, writable layers, logging-driver files, and host filesystem issues. Inspect Buildx cache on the actual builder with `docker buildx du --builder "$BUILDER"` where supported. Prefer removal of reviewed, explicitly identified resources over broad prune. Check workload ownership, rollback image availability, and tested backups before removal; “unused by Docker” does not mean “unneeded.”

Prune acts on the whole daemon. On a remote, shared or production daemon, do not run any prune or volume removal: hand the reviewed command to the operator who owns the daemon. On a verified local, non-shared development daemon, run one only after the user confirms the listed resources and that the data is disposable or backed up.

| Prune family | Scope to verify before confirmation |
| --- | --- |
| `container prune` / `network prune` | Stopped containers / unused networks on the daemon; not just your current project. |
| `image prune` | Dangling images; `-a` includes images not referenced by any container. `image rm REF` is more targeted and may just untag a shared image. |
| `volume prune` | Current command reference: unused anonymous local volumes; `--all` includes unused named local volumes. Verify installed API/flags and never infer a volume's importance from attachment state. |
| `builder prune` / `buildx prune` | Build cache, potentially for other builds. Pin the intended builder for Buildx and check cache impact. |
| `system prune` | Daemon-wide unused resources including stopped containers, unused networks, dangling images and unused build cache; `-a` expands image removal, `--volumes` includes unused anonymous volumes. Do not use as a default fix. |

Sources: [CLI](https://docs.docker.com/reference/cli/docker/), [Contexts](https://docs.docker.com/engine/manage-resources/contexts/), [Daemon access](https://docs.docker.com/engine/security/protect-access/), [Version](https://docs.docker.com/reference/cli/docker/version/), [Run](https://docs.docker.com/engine/containers/run/), [Logs](https://docs.docker.com/reference/cli/docker/container/logs/), [System prune](https://docs.docker.com/reference/cli/docker/system/prune/), [Volume prune](https://docs.docker.com/reference/cli/docker/volume/prune/).
