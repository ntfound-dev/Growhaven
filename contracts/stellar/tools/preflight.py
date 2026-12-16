#!/usr/bin/env python3
"""Report WASM size/hash; a local screening gate, not network authorization."""
import argparse
import hashlib
import json
from pathlib import Path

def sections(wasm):
    """Count exact section spans, retaining all interface and env metadata."""
    def leb(pos):
        value = shift = 0
        for _ in range(5):
            byte = wasm[pos]
            pos += 1
            value |= (byte & 127) << shift
            if not byte & 128:
                return value, pos
            shift += 7
        raise ValueError("Invalid WASM section length")
    pos = 8
    result = {}
    while pos < len(wasm):
        start = pos
        kind = wasm[pos]
        size, pos = leb(pos + 1)
        end = pos + size
        if end > len(wasm):
            raise ValueError("Truncated WASM section")
        name = str(kind)
        if kind == 0:
            n, off = leb(pos)
            if off + n > end:
                raise ValueError("Invalid custom section name")
            name = "custom:" + wasm[off:off+n].decode("utf-8")
        result[name] = result.get(name, 0) + end - start
        pos = end
    return result

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("wasm", nargs="+", type=Path)
    p.add_argument("--report", type=Path, required=True)
    p.add_argument("--max-bytes", type=int, default=131072)
    p.add_argument("--strict", action="store_true",
                   help="Exit nonzero if any artifact exceeds the selected screening limit")
    p.add_argument("--network-report", type=Path)
    a = p.parse_args()
    if a.max_bytes <= 0:
        p.error("max-bytes must be positive")
    rows = []
    for path in a.wasm:
        b = path.read_bytes()
        if b[:8] != b"\x00asm\x01\x00\x00\x00":
            raise SystemExit(f"Invalid WASM header: {path}")
        rows.append({"name": path.name, "bytes": len(b),
                     "sha256": hashlib.sha256(b).hexdigest(),
                     "section_bytes": sections(b),
                     "within_screening_limit": len(b) <= a.max_bytes})
    passed = all(r["within_screening_limit"] for r in rows)
    report = {"screening_limit_bytes": a.max_bytes,
              "size_screen_passed": passed,
              "network_verified": False,
              "artifacts": rows}
    if a.network_report:
        network = json.loads(a.network_report.read_text())
        if network.get("network_verified") is True:
            limit = network.get("contract_max_size_bytes")
            if isinstance(limit, int) and limit > 0:
                report["network_verified"] = True
                report["network_limit_bytes"] = limit
                report["network_size_passed"] = all(r["bytes"] <= limit for r in rows)
    report["deployment_size_gate_passed"] = (
        passed and report["network_verified"] and report.get("network_size_passed", False)
    )
    a.report.write_text(json.dumps(report, indent=2) + "\n")
    if not passed:
        print("::warning::WASM exceeds local size screen; deployment remains blocked pending optimization or verified network limit.")
    return int(a.strict and not report['deployment_size_gate_passed'])

if __name__ == "__main__":
    raise SystemExit(main())
