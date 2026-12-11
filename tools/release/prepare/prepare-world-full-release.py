#!/usr/bin/env python3
"""Copy the canonical World source verbatim to a disposable release directory."""
from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parent.parent.parent.parent
source = root / "contracts/gno/world"
realm = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full"
if len(sys.argv) != 2:
    raise SystemExit("Specify one new output directory")
dst = Path(sys.argv[1]).resolve()
if dst.exists() or dst == root or root in dst.parents:
    raise SystemExit("Use a new temporary directory outside the repository")
expected = {"farm.gno", "valley.gno", "profession.gno", "market.gno",
            "leaderboard.gno", "needs.gno", "assets.gno", "continuation.gno",
            "social-assets.gno", "productive-nft.gno", "production.gno", "conversion.gno", "v01-foundation.gno", "v01-kitchen.gno", "v01-farmer.gno", "v01-compost.gno", "v01-farm-tools.gno", "v01-tool-art.gno", "v01-ranch-care.gno", "v01-apiary.gno", "v01-ranch-property.gno", "v01-ranch-feed.gno", "v01-ranch-breeding.gno", "v01-cafe.gno", "v01-workshop.gno"}
files = {p.name for p in source.glob("*.gno") if not p.name.endswith("_test.gno")}
if files != expected:
    raise SystemExit("Unexpected canonical source files")
if (source / "gnomod.toml").read_text() != f'module = "{realm}"\ngno = "0.9"\n':
    raise SystemExit("Unexpected release namespace")
dst.mkdir()
for p in source.glob("*.gno"):
    if not p.read_text().startswith("package world_full\n"):
        raise SystemExit(f"Unexpected package declaration: {p.name}")
    shutil.copyfile(p, dst / p.name)
shutil.copyfile(source / "gnomod.toml", dst / "gnomod.toml")
print("Prepared canonical World package without source rewriting:", realm)
