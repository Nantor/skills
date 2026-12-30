#!/usr/bin/env python3
"""List field paths from a local Compose JSON Schema (not a validator)."""
import argparse
import json
from collections import defaultdict
from pathlib import Path
from urllib.parse import unquote

DEFAULT = Path(__file__).resolve().parents[1] / "references/upstream/schema/compose-spec.json"


def read_fields(schema):
    fields = defaultdict(set)

    def walk(node, path="", refs=frozenset()):
        if not isinstance(node, dict):
            return
        if path:
            kind = node.get("type", [])
            fields[path].update([kind] if isinstance(kind, str) else kind)
        ref = node.get("$ref")
        if isinstance(ref, str) and ref.startswith("#/") and ref not in refs:
            sub = schema
            for token in unquote(ref[2:]).split("/"):
                sub = sub[token.replace("~1", "/").replace("~0", "~")]
            walk(sub, path, refs | {ref})
        for k in ("oneOf", "anyOf", "allOf"):
            for option in node.get(k, []):
                walk(option, path, refs)
        stem = path + "." if path else ""
        for k, value in node.get("properties", {}).items():
            walk(value, stem + k, refs)
        for k, value in node.get("patternProperties", {}).items():
            if k == "^x-":
                # Extension fields ("x-...") are arbitrary key-value pairs; walk
                # the pattern's value schema so the branch stays explicit and
                # future schema structure under "^x-" is still indexed.
                walk(value, stem + "x-*", refs)
            else:
                walk(value, stem + "*", refs)
        extra = node.get("additionalProperties")
        if isinstance(extra, dict) and extra:
            walk(extra, stem + "*", refs)
        if isinstance(node.get("items"), dict):
            walk(node["items"], path + "[]", refs)
        for option in node.get("prefixItems", []):
            walk(option, path + "[]", refs)
    walk(schema)
    return fields


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--schema", type=Path, default=DEFAULT, help="local schema path (default: installed pinned snapshot)")
    parser.add_argument("--prefix", default="", help="literal path prefix, e.g. 'services.*.build'")
    args = parser.parse_args()
    try:
        if not args.schema.is_file():
            raise ValueError(f"no schema at {args.schema}; import the snapshot or pass --schema")
        fields = read_fields(json.loads(args.schema.read_text(encoding="utf-8")))
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        parser.exit(1, f"Schema lookup failed: {exc}\n")
    prefix = args.prefix
    matches = [(path, types) for path, types in sorted(fields.items())
               if not prefix or path == prefix or path.startswith((prefix + ".", prefix + "[]"))]
    if not matches:
        parser.exit(1, f"No fields match {prefix!r}\n")
    for path, types in matches:
        print(f"{path}\t{', '.join(sorted(types)) if types else 'see schema'}")


if __name__ == "__main__":
    main()
