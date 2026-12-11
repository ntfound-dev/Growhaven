"""Validate exact World Full simulation bytes and bounded manual addpkg approval."""
import hashlib
import json
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent.parent.parent.parent
EXPECTED={"assets.gno","continuation.gno","conversion.gno","farm.gno","gnomod.toml","leaderboard.gno","market.gno","needs.gno","production.gno","productive-nft.gno","profession.gno","social-assets.gno","valley.gno"}
def blob(b):
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def verify(directory):
    raw=(ROOT/"contracts/gno/release/world-full-onyx-simulation.json").read_bytes()
    manifest=json.loads(raw)
    expected={
        "schema": 1,
        "chain": "onyx-1",
        "realm": "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full",
        "simulation_manifest_blob": "42020a181d32f9924d04bb67cc78f907c214cd3d",
        "source_commit": "70fbef73e6e52ac6a6bbd93479208dfd8cf50c11",
        "simulation_run": 47482578704,
        "ci_run": 47482521586,
        "mode": "manual-addpkg-only",
        "required_status": "absent",
        "gas_wanted": 250000000,
        "fee_ugnot": 1000000,
        "max_deposit_ugnot": 70000000
    }
    if blob(raw)!=expected["simulation_manifest_blob"]:
        raise ValueError("World Full simulation manifest changed")
    approval=json.loads((ROOT/"contracts/gno/release/world-full-onyx-addpkg-approval.json").read_text())
    if approval!=expected:
        raise ValueError("World Full manual addpkg approval missing or changed")
    if (manifest["schema"]!=1 or manifest["broadcast_authorized"] is not False or
        manifest["chain"]!=expected["chain"] or manifest["realm"]!=expected["realm"] or
        manifest["source_commit"]!=expected["source_commit"] or
        manifest["simulation_run"]!=expected["simulation_run"] or
        manifest["ci_run"]!=expected["ci_run"] or
        set(manifest["files"])!=EXPECTED or
        manifest["simulation"]["gas_wanted"]!=expected["gas_wanted"]):
        raise ValueError("Unexpected World Full simulation evidence")
    d=Path(directory)
    if {p.name for p in d.iterdir()}!=EXPECTED:
        raise ValueError("World Full staged file set differs")
    for name, digest in manifest["files"].items():
        p=d/name
        if p.is_symlink() or not p.is_file() or blob(p.read_bytes())!=digest:
            raise ValueError("World Full staged source changed: "+name)
    print("World Full exact 13 staged files and manual addpkg approval verified")
if __name__=="__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Specify staged World Full directory")
    try:
        verify(sys.argv[1])
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise SystemExit(str(e))
