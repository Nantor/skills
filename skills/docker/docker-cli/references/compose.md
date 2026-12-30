# Docker Compose

Use the plugin form, `docker compose`. `docker-compose` is the legacy standalone form; don't switch to it automatically or assume flag parity. Prefer Compose commands over direct container mutations for services it owns. Always disambiguate project, files and daemon before touching existing workloads.

## Pin project inputs, then validate

From the project directory, the examples assume Bash and an already assigned, verified `CTX`, `PROJECT` and `COMPOSE_PATH`. A Bash array preserves argument boundaries; in PowerShell pass arguments directly or use an array and splatting instead.

```bash
dc=(docker --context "$CTX" compose -p "$PROJECT" -f "$COMPOSE_PATH")
"${dc[@]}" config --quiet
"${dc[@]}" config --services
"${dc[@]}" ps -a
```

- Append every intended override as another `-f` in merge order. Paths in merged files are generally relative to the first file; verify the project directory and any alternate base (`--project-directory`). Use the same approved `--env-file` and `--profile` options for all relevant commands. `-p` wins over `COMPOSE_PROJECT_NAME`, top-level `name`, and directory-derived defaults. Don't invent a different project name when operating on an existing stack. Check `docker --context "$CTX" compose ls -a` if ownership is unclear.
- `config --quiet` validates without printing the rendered model; stderr may still be sensitive. Plain `config` and `config --environment` print resolved values; do not run them where the output reaches the conversation or a log. Limit inspection to `--services`, `--profiles`, or another narrowly needed option where supported, and don't share raw config.
- Distinguish `.env` and CLI `--env-file` for interpolation from service `env_file` and `environment` for the container's environment. Verify precedence on the installed Compose release and use `${VAR:?meaningful error}` for required non-secret values. Runtime credentials belong in an approved secret provider or targeted Compose secrets where appropriate; don't commit source secret files, treat their permissions and host storage carefully, and don't assume local Compose secrets are encrypted by Swarm.
- Review ports, volume sources and external volumes, profiles, dependency conditions and health checks. Services can start in dependency order without being ready; `depends_on` with `condition: service_healthy` waits for a defined dependency healthcheck, not every downstream client path.

## Preview and apply only what was authorized

```bash
# Preview, if the installed plugin supports it; still verifies the actual target.
"${dc[@]}" --dry-run up -d

# Apply after reviewing scope. Can create/recreate services and networks.
"${dc[@]}" up -d --wait --wait-timeout 120

# Verify on the same target.
"${dc[@]}" ps -a
"${dc[@]}" logs --tail 100 --since 15m "$SERVICE"
```

Use `--wait` and timeout only when supported. Without them, poll `ps`/health and check an actual readiness endpoint with a bounded timeout. `--wait` checks running/healthy status; a useful healthcheck and an application-level smoke test are separate concerns. A dry run previews intent; it is not a functional test or an excuse to skip input trust checks. Do not use unreviewed Git/OCI Compose sources on trusted hosts.

- `up` may recreate changed services and preserve mounted volumes. Their writable layers can be replaced. `up -d "$SERVICE"` can include its dependencies; use `--no-deps` only if they are already ready and intentionally out of scope. `up --build` builds before starting; `compose build` builds without starting services, and `compose pull` fetches images without restarting services. `--no-recreate` is not an update strategy; `--force-recreate` can cause avoidable disruption.
- `restart SERVICE` restarts existing containers and does not apply changed configuration. Use targeted `up` to apply approved changes. Capture the previous config and immutable image digests for recovery, plus backups and a migration plan for stateful workloads.
- `exec -T --interactive=false SERVICE COMMAND` is suitable for non-interactive use where supported and uses an existing running container. `run --rm SERVICE COMMAND` creates a one-off container, may start dependencies unless asked not to, and does not publish the service's ports unless `--service-ports` is specified. Both execute code. For a foreground CI stack, `up --exit-code-from SERVICE` implies abort on container exit and cannot be used with detached mode.

## Stop vs remove

| Intent | Command | Consequence |
| --- | --- | --- |
| Stop services without deleting containers | `compose stop [SERVICE...]` | Stops the selected containers. Use `compose start` to restart the existing stopped containers. |
| Remove the project stack | `compose down` | Stops/removes service containers and project networks, not named volumes by default. Anonymous volumes left behind aren't automatically reused on a future `up`. External resources are not removed. |
| Delete stack data or broaden scope | `compose down --volumes`, `--remove-orphans`, or `--rmi local\|all` | `--volumes` removes project-declared named and attached anonymous volumes; external volumes are excluded. Orphans and image removal expand scope in different ways. Verify exact workload/data ownership and confirm before adding any of these flags. `--volumes` deletes data that cannot be recovered: on a remote, shared or production daemon, give the command to the operator instead of running it. |

Sources: [Compose CLI](https://docs.docker.com/reference/cli/docker/compose/), [Config](https://docs.docker.com/reference/cli/docker/compose/config/), [Interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [Up](https://docs.docker.com/reference/cli/docker/compose/up/), [Run](https://docs.docker.com/reference/cli/docker/compose/run/), [Exec](https://docs.docker.com/reference/cli/docker/compose/exec/), [Down](https://docs.docker.com/reference/cli/docker/compose/down/).
