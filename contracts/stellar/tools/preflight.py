#!/usr/bin/env python3
"""Report WASM size/hash; a local screening gate, not network authorization."""
import argparse
import hashlib
import json
from pathlib import Path

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("wasm", nargs="+", type=Path)
    p.add_argument("--report", type=Path, required=True)
    p.add_argument("--max-bytes", type=int, default=131072)
    p.add_argument("--strict", action="store_true",
                   help="Exit nonzero if any artifact exceeds the selected screening limit")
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
                     "within_screening_limit": len(b) <= a.max_bytes})
    passed = all(r["within_screening_limit"] for r in rows)
    report = {"screening_limit_bytes": a.max_bytes,
              "size_screen_passed": passed,
              "network_verified": False,
              "artifacts": rows}
    a.report.write_text(json.dumps(report, indent=2) + "\n")
    if not passed:
        print("::warning::WASM exceeds local size screen; deployment remains blocked pending optimization or verified network limit.")
    return int(a.strict and not passed)

if __name__ == "__main__":
    raise SystemExit(main())
