#!/usr/bin/env python3
"""Build a deterministic, unsigned V0.1 review bundle. Never broadcasts."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent.parent.parent
PREFIX = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
WORLD = PREFIX + "growhaven_v0_1"
MARKET = PREFIX + "growhaven_market_v0_1"
GROW = PREFIX + "grow"
MARKET_FILES = {"gnomod.toml", "market.gno", "conversion.gno", "nft.gno", "services.gno", "telemetry.gno", "orders.gno"}

def digest(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError("Invalid source file: " + str(path))
    b = path.read_bytes()
    return {"sha256": hashlib.sha256(b).hexdigest(),
            "git_blob": hashlib.sha1(b"blob " + str(len(b)).encode() + b"\0" + b).hexdigest(),
            "bytes": len(b)}

def package_info(directory, realm):
    files = sorted(directory.iterdir())
    if not files or any(p.name.endswith("_test.gno") or p.name.startswith("local_") for p in files):
        raise ValueError("Test-only source in release")
    if (directory / "gnomod.toml").read_text() != f'module = "{realm}"\ngno = "0.9"\n':
        raise ValueError("Wrong module declaration")
    name = realm.rsplit("/", 1)[-1]
    for p in files:
        if p.suffix == ".gno":
            content = p.read_text()
            if not content.startswith("package " + name + "\n"):
                raise ValueError("Wrong package declaration: " + p.name)
            if re.search(r"\bLocalCI[A-Za-z0-9_]*\s*\(", content):
                raise ValueError("Test-only endpoint in release")
            if PREFIX + "world_full" in content:
                raise ValueError("Historical World reference in candidate: " + p.name)
        elif p.name != "gnomod.toml":
            raise ValueError("Unexpected package file: " + p.name)
    return {"realm": realm, "files": {p.name: digest(p) for p in files}}

def build(dst):
    dst = Path(dst).resolve()
    if dst.exists() or dst == ROOT or ROOT in dst.parents:
        raise ValueError("Specify a new directory outside repository")
    source = ROOT / "contracts/gno/settlement"
    if {p.name for p in source.iterdir()} != MARKET_FILES:
        raise ValueError("Unexpected settlement source set")
    commit = subprocess.check_output(["git","-C",str(ROOT),"rev-parse","HEAD"],text=True).strip()
    if not re.fullmatch("[0-9a-f]{40}",commit):
        raise ValueError("Invalid source commit")
    # A manifest must identify committed bytes, never a dirty source tree.
    dirty = subprocess.check_output(["git","-C",str(ROOT),"status","--porcelain","--untracked-files=all","--","contracts/gno/world","contracts/gno/settlement","contracts/gno/grow","tools/release/prepare/prepare-world-full-release.py","tools/release/prepare/prepare-world-v01-local.py","tools/release/prepare/prepare-v01-release.py"],text=True)
    if dirty:
        raise ValueError("Uncommitted release source")
    with tempfile.TemporaryDirectory(prefix="growhaven-v01-stage-") as tmp:
        tmp = Path(tmp)
        staged = tmp / "world"
        subprocess.run([sys.executable,str(ROOT/"tools/release/prepare/prepare-world-v01-local.py"),str(staged)],check=True)
        w = tmp/"growhaven_v0_1"
        w.mkdir()
        for p in staged.iterdir():
            if p.name.endswith("_test.gno"):
                continue
            digest(p)
            shutil.copyfile(p,w/p.name)
        m = tmp/"growhaven_market_v0_1"
        m.mkdir()
        for name in sorted(MARKET_FILES):
            p = source/name
            digest(p)
            shutil.copyfile(p,m/name)
        manifest = {
            "schema": 1, "release": "growhavenV0.1", "chain": "onyx-1",
            "source_commit": commit, "broadcast_authorized": False,
            "simulation_verified": False,
            "deployment_order": [WORLD, MARKET],
            "existing_dependency": GROW,
            "packages": [package_info(w,WORLD), package_info(m,MARKET)]
        }
        dst.mkdir(parents=True)
        shutil.copytree(w,dst/w.name)
        shutil.copytree(m,dst/m.name)
        (dst/"manifest.json").write_text(json.dumps(manifest,indent=2,sort_keys=True)+"\n")
    print("Unsigned V0.1 review bundle prepared; no simulation or broadcast approval:", dst)

def verify(dst):
    dst = Path(dst).resolve()
    manifest=json.loads((dst/"manifest.json").read_text())
    if set(p.name for p in dst.iterdir())!={"manifest.json","growhaven_v0_1","growhaven_market_v0_1"}:
        raise ValueError("Unexpected release bundle contents")
    if manifest.get("schema")!=1 or manifest.get("release")!="growhavenV0.1" or manifest.get("chain")!="onyx-1" or manifest.get("broadcast_authorized") is not False or manifest.get("simulation_verified") is not False or manifest.get("existing_dependency")!=GROW or manifest.get("deployment_order")!=[WORLD,MARKET]:
        raise ValueError("Invalid unsigned release manifest")
    if not re.fullmatch("[0-9a-f]{40}",manifest.get("source_commit","")):
        raise ValueError("Invalid source commit")
    actual=[package_info(dst/"growhaven_v0_1",WORLD),package_info(dst/"growhaven_market_v0_1",MARKET)]
    if actual!=manifest.get("packages") or set(actual[1]["files"])!=MARKET_FILES:
        raise ValueError("Release file fingerprint mismatch")
    # A self-consistent manifest is not independent provenance. Compare it
    # with a fresh build of the exact checked-out commit before using it.
    with tempfile.TemporaryDirectory(prefix="growhaven-v01-verify-") as tmp:
        expected=Path(tmp)/"bundle"
        build(expected)
        if (expected/"manifest.json").read_bytes()!=(dst/"manifest.json").read_bytes():
            raise ValueError("Manifest differs from current committed source")
    print("Unsigned V0.1 review bundle matches committed source; broadcast remains blocked")

if __name__=="__main__":
    try:
        if len(sys.argv)==2:
            build(sys.argv[1])
        elif len(sys.argv)==3 and sys.argv[1]=="--verify":
            verify(sys.argv[2])
        else:
            raise ValueError("Usage: prepare-v01-release.py [--verify] DIRECTORY")
    except (ValueError,OSError,KeyError,TypeError,subprocess.CalledProcessError) as e:
        raise SystemExit(str(e))
