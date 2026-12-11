#!/usr/bin/env python3
"""Stage candidate-only VM tests for manual execution; never deploy."""
from pathlib import Path
import json
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent.parent.parent
if len(sys.argv) != 2:
    raise SystemExit("Specify a new disposable verification directory")
dst = Path(sys.argv[1]).resolve()
subprocess.run([sys.executable, str(ROOT / "tools/release/prepare/prepare-v013-release.py"), str(dst)], check=True)
world = dst / "growhaven_v0_1_3"
for test in sorted((ROOT / "contracts/gno/modules/progression").glob("*_test.gno")):
    if not test.read_text().startswith("package growhaven_v0_1_3\n"):
        raise ValueError("Unexpected candidate test package")
    shutil.copyfile(test, world / test.name)
manifest = json.loads((dst / "manifest.json").read_text())
manifest["stage"] = "verification-only"
manifest["broadcast_authorized"] = False
manifest["candidate_tests"] = sorted(p.name for p in world.glob("*_test.gno"))
(dst / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
print("Verification source staged. Run candidate tests manually with the pinned Gno toolchain and dependencies.")
print("Do not broadcast this package. No tests or deployments were run by this script.")
