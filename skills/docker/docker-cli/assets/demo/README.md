# Disposable local demo

This example serves one static page using Python's development HTTP server. It is for a **verified local, disposable Linux-container Docker Engine** only, not a production deployment. It can pull `docker.io/library/python:3.13-alpine` and create a local image/cache, one container and (with Compose) a project network. The base tag is not an immutable production pin; substitute an approved digest or mirror if your policy requires it. No secrets, host mounts, named volumes or registry pushes are used.

Run from `docker-cli/` in Bash. Use a development terminal without unexpected `DOCKER_HOST`, `DOCKER_CONTEXT`, `DOCKER_CONFIG`, or `BUILDX_BUILDER` overrides. Do not proceed until the endpoint and any builder are known, local and authorized; prefer Engine 28.0.0+ for the loopback publish behavior and verify firewall/routing assumptions. If 18080 is occupied, use a free loopback port and update the matching command/URL. Do not stop another service to free it.

## 1. Verify the endpoint

```bash
CTX=desktop-linux  # Replace with your actual verified local context name.
docker context ls
docker context inspect --format '{{.Endpoints.docker.Host}}' "$CTX"
docker --context "$CTX" version
```

Look for a reachable Linux daemon and a local builder for any build you will run. On environments without Buildx, review the supported local build path instead of using the Buildx example as-is.

## 2. Choose one workflow

### Compose workflow

```bash
PROJECT="docker-cli-demo-$(date +%s)-$$"
dc=(docker --context "$CTX" compose -p "$PROJECT" -f assets/demo/compose.yaml)
"${dc[@]}" config --quiet
```

If validation passes, run:

```bash
"${dc[@]}" up --build -d --wait --wait-timeout 60
"${dc[@]}" ps -a
curl --noproxy '*' --fail --silent --show-error --max-time 5 http://127.0.0.1:18080/
```

If your Compose version does not support the wait flags, use `up --build -d` and check `ps -a` until healthy, with a deadline. Expected: healthy `web` and a page containing `Docker CLI demo is running`. If startup fails, inspect `"${dc[@]}" logs --tail 30 web` and the project state before retrying.

### Standalone build and run

Choose an existing local `BUILDER` and verify it with `buildx inspect "$BUILDER"` without `--bootstrap` first. Use `buildx ls` to discover names only when the broader builder inventory is authorized. Run the build and verify the result is on the intended daemon before starting a container:

```bash
BUILDER="$CTX"  # Docker-driver builders are named after their context, so --load lands on $CTX's daemon. Replace with your verified local builder name.
docker --context "$CTX" buildx inspect "$BUILDER"
DEMO="docker-cli-demo-$(date +%s)-$$"
IMAGE="docker-cli-demo:$DEMO"
docker --context "$CTX" buildx build --builder "$BUILDER" --load --tag "$IMAGE" assets/demo
docker --context "$CTX" image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' "$IMAGE"
```

Only if the build and inspection succeed:

```bash
docker --context "$CTX" container run --detach --pull never --name "$DEMO" \
  --read-only --cap-drop ALL --security-opt no-new-privileges=true \
  --publish 127.0.0.1:18080:8080 "$IMAGE"
docker --context "$CTX" container inspect --format '{{.State.Health.Status}}' "$DEMO"
curl --noproxy '*' --fail --silent --show-error --max-time 5 http://127.0.0.1:18080/
```

Health may initially be `starting`; check again after a few seconds. For a failure, check exact state and a bounded log tail, not an automatic recreate.

## 3. Tear down only your demo

Reconfirm the same context and exact demo project or container. The commands below intentionally remove the demo's container(s) and their writable layers. They do not prune the host or delete volumes.

```bash
# If you chose Compose; use the same Bash array, including the original -p.
"${dc[@]}" ps -a
"${dc[@]}" down
"${dc[@]}" ps -a
```

```bash
# If you chose standalone; verify the exact unique name first.
docker --context "$CTX" container inspect --format '{{.Name}} {{.State.Status}}' "$DEMO"
docker --context "$CTX" container stop "$DEMO"
docker --context "$CTX" container rm "$DEMO"
docker --context "$CTX" container ls -a --filter "name=$DEMO"
```

Local base/demo images and build cache can remain. Do not prune the daemon to remove them. Remove only an exact demo image tag if you deliberately decide it is no longer needed.
