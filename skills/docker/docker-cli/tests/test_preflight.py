"""Offline tests; the Docker subprocess is never started."""

import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import unittest
from unittest import mock


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "docker-preflight.py"
SPEC = importlib.util.spec_from_file_location("docker_preflight", SCRIPT)
PREFLIGHT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PREFLIGHT)

ENGINE = json.dumps({
    "Client": {"Version": "28.5.1", "ApiVersion": "1.47", "Unrelated": "hidden-client"},
    "Server": {"Version": "27.5.1", "ApiVersion": "1.47", "Os": "linux", "Arch": "amd64",
               "Unrelated": "hidden-server"},
})


def completed(stdout, returncode=0):
    return subprocess.CompletedProcess([], returncode, stdout=stdout)


class PreflightTests(unittest.TestCase):
    def invoke(self, argv, results=(), executable="/mock/docker", environment=None):
        with mock.patch.object(PREFLIGHT.shutil, "which", return_value=executable), \
             mock.patch.object(PREFLIGHT.subprocess, "run", side_effect=results) as run, \
             mock.patch.dict(os.environ, environment or {}, clear=True), \
             contextlib.redirect_stdout(io.StringIO()) as out:
            status = PREFLIGHT.main(argv)
        return status, json.loads(out.getvalue()), run.call_args_list

    def test_requires_context_and_rejects_option_like_names(self):
        for argv in ([], ["--context=--host"], ["--context", "host; command"], ["--context", "name\nother"]):
            with self.subTest(argv=argv), contextlib.redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit) as error:
                    PREFLIGHT.args_for(argv)
                self.assertEqual(error.exception.code, 2)

    def test_timeout_bounds(self):
        for value in ("0", "121", "1.5", "x"):
            with self.subTest(value=value), contextlib.redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit) as error:
                    PREFLIGHT.args_for(["--context", "dev", "--timeout", value])
                self.assertEqual(error.exception.code, 2)

    def test_engine_only_without_optional_plugins(self):
        status, report, calls = self.invoke(["--context", "dev"], [completed(ENGINE)])
        self.assertEqual(status, 0)
        self.assertEqual(len(calls), 1)
        self.assertEqual(report["engine"]["server_os"], "linux")
        self.assertEqual(report["engine"]["client_api_version"], "1.47")
        self.assertNotIn("compose", report)
        self.assertNotIn("buildx", report)
        self.assertNotIn("hidden", json.dumps(report))

    def test_uses_fixed_argv_and_command_scoped_env(self):
        env = {"DOCKER_HOST": "ssh://private-host", "DOCKER_CONTEXT": "other", "DOCKER_CONFIG": "/private",
               "DOCKER_API_VERSION": "1.47"}
        status, report, calls = self.invoke(
            ["--context", "my-dev", "--compose", "--buildx", "--timeout", "4"],
            [completed(ENGINE), completed("2.37.1-desktop.1\n"), completed("github.com/docker/buildx v0.22.0 abcd\n")],
            environment=env,
        )
        self.assertEqual(status, 0)
        self.assertEqual([call.args[0][3:] for call in calls], [
            ["version", "--format", "{{json .}}"], ["compose", "version", "--short"], ["buildx", "version"],
        ])
        for call in calls:
            self.assertEqual(call.args[0][:3], ["/mock/docker", "--context", "my-dev"])
            self.assertEqual(call.kwargs["env"], {"DOCKER_CONFIG": "/private", "DOCKER_API_VERSION": "1.47"})
            self.assertFalse(call.kwargs["shell"])
            self.assertEqual(call.kwargs["stderr"], subprocess.DEVNULL)
            self.assertEqual(call.kwargs["timeout"], 4)
        self.assertEqual(report["context_overrides_ignored"], ["DOCKER_HOST", "DOCKER_CONTEXT"])
        self.assertNotIn("private", json.dumps(report))
        self.assertEqual(report["buildx"]["version"], "v0.22.0")

    def test_empty_string_override_is_reported_and_stripped(self):
        env = {"DOCKER_HOST": "", "DOCKER_CONTEXT": "ssh://other"}
        status, report, calls = self.invoke(["--context", "dev"], [completed(ENGINE)], environment=env)
        self.assertEqual(status, 0)
        self.assertEqual(report["context_overrides_ignored"], ["DOCKER_HOST", "DOCKER_CONTEXT"])
        self.assertEqual(calls[0].kwargs["env"], {})  # no DOCKER_HOST/DOCKER_CONTEXT in child probe

    def test_missing_cli_does_not_try_to_run(self):
        status, report, calls = self.invoke(["--context", "dev"], executable=None)
        self.assertEqual((status, report["engine"]["status"], len(calls)), (2, "cli_not_found", 0))

    def test_executable_error_stops_probes(self):
        status, report, calls = self.invoke(["--context", "dev", "--compose"], [PermissionError("private")])
        self.assertEqual((status, report["engine"]["status"], len(calls)), (2, "cli_unusable", 1))
        self.assertNotIn("private", json.dumps(report))

    def test_daemon_failure_does_not_fallback_or_print_output(self):
        status, report, calls = self.invoke(["--context", "dev"], [completed("private output", 1)])
        self.assertEqual(len(calls), 1)
        self.assertEqual((status, report["engine"]), (1, {"status": "probe_failed", "exit_code": 1}))
        self.assertNotIn("private", json.dumps(report))

    def test_probe_timeout_is_handled(self):
        status, report, calls = self.invoke(["--context", "dev"], [subprocess.TimeoutExpired("docker", 10)])
        self.assertEqual((status, report["engine"]["status"], len(calls)), (1, "timeout", 1))

    def test_malformed_or_client_only_response_is_not_ready(self):
        for text in ("not json", '{"Client":{"Version":"28.0.0"}}', '{"Client":null,"Server":null}'):
            with self.subTest(text=text):
                status, report, _ = self.invoke(["--context", "dev"], [completed(text)])
                self.assertEqual((status, report["engine"]["status"]), (1, "unexpected_version_output"))

    def test_missing_requested_plugin_is_failure(self):
        status, report, _ = self.invoke(["--context", "dev", "--compose"], [completed(ENGINE), completed("", 1)])
        self.assertEqual((status, report["engine"]["status"], report["compose"]["status"]), (1, "ok", "probe_failed"))


if __name__ == "__main__":
    unittest.main()
