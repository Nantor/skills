# Example projects

Run these checks from the `docker-compose/` skill root, with a trusted local checkout. All sample commands below are file-model checks; none deploys containers. Preview rendered output only with test data. Version-dependent features are labeled. The examples are illustrative, not production presets.

## 1. Publish a local-only port and mount a config

- [`local/compose.yaml`](local/compose.yaml), [`local/index.html`](local/index.html), and [`local/demo.env`](local/demo.env)
- Default profile: `web` is present and `debug` is not. With the supplied env file, the web port binds to `127.0.0.1:8080` and maps to container port 80. The config is mounted as the webpage. The debug service, when enabled, uses `web:80` on the project network, not the published host port.

```shell
docker compose --env-file assets/local/demo.env -f assets/local/compose.yaml config --quiet
docker compose --env-file assets/local/demo.env -f assets/local/compose.yaml --profile debug config --services
```

## 2. Replace a port rather than append one

- [`local/overlay.yaml`](local/overlay.yaml) supplies `!override` (Docker Compose 2.24.4+). With the example defaults, the effective list has only `127.0.0.1:9080` to container port 80; there is no port 8080 left. With a plain list and no tag, both ports would remain.

```shell
docker compose --env-file assets/local/demo.env -f assets/local/compose.yaml -f assets/local/overlay.yaml config
```

## 3. Include a separate module and wait for health

- [`modules/compose.yaml`](modules/compose.yaml) and [`modules/cache/compose.yaml`](modules/cache/compose.yaml)
- The effective model has `client` and `cache`; `client` has a `service_healthy` dependency on `cache`. The cache's `./runtime.env` resolves next to its module file, not next to the root file. Requires Compose with `include` support (2.20.0+).

```shell
docker compose -f assets/modules/compose.yaml config --quiet
```

## 4. Build locally and define a watch rule

- [`watch/compose.yaml`](watch/compose.yaml), [`watch/Dockerfile`](watch/Dockerfile), and [`watch/public/index.html`](watch/public/index.html)
- The build context is `assets/watch`. `develop.watch` syncs the public folder into `/www` and rebuilds on Dockerfile changes when watch is started separately. The service's container port is 8080 and the published port binds to loopback only. Live watch file sync (`sync` actions) requires Docker Compose 2.22.0+ **and Docker Engine 28.0.0+**; older Engine versions fail to copy synced files into images that run as a numeric UID/GID, such as this fixture's busybox image.

```shell
docker compose -f assets/watch/compose.yaml config --quiet
```

For experimental job syntax, see the example in [Jobs](../references/08-jobs.md).
