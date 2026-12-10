#!/usr/bin/env python3
"""Fail closed on missing committed gas; never derive gas from runtime/RSS."""
import json
import re
import sys
from pathlib import Path

if sys.argv[1] == "--summary":
    rows = [json.loads(line) for line in Path(sys.argv[2]).read_text().splitlines()]
    if not rows:
        raise SystemExit("No signed measurements")
    print("| Phase | Action | Gas used | Receipt storage delta (bytes) | Target realm delta (bytes) |")
    print("|---|---|---:|---:|---:|")
    for row in rows:
        print("| {phase} | {action} | {gas_used} | {storage_delta_bytes} | {target_realm_delta_bytes} |".format(**row))
    baseline = {r["action"]: r for r in rows if r["phase"] == "baseline"}
    populated = {r["action"]: r for r in rows if r["phase"] == "plus100"}
    if baseline or populated:
        if baseline.keys() != populated.keys():
            raise SystemExit("Incomplete gas comparison")
        print("\n| Action | Baseline gas | +100 farms gas | Change |")
        print("|---|---:|---:|---:|")
        for action, first in baseline.items():
            after = populated[action]["gas_used"]
            print(f"| {action} | {first['gas_used']} | {after} | {(after/first['gas_used']-1)*100:+.2f}% |")
    if any(r["storage_delta_bytes"] is None and r["target_realm_delta_bytes"] is None for r in rows):
        raise SystemExit("Missing storage evidence: gas rows are retained, storage benchmark incomplete")
    sys.exit(0)

phase, target, action, before, after = sys.argv[1:]
raw = sys.stdin.read()
def number(label, required=True):
    match = re.search(r"^" + label + r":\s+(-?\d+)", raw, re.M)
    if match is None:
        if required:
            raise SystemExit("Missing receipt field: " + label)
        return None
    return int(match.group(1))

height, gas, wanted = number("HEIGHT"), number("GAS USED"), number("GAS WANTED")
if height <= 0 or not 0 < gas <= wanted or wanted != 60000000:
    raise SystemExit("Invalid committed receipt or gas ceiling")
print(json.dumps({
    "phase": phase, "realm": target, "action": action, "height": height,
    "gas_used": gas, "gas_wanted": wanted,
    "storage_delta_bytes": number("STORAGE DELTA", False),
    "storage_fee_ugnot": number("STORAGE FEE", False),
    "target_realm_before_bytes": int(before) if before != "NA" else None,
    "target_realm_after_bytes": int(after) if after != "NA" else None,
    "target_realm_delta_bytes": int(after)-int(before) if before != "NA" and after != "NA" else None,
}))
