# Troubleshooting Docker

Confirm the context and workload first. Use the least invasive test that separates likely causes. The same symptom can have different causes on Linux Engine, Docker Desktop, a remote daemon, and CI. Keep raw logs and private file paths out of shared conversations.

| Symptom | First checks and decision |
| --- | --- |
| `docker: command not found` | Check installed CLI and PATH in this execution environment (not on the user's assumed host). Explain when the agent sandbox has no Docker. Don't install packages or switch runtimes without approval. |
| `Cannot connect to the Docker daemon`, socket permission denied, TLS/SSH error | `docker --version`, local context inspection, then `docker --context "$CTX" version`. Check Desktop/Engine state, authorized socket access, context mismatch, SSH/TLS trust and client config. Escalate to the owner if permissions are missing; do not broaden socket mode, disable TLS, or silently add `sudo`. |
| Container exits, restarts, or is unhealthy | `container ls -a`, selected `.State` fields and nearby bounded logs. Distinguish app exit vs OOM/signal vs healthcheck failure; verify entrypoint, dependencies, permissions and readiness. Exit `137` can mean SIGKILL, including but not limited to OOM; check `.State.OOMKilled` and relevant host evidence. An unhealthy status alone is not necessarily a restart cause. |
| `No such container` or `No such image` | Check the exact context, resource type and identifier (container vs image vs Compose service). Check `container ls -a` and `image ls --digests`. A Buildx cache result may never have been exported to the expected daemon. Don't blindly recreate or pull. |
| Port already in use; HTTP unreachable | Check `container port`, existing containers and the actual daemon-side listener, then app bind address and TCP/UDP mapping. Test from the client side of the issue. A successful in-container probe can still coexist with failed host networking. Do not widen binding or stop the process using the port without approval. |
| Compose peer can't resolve service | Check exact project, active profiles, service name and networks. Use the peer's container port rather than its host port; make sure both services share a network. Use a trusted diagnostic process only if needed and authorized; it may require `exec` or a new container. |
| Missing or unwritable mount data | Check daemon-side source, destination and actual mount type, whether it hides pre-existing image files, Docker Desktop sharing and UID/GID mappings. Verify named volume and actual dataset before any repair. |
| Pull/push `unauthorized`, `denied`, or tag not found | Confirm fully qualified image ref, namespace, permissions and the active credential helper. Distinguish wrong resource from auth scope, missing tag or registry rate limit. Verify proxy and CA trust without exposing or bypassing it. Use a scoped token via an approved provider. |
| `exec format error` or `no matching manifest` | Compare Engine OS/arch, image metadata, remote manifest platform and builder output. A script can also fail from the wrong interpreter, missing shebang, CRLF or missing execute bit. Don't enforce a foreign platform without verifying runtime support. |
| Build fails at `COPY`, hangs, or output is missing | Check directory argument, Dockerfile path, ignore files, builder, platform and exporter. Use `--progress=plain` if necessary and redact logs. For missing local images, verify the output target and daemon before rebuilding. |
| `no space left on device` | Use `system df -v` to distinguish images, volumes and cache; check host disk/inodes and logs with approved tools. Shared layers complicate apparent reclaimable size. Plan minimal approved cleanup or capacity changes instead of broad prune. |

## Example: failed service, evidence-first

1. Fix the exact `CTX` and Compose inputs; list with `docker ... compose ... ps -a` to include exited containers and identify the failing service/container.
2. Inspect only state, exit code, OOM flag and health status. Collect a log tail with a time window. If stats are needed, request a single sample, not an open-ended stream.
3. Report the best-supported cause and the next discriminating check. For example: “Exit 137 and OOMKilled=true point to memory pressure in this exit; check the configured limit and workload metrics before increasing it.” Do not claim which line or setting caused a problem without evidence.
4. Propose the smallest fix, capture rollback inputs if changes are requested, and recheck app readiness after any authorized action. If the sandbox cannot reach the daemon, provide the exact commands and ask for sanitized outputs instead.

**Companion guides:** [Engine and containers](engine.md) · [Networking and storage](network-storage.md) · [Compose](compose.md) · [Build and registry](build-registry.md).
