#!/usr/bin/env python3
"""Stage only exact GROW production sources for an isolated simulation."""
from pathlib import Path
import shutil
import sys
root=Path(__file__).resolve().parent.parent.parent.parent
src=root/"contracts/gno/grow"
realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow"
if len(sys.argv)!=2:
    raise SystemExit("Specify one new temporary directory")
dst=Path(sys.argv[1]).resolve()
if dst.exists() or dst==root or root in dst.parents:
    raise SystemExit("Use a new directory outside the repository")
expected={"token.gno","rewards.gno","reward-proof.gno","premium.gno","conversion.gno"}
assert {p.name for p in src.glob("*.gno") if not p.name.endswith("_test.gno")}==expected
assert (src/"gnomod.toml").read_text()==f'module = "{realm}"\ngno = "0.9"\n'
dst.mkdir()
for name in sorted(expected):
    assert (src/name).read_text().startswith("package grow\n")
    shutil.copyfile(src/name,dst/name)
shutil.copyfile(src/"gnomod.toml",dst/"gnomod.toml")
print("Staged exact GROW source (no test files or fixtures)")
