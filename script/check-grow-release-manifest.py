"""Verify actual staged bytes against the recorded successful GROW simulation.
This is evidence only, not permission to deploy or a signature verifier.
"""
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
EXPECTED = {"conversion.gno", "gnomod.toml", "premium.gno", "reward-proof.gno", "rewards.gno", "token.gno"}

def verify(directory):
    m = json.loads((ROOT / "contracts/release/grow-onyx-simulation.json").read_text())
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
        digest = hashlib.sha1(b"blob " + str(len(b)).encode("ascii") + b"\0" + b).hexdigest()
        if digest != expected:
            raise ValueError("GROW source differs from successful simulation: " + name)
    return m

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Specify the staged GROW directory")
    try:
        manifest = verify(sys.argv[1])
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise SystemExit(str(error))
    print("Exact GROW simulation bytes verified; broadcast remains held. Run:", manifest["simulation_run"])
