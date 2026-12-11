#!/usr/bin/env python3
"""Stage a renamed World candidate for local signed integration only.
No manifest approval, signing key or public deployment route."""
from pathlib import Path
import subprocess
import sys
root = Path(__file__).resolve().parent.parent.parent.parent
if len(sys.argv) != 2:
    raise SystemExit("Specify a new disposable candidate directory")
dst = Path(sys.argv[1]).resolve()
subprocess.run([sys.executable, str(root/"tools/release/prepare/prepare-world-full-release.py"), str(dst)], check=True)
old = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full"
new = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1"
for p in dst.glob("*.gno"):
    s = p.read_text()
    assert s.startswith("package world_full\n")
    p.write_text(s.replace("package world_full\n", "package growhaven_v0_1\n", 1).replace(old, new))
p = dst/"gnomod.toml"
p.write_text(p.read_text().replace(old, new))
print("Local-only candidate namespace staged:", new)
