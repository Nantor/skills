#!/usr/bin/env python3
"""Probe a user-verified Docker context using only version commands."""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys


CONTEXT = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}")
VERSION = re.compile(r"v?\d+(?:\.\d+){1,3}(?:[-+~_.][A-Za-z0-9+~_.-]{1,72})?")
PLATFORM_PART = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,31}")
CONTEXT_OVERRIDES = ("DOCKER_HOST", "DOCKER_CONTEXT")


def context_name(value):
    if not CONTEXT.fullmatch(value):
        raise argparse.ArgumentTypeError("use a named context (letters, digits, '.', '_' or '-')")
    return value


def timeout_seconds(value):
    try:
        number = int(value)
    except ValueError:
        raise argparse.ArgumentTypeError("timeout must be an integer") from None
    if not 1 <= number <= 120:
        raise argparse.ArgumentTypeError("timeout must be 1–120 seconds")
    return number


def args_for(argv):
    parser = argparse.ArgumentParser(
        description="Read-only version probes for a verified Docker context; JSON output.",
        allow_abbrev=False,
    )
    parser.add_argument("--context", required=True, type=context_name, help="exact, verified context name")
    parser.add_argument("--compose", action="store_true", help="also check the Compose plugin version")
    parser.add_argument("--buildx", action="store_true", help="also check the Buildx plugin version")
    parser.add_argument("--timeout", type=timeout_seconds, default=10, help="seconds per probe (default: 10)")
    return parser.parse_args(argv)


def run_probe(command, env, timeout):
    try:
        process = subprocess.run(
            command,
            env=env,
            timeout=timeout,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            encoding="utf-8",
            errors="replace",
            shell=False,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return {"status": "timeout"}, ""
    except OSError:
        return {"status": "cli_unusable"}, ""
    if process.returncode != 0:
        return {"status": "probe_failed", "exit_code": process.returncode}, ""
    return {"status": "ok"}, process.stdout.strip()


def selected_version_fields(output):
    """Only retain recognizable version/platform fields, not raw Docker output."""
    try:
        parsed = json.loads(output)
        client, server = parsed["Client"], parsed["Server"]
        client_version, server_version = client["Version"], server["Version"]
        if not all(isinstance(v, str) and VERSION.fullmatch(v) for v in (client_version, server_version)):
            return {"status": "unexpected_version_output"}
    except (ValueError, TypeError, KeyError):
        return {"status": "unexpected_version_output"}

    result = {"status": "ok", "client_version": client_version, "server_version": server_version}
    for key, value, pattern in (
        ("client_api_version", client.get("ApiVersion"), VERSION),
        ("server_api_version", server.get("ApiVersion"), VERSION),
        ("server_os", server.get("Os"), PLATFORM_PART),
        ("server_arch", server.get("Arch"), PLATFORM_PART),
    ):
        if isinstance(value, str) and pattern.fullmatch(value):
            result[key] = value
    return result


def selected_plugin_version(output):
    candidates = [word for word in output.split() if VERSION.fullmatch(word)]
    return {"status": "ok", "version": candidates[0]} if candidates else {"status": "unexpected_version_output"}


def emit(report):
    print(json.dumps(report, indent=2, ensure_ascii=True))


def main(argv=None):
    args = args_for(argv)
    env = os.environ.copy()
    # Report any override key that is present, including one set to an empty
    # string (an empty DOCKER_HOST="" would otherwise silently disappear).
    ignored = [key for key in CONTEXT_OVERRIDES if key in env]
    for key in ignored:
        env.pop(key, None)
    report = {
        "context": args.context,
        "context_overrides_ignored": ignored,
        "custom_docker_config_present": bool(env.get("DOCKER_CONFIG")),
        "api_override_present": bool(env.get("DOCKER_API_VERSION")),
    }
    # Use a trusted installation found on PATH; no package installs or shell parsing.
    docker = shutil.which("docker.exe" if os.name == "nt" else "docker")
    if not docker:
        report["engine"] = {"status": "cli_not_found"}
        emit(report)
        return 2

    prefix = [docker, "--context", args.context]
    checks = [("engine", ["version", "--format", "{{json .}}"], selected_version_fields)]
    if args.compose:
        checks.append(("compose", ["compose", "version", "--short"], selected_plugin_version))
    if args.buildx:
        checks.append(("buildx", ["buildx", "version"], selected_plugin_version))

    exit_code = 0
    for label, arguments, parse in checks:
        result, output = run_probe(prefix + arguments, env, args.timeout)
        if result["status"] == "ok":
            result = parse(output)
        report[label] = result
        if result["status"] == "cli_unusable":
            exit_code = 2
            break
        if result["status"] != "ok":
            exit_code = 1
    emit(report)
    return exit_code


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
