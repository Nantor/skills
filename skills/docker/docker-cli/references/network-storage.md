# Docker networking and storage

Examples use variables that must be set to exact, approved names/paths. Add `--context "$CTX"` consistently and verify the endpoint before use.

## Networking: separate listening, discovery, and publishing

1. **App process:** Verify the listener in the container: address, container port, protocol and whether it has started. An app bound only to container loopback generally cannot be reached via a bridge's container IP. App bind address is not the host publish address.
2. **Container-to-container:** Use a user-defined bridge or Compose's project network. Containers on a common user-defined bridge get name/alias DNS; Compose services use service names and **container** ports. Do not hardcode ephemeral container IPs or publish internal service ports to make service DNS work. `localhost` inside a container is normally that container, not the host or a peer service.
3. **Host-to-container:** Inspect published bindings with `docker --context "$CTX" container port "$CONTAINER"`; `EXPOSE` or `--expose` does not publish anything. `-p 127.0.0.1:18080:8080` binds port 18080 on the daemon host loopback to port 8080 in the container under normal bridge/NAT settings. Without the host IP, default publishing typically binds every host interface. `-P` publishes all exposed ports to automatically assigned host ports; avoid it as a default. Changing a run-time port mapping generally requires recreation.
4. **External reachability:** Test from the intended vantage point; on a remote context, your laptop's loopback is not the daemon host. For public reachability, review firewall, routing, authentication and TLS, not just `container port`. Before Engine 28.0.0, same-L2 hosts could reach loopback-published ports; custom routing modes can also change reachability. Do not rely on a port binding alone as the security boundary.

Read-only: `docker --context "$CTX" network ls`; `docker --context "$CTX" network inspect "$NETWORK"` (may reveal internal endpoints); or narrow format `{{.Driver}}`. Mutating: `network create`, `network connect NETWORK CONTAINER`, `network disconnect NETWORK CONTAINER`, `network rm`; inspect affected workloads and confirm changes to existing connectivity. Host/overlay and Windows network behavior differ from the Linux bridge examples; don't silently switch network modes.

## Storage: choose the persistence model before starting

| Type | Semantics | Typical use |
| --- | --- | --- |
| Writable container layer | Survives stop/start, disappears on container removal. | Disposable application scratch; not durable data. |
| Named volume | Docker-managed data, independent of a container's lifecycle. Docker can create a missing named volume on use, potentially obscuring a misnamed volume. | Durable container/application data; backup independently. |
| Bind mount | References a path on the **daemon host** (Docker Desktop has host-sharing integration). Writable by default and can obscure image files at the destination. | Explicit development sources or config, preferably read-only. |
| tmpfs | In-memory mount on supported platforms, not persistent across container stops. | Scratch paths that should not live in an image's writable layer. |

Inspect actual mounts without dumping the full container config:

```bash
docker --context "$CTX" container inspect --format '{{range .Mounts}}{{println .Type .Name .Destination .RW}}{{end}}' "$CONTAINER"
docker --context "$CTX" volume inspect --format '{{.Name}} {{.Driver}}' "$VOLUME"
docker --context "$CTX" container ls -a --filter "volume=$VOLUME" --format '{{.ID}} {{.Names}} {{.Status}}'
```

Explicit mount argument examples (arguments to `container run` or `container create`, before the image):

```bash
--mount "type=volume,src=$VOLUME,dst=/var/lib/app"
--mount "type=bind,src=$SOURCE_DIR,dst=/app/config,readonly"
```

Use an existing absolute daemon-side source path for the bind. By default `--mount` errors when a bind source is missing, whereas `-v` can silently create a directory. An empty volume can be initialized from the image directory unless `volume-nocopy` is used. For permission problems, inspect numeric UID/GID, user mapping, host ACLs, Desktop sharing/rootless constraints and any required SELinux labeling. Do not solve these with a blanket permission change. Recursive read-only bind behavior varies by Linux kernel; don't equate the flag with secrecy or access isolation.

## Preserve and recover data

1. Identify actual mounts and writable-layer state; record app version, volume name, storage driver, destination and owner. Check Compose declarations for project-managed vs external volumes; include any storage used by other hosts or services.
2. Prefer the application's supported dump/snapshot tool for a live database. For filesystem archives, establish write quiescence or a consistent snapshot, use a policy-approved helper and separate restricted output location, and verify the volume name to avoid accidentally archiving an empty newly created volume. A bind mount, `docker commit`, and `docker image save` are not volume backups.
3. Validate the backup and test restoration into a **different** named volume in a disposable environment before replacement; verify permissions, data integrity and app startup. Only restore over an existing dataset after explicit approval and a recovery plan. Data removed by `volume rm` or a volume prune cannot be recovered. Do not run either on a remote, shared or production daemon; give the reviewed command to the operator who owns it. On a verified local, non-shared development daemon, remove a volume only by exact name, after the user confirms it and confirms the data is disposable or backed up.

Sources: [Bridge driver](https://docs.docker.com/engine/network/drivers/bridge/), [Port publishing](https://docs.docker.com/engine/network/port-publishing/), [Volumes and backup](https://docs.docker.com/engine/storage/volumes/), [Bind mounts](https://docs.docker.com/engine/storage/bind-mounts/), [Container list filters](https://docs.docker.com/reference/cli/docker/container/ls/).
