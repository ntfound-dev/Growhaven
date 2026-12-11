"""Verify actual staged bytes against the recorded successful GROW simulation.
The simulation manifest remains evidence only; a separate exact-source manual addpkg authorization is required for deployment. This is not a signature verifier.
"""
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent.parent.parent
EXPECTED = {"conversion.gno", "gnomod.toml", "premium.gno", "reward-proof.gno", "rewards.gno", "token.gno"}

def blob_hash(b):
    return hashlib.sha1(b"blob " + str(len(b)).encode("ascii") + b"\0" + b).hexdigest()

def verify(directory, mode="simulate"):
    if mode not in ("simulate", "deploy", "resubmit"):
        raise ValueError("Unknown GROW release mode")
    raw = (ROOT / "contracts/gno/release/grow-onyx-simulation.json").read_bytes()
    m = json.loads(raw)
    if (m["schema"] != 1 or m["chain"] != "onyx-1" or
            m["realm"] != "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow" or
            m["broadcast_authorized"] is not False or set(m["files"]) != EXPECTED):
        raise ValueError("Invalid simulation-only manifest")
    d = Path(directory)
    if {p.name for p in d.iterdir()} != EXPECTED:
        raise ValueError("Staged GROW file set differs from simulation")
    for name, expected in m["files"].items():
        p = d / name
        if p.is_symlink() or not p.is_file():
            raise ValueError("Invalid staged GROW file: " + name)
        b = p.read_bytes()
        digest = blob_hash(b)
        if digest != expected:
            raise ValueError("GROW source differs from successful simulation: " + name)
    if mode == "deploy":
        approval = json.loads((ROOT / "contracts/gno/release/grow-onyx-addpkg-approval.json").read_text())
        expected = {
            "schema": 1, "chain": m["chain"], "realm": m["realm"],
            "simulation_manifest_blob": blob_hash(raw),
            "simulation_run": m["simulation_run"],
            "source_commit": m["source_commit"],
            "mode": "manual-addpkg-only",
            "gas_wanted": 160000000, "fee_ugnot": 1000000,
            "max_deposit_ugnot": 20000000,
        }
        if approval != expected:
            raise ValueError("GROW addpkg authorization does not match exact simulation")
    if mode == "resubmit":
        approval = json.loads((ROOT / "contracts/gno/release/grow-onyx-resubmit-approval.json").read_text())
        expected = {
            "schema": 1, "chain": m["chain"], "realm": m["realm"],
            "simulation_manifest_blob": blob_hash(raw),
            "simulation_run": m["simulation_run"], "source_commit": m["source_commit"],
            "mode": "manual-inert-resubmit-only", "required_status": "inert",
            "original_receipt_height": 1617310, "original_receipt_hash": "2OWyApRRQABYr0Tck/LzzmpexxGv+z0bdgEX5HvXxjY=",
            "gpas_storage_required_ugnot": 23078800,
            "gas_wanted": 160000000, "fee_ugnot": 1000000, "max_deposit_ugnot": 35000000,
        }
        if approval != expected:
            raise ValueError("GROW inert resubmission authorization does not match exact source and deposit ceiling")
    return m

if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        raise SystemExit("Specify staged GROW directory and optional release mode")
    mode = sys.argv[2] if len(sys.argv) == 3 else "simulate"
    try:
        manifest = verify(sys.argv[1], mode)
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise SystemExit(str(error))
    print("Exact GROW simulation bytes verified; mode:", mode, "simulation run:", manifest["simulation_run"])
