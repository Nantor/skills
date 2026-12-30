#!/usr/bin/env python3
"""Fetch the pinned, public Compose spec documentation. No Docker calls."""
import argparse
import hashlib
import io
import json
import stat
import tempfile
import urllib.request
import zipfile
import zlib
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

PIN = '2109aa20513b6aa60c40c994b7b1496911734187'
FILES = ('00-overview.md', '01-status.md', '02-model.md', '03-compose-file.md', '04-version-and-name.md', '05-services.md', 'container_spec.md', 'workload_spec.md', 'jobs.md', '06-networks.md', '07-volumes.md', '08-configs.md', '09-secrets.md', 'models.md', '10-fragments.md', '11-extension.md', '12-interpolation.md', '13-merge.md', '14-include.md', '15-profiles.md', 'build.md', 'deploy.md', 'develop.md', 'README.md', 'spec.md', 'schema/README.md', 'schema/compose-spec.json', 'LICENSE', 'NOTICE')

URL = f"https://codeload.github.com/compose-spec/compose-spec/zip/{PIN}"
ROOT_NAME = f"compose-spec-{PIN}"
LIMIT = 32 * 1024 * 1024
DEST = Path(__file__).resolve().parents[1] / "references" / "upstream"


def copy_snapshot(archive, dest, origin):
    if dest.exists() or dest.is_symlink():
        raise ValueError(f"{dest} already exists; move it aside before importing")
    prefix = ROOT_NAME + "/"
    selected = {}
    with zipfile.ZipFile(archive) as source:
        for member in source.infolist():
            if not member.filename.startswith(prefix) or member.is_dir():
                continue
            rel = member.filename[len(prefix):]
            path = PurePosixPath(rel)
            if rel not in FILES and not (
                rel.startswith("images/") and path.suffix.lower() in {".png", ".svg", ".jpg", ".jpeg", ".webp", ".gif"}
            ):
                continue
            mode = stat.S_IFMT(member.external_attr >> 16)
            if (path.is_absolute() or str(path) != rel or ".." in path.parts
                    or "\\" in rel or ":" in rel or mode not in (0, stat.S_IFREG)
                    or rel in selected):
                raise ValueError(f"unsafe or duplicate ZIP member: {rel!r}")
            selected[rel] = member
        missing = sorted(set(FILES) - selected.keys())
        if missing:
            raise ValueError("expected pinned documentation files missing: " + ", ".join(missing))
        with tempfile.TemporaryDirectory(dir=dest.parent, prefix=".compose-spec-") as temp:
            staged = Path(temp) / "upstream"
            staged.mkdir()
            checksums = {}
            remaining = LIMIT
            for rel, member in sorted(selected.items()):
                # Decompress each entry with an explicit byte budget instead of
                # trusting the ZIP header's declared file_size.
                with source.open(member) as entry:
                    data = entry.read(remaining + 1)
                if len(data) > remaining:
                    raise ValueError("expanded documentation exceeds the size limit")
                remaining -= len(data)
                target = staged / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
                checksums[rel] = hashlib.sha256(data).hexdigest()
            schema = json.loads((staged / "schema/compose-spec.json").read_bytes())
            if not isinstance(schema, dict) or not isinstance(schema.get("properties"), dict):
                raise ValueError("schema does not contain the expected Compose top-level keys")
            if not {"services", "networks", "jobs"}.issubset(schema["properties"]):
                raise ValueError("schema does not contain the expected Compose top-level keys")
            meta = {"source": "https://github.com/compose-spec/compose-spec", "commit": PIN,
                    "retrieved_from": origin, "retrieved_at": datetime.now(timezone.utc).isoformat(),
                    "sha256": checksums}
            (staged / "SNAPSHOT.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
            if dest.exists() or dest.is_symlink():
                raise ValueError(f"{dest} already exists")
            staged.rename(dest)
    return len(selected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, help="use a trusted local GitHub ZIP at the pinned commit; no network")
    args = parser.parse_args()
    try:
        if DEST.exists() or DEST.is_symlink():
            raise ValueError(f"{DEST} already exists; move it aside before importing")
        if args.archive:
            with args.archive.open("rb") as f:
                data = f.read(LIMIT + 1)
            origin = "user-provided local GitHub ZIP"
        else:
            with urllib.request.urlopen(URL, timeout=30) as response:
                if response.geturl() != URL:
                    raise ValueError("unexpected archive download redirect")
                data = response.read(LIMIT + 1)
            origin = URL
        if len(data) > LIMIT:
            raise ValueError("archive exceeds the size limit")
        count = copy_snapshot(io.BytesIO(data), DEST, origin)
    except (OSError, ValueError, TypeError, AttributeError, EOFError, RuntimeError,
            NotImplementedError, zipfile.BadZipFile, zipfile.LargeZipFile, zlib.error) as exc:
        parser.exit(1, f"Reference import failed: {exc}\n")
    print(f"Imported {count} files for {PIN} into {DEST}")


if __name__ == "__main__":
    main()
