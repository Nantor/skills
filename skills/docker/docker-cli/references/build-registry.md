# BuildKit, Buildx and registries

## Before a build

- Verify the Docker context **and** the Buildx builder. Builders can use separate, remote or multi-node endpoints. Use `docker --context "$CTX" buildx inspect "$BUILDER"` to identify the named builder’s driver and endpoint. Use the broader `buildx ls` inventory only if checking endpoints for other configured builders is in scope. `inspect --bootstrap` can start/bootstrap the selected builder; treat that as a change. Check `BUILDX_BUILDER` and use `--builder "$BUILDER"` for a known builder. Don't automatically create/use a new builder or install emulation.
- Review Dockerfile, frontend, base images, packages/scripts, target stage, `.dockerignore` and any named contexts. `-f` chooses the Dockerfile; the final argument chooses the build context and bounds the files `COPY` can access. A Dockerfile-specific ignore file takes precedence over the context root file. Do not send home directories, credentials, `.env` files, private keys, or unneeded source to a builder. A remote builder is an explicit trust boundary.
- Prefer dependable base images, versioned or digest-pinned references where reproducibility matters, lockfiles, multi-stage builds, non-root execution where compatible, a minimal runtime stage, and exec-form startup. For higher assurance, check approved image sources and required vulnerability/provenance policies before use. A tag, a cached build, and an SBOM alone do not prove trust.

## Checks and local output

Bash examples assume an already verified `CTX`, `BUILDER`, and reviewed `Dockerfile` in the current build context; choose unique tags for experiments.

```bash
docker --context "$CTX" buildx version
docker --context "$CTX" buildx build --builder "$BUILDER" --check -f Dockerfile .
docker --context "$CTX" buildx build --builder "$BUILDER" --load --tag app:dev -f Dockerfile .
docker --context "$CTX" image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' app:dev
```

`--check` is version-dependent and runs build checks without an actual build; it can still contact the builder or resolve base metadata, and diagnostics are not necessarily secret-free. Confirm actual functionality with a separate build and test. `--load` is the usual single-platform local workflow. A custom driver may leave the result only in the cache without an explicit output. `docker build --tag app:dev .` is a simpler local path when that setup uses the intended default builder; don't assume it uses the selected custom Buildx builder. Choose Windows-specific guidance for Windows container builds.

## Cache, secrets and repeatability

- BuildKit uses local cache automatically. `--pull` asks the builder to check for newer referenced images; `--no-cache` disables reuse of build cache but does not imply `--pull`. Prefer fixing the input or using `--no-cache-filter STAGE` for a targeted rerun when supported instead of routinely nuking cache. Use `--progress=plain` for focused troubleshooting, but redact output and don't expose secrets.
- Use `--cache-from type=registry,ref=registry.example.com/team/app:buildcache` and `--cache-to type=registry,ref=registry.example.com/team/app:buildcache,mode=max` only when the builder supports the backend and uploads are authorized. Separate cache refs from release refs; avoid concurrent writers to the same scope unless intended. `mode=max` includes intermediate-layer cache data. Default `docker` driver backend support depends on the image store; check driver and store capability before designing CI.
- Mount an approved build secret, for example `--secret type=env,id=build_token,env=BUILD_TOKEN` (the tool receives the variable name, not its value on the command line) or `--secret type=file,id=build_token,src=PATH` with a restricted file outside the build context. In the trusted Dockerfile use `RUN --mount=type=secret,id=build_token,required=true ...` with a tool that reads `/run/secrets/build_token` without echoing or copying it. If required, use a scoped approved SSH agent mount and verified host keys; don't pass private keys in the build context. Secret values do not invalidate cache; use a non-secret revision marker or stage-specific cache bypass when freshness is required.
- Do not place secrets in Dockerfile `ARG`/`ENV`, image layers/history, runtime command arguments, pasted commands, build caches or logs. A secret mount is not protective if the command copies, prints or sends the secret to an untrusted destination. Use policy-approved attestations (`--sbom`, `--provenance`) as needed; verify what metadata is exposed and whether the exporter/image store preserves it.

## Auth, tag, publish, verify

Registry login is client configuration and can persist credentials. Use an approved credential helper/store and a short-lived scoped token through stdin; without a helper Docker may keep base64-encoded credentials in CLI config, which is not encryption. Do not display the config file or enable shell tracing for secret retrieval. Example integration point (replace the provider with your approved command; it must print only the token to the pipe):

```bash
approved_secret_provider | docker login --username "$REGISTRY_USER" --password-stdin registry.example.com
```

Use host plus optional port, not repository path. Docker Hub uses a device-code flow by default without `--username`. Use the correct `DOCKER_CONFIG` for auth and deployment; don't log out of a shared credential store as an automatic cleanup step. In unattended Bash, use `pipefail` and check both authentication and secret-provider success.

After explicit confirmation of the exact push destination and overwrite behavior, choose **one** release path:

```bash
REF=registry.example.com/team/app:1.4.0

# Path A: tag and publish an already verified local image.
docker --context "$CTX" image tag app:dev "$REF"
docker --context "$CTX" image push "$REF"

# Path B: build and publish a multi-platform image instead.
docker --context "$CTX" buildx build --builder "$BUILDER" --platform linux/amd64,linux/arm64 --tag "$REF" --push .

# Registry read: verify digest and platform manifest(s) for the intended reference.
docker --context "$CTX" buildx imagetools inspect "$REF"
```

A multi-platform builder needs base images for all targets and appropriate execution support for `RUN` (native workers, supported emulation, or a correctly cross-compiled build). Do not assume the classic store can load a multi-platform result. Prefer `--push` for an already approved registry path, or a supported offline exporter when upload is out of scope. Tags are mutable and `latest` is not inherently the newest release. Capture the actual digest and compare it with the expected release output; deploy by digest when exact identity matters. `push --all-tags` broadens what leaves the daemon; `push --platform` can omit the index, other platforms and attestations. Verify the published index/platforms, not just the local image ID.

## Offline handover

`docker --context "$CTX" image save --output image.tar IMAGE:TAG` writes an image archive to the CLI-side filesystem. Move only approved archives through an approved transfer path; verify fingerprint and provenance before `docker --context "$CTX" image load --input image.tar` (writes image/tags). `container export` is a filesystem snapshot, not an image archive or volume backup. Prefer reproducible Dockerfile builds over `container commit`, which can capture state or secrets. Verify expected tags, platform and image identity after loading; features such as platform filtering vary by version.

**Official Docker docs:** [Build context](https://docs.docker.com/build/concepts/context/) · [Buildx build](https://docs.docker.com/reference/cli/docker/buildx/build/) · [Drivers](https://docs.docker.com/build/builders/drivers/) · [Multi-platform builds](https://docs.docker.com/build/building/multi-platform/) · [Cache backends](https://docs.docker.com/build/cache/backends/) · [Build secrets](https://docs.docker.com/build/building/secrets/) · [Login](https://docs.docker.com/reference/cli/docker/login/) · [Image push](https://docs.docker.com/reference/cli/docker/image/push/) · [Manifest inspection](https://docs.docker.com/reference/cli/docker/buildx/imagetools/inspect/).
