#!/usr/bin/env python3
"""Compare exact contract specs from two local WASM builds, without network writes.

Raw XDR comparison intentionally includes documentation and event metadata:
a changed entry is a review item, not automatically an incompatible ABI.
Missing callable exports fail the gate. Matching specs alone do not establish
storage, authorization, semantic or deployed-state compatibility.
"""
import argparse
import base64
from collections import Counter
import hashlib
import json
from pathlib import Path
import struct
import subprocess


def spec(path, cli):
    output = subprocess.check_output(
        [cli, "contract", "inspect", "--wasm", str(path), "--output", "xdr-base64-array"],
        text=True,
    )
    entries = json.loads(output)
    if not isinstance(entries, list) or not entries:
        raise ValueError(f"Missing or invalid spec: {path}")
    return [base64.b64decode(row, validate=True) for row in entries]


def xdr_string(raw, pos):
    size = struct.unpack_from(">I", raw, pos)[0]
    start = pos + 4
    end = start + size
    next_pos = end + (-size % 4)
    if next_pos > len(raw):
        raise ValueError("Truncated XDR string")
    return raw[start:end].decode("utf-8"), next_pos


def function_map(entries):
    result = {}
    for raw in entries:
        kind = struct.unpack_from(">I", raw)[0]
        if kind != 0:  # SC_SPEC_ENTRY_FUNCTION_V0
            continue
        _, pos = xdr_string(raw, 4)  # function documentation
        name, pos = xdr_string(raw, pos)  # SCSymbol
        if not name or name in result:
            raise ValueError(f"Empty or duplicate function name: {name}")
        # Ignore top-level function documentation; parameter docs remain included.
        result[name] = hashlib.sha256(raw[pos:]).hexdigest()
    if not result:
        raise ValueError("No callable functions in spec")
    return result


def compare(before, after):
    old, new = function_map(before), function_map(after)
    removed, added = sorted(old.keys() - new.keys()), sorted(new.keys() - old.keys())
    changed = sorted(k for k in old.keys() & new.keys() if old[k] != new[k])
    a, b = Counter(before), Counter(after)
    def entries(counter):
        return [{"kind": struct.unpack_from(">I", row)[0],
                 "xdr_base64": base64.b64encode(row).decode("ascii"),
                 "count": count} for row, count in sorted(counter.items())]
    return {"functions_before": sorted(old), "functions_after": sorted(new),
            "functions_removed": removed, "functions_added": added,
            "functions_changed_xdr": changed, "raw_entries_removed": entries(a - b),
            "raw_entries_added": entries(b - a),
            "raw_spec_equal": a == b,
            "requires_review": a != b}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--baseline", required=True, type=Path)
    p.add_argument("--candidate", required=True, type=Path)
    p.add_argument("--report", required=True, type=Path)
    p.add_argument("--count", required=True, type=int)
    p.add_argument("--cli", default="stellar")
    args = p.parse_args()
    old = {x.name: x for x in args.baseline.glob("*.wasm")}
    new = {x.name: x for x in args.candidate.glob("*.wasm")}
    if set(old) != set(new) or len(old) != args.count:
        raise SystemExit(f"Unexpected artifact sets: baseline={sorted(old)}, candidate={sorted(new)}")
    rows = {}
    for name in sorted(old):
        a, b = spec(old[name], args.cli), spec(new[name], args.cli)
        rows[name] = compare(a, b)
        rows[name]["baseline_wasm_sha256"] = hashlib.sha256(old[name].read_bytes()).hexdigest()
        rows[name]["candidate_wasm_sha256"] = hashlib.sha256(new[name].read_bytes()).hexdigest()
        print(name, {k: rows[name][k] for k in ("functions_removed", "functions_added", "functions_changed_xdr", "requires_review")})
    missing = any(r["functions_removed"] for r in rows.values())
    report = {"baseline": "local unmodified release-source build; not verified deployed bytecode",
              "candidate": "isolated SDK/OZ compatibility build",
              "no_removed_functions": not missing,
              "storage_compatibility_proven": False,
              "deployment_authorized": False,
              "contracts": rows}
    args.report.write_text(json.dumps(report, indent=2) + "\n")
    if missing:
        raise SystemExit("Callable export removed; manual review required")


if __name__ == "__main__":
    main()
