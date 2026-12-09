#!/usr/bin/env python3
"""Stage an unsigned V0.1.3 development candidate; never broadcast."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
PREFIX = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"
NAMES = {"growhaven_v0_1_2": "growhaven_v0_1_3",
         "growhaven_market_v0_1_2": "growhaven_market_v0_1_3"}

def patch_character(target):
    p = target / "character.gno"
    s = p.read_text()
    def replace(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError("Unexpected V0.1.3 character hook")
        s = s.replace(old, new, 1)
    replace("func CreateCharacter(cur realm,username,gender string,appearance int){\n owner:=profileActor(cur)",
            "func CreateCharacter(cur realm,username,gender string,appearance int){\n createCharacterWithReferral(profileActor(cur),username,gender,appearance,\"\")\n}\nfunc CreateCharacterWithReferral(cur realm,username,gender string,appearance int,code string){\n createCharacterWithReferral(profileActor(cur),username,gender,appearance,code)\n}\nfunc createCharacterWithReferral(owner address,username,gender string,appearance int,code string){")
    replace(" characterCount++\n now:=time.Now().Unix()", " parent:=referralParent(code,characterCount+1)\n characterCount++\n now:=time.Now().Unix()")
    replace("characterOwners.set(p.id,owner)","characterOwners.set(p.id,owner);registerReferral(p.id,parent,now)")
    p.write_text(s)

def build(dst):
    dst = Path(dst).resolve()
    if dst.exists() or ROOT == dst or ROOT in dst.parents:
        raise ValueError("Use a new directory outside repository")
    with tempfile.TemporaryDirectory(prefix="gh-v013-") as temp:
        source = Path(temp) / "v012"
        subprocess.run([sys.executable, str(ROOT / "script/prepare-v012-release.py"), str(source)], check=True)
        dst.mkdir(parents=True)
        packages = []
        for old, new in NAMES.items():
            target = dst / new
            target.mkdir()
            for p in sorted((source / old).iterdir()):
                if p.is_symlink() or not p.is_file() or p.suffix not in (".gno", ".toml"):
                    raise ValueError("Unexpected source: " + p.name)
                s = p.read_text()
                for before, after in NAMES.items():
                    s = s.replace(PREFIX + before, PREFIX + after)
                if p.suffix == ".gno":
                    if not s.startswith("package " + old + "\n"):
                        raise ValueError("Unexpected package " + p.name)
                    s = s.replace("package " + old + "\n", "package " + new + "\n", 1)
                (target / p.name).write_text(s)
            if old == "growhaven_v0_1_2":
                patch_character(target)
                (target / "referral.gno").write_text((ROOT / "contracts/v013/referral.gno").read_text())
            packages.append({"realm": PREFIX + new, "files": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(target.iterdir())}})
        manifest = {"schema": 1, "release": "growhavenV0.1.3", "stage": "development-incomplete",
                    "broadcast_authorized": False, "chain": "onyx-1",
                    "source_commit": subprocess.check_output(["git", "-C", str(ROOT), "rev-parse", "HEAD"], text=True).strip(),
                    "packages": packages, "existing_dependency": PREFIX + "grow",
                    "implemented": ["referral-registration-only"],
                    "blocked": ["qualification", "rewards", "leaderboards", "land", "fence-nft", "equip", "migration", "audit"]}
        (dst / "manifest.json").write_text(json.dumps(manifest, sort_keys=True, indent=2) + "\n")
    print("Unsigned incomplete V0.1.3 development candidate. Do not deploy.")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Specify new output directory")
    build(sys.argv[1])
