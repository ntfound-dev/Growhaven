#!/usr/bin/env python3
"""Build an isolated public Onyx test candidate from the tested continuation.
Never modify /world or repository source. No migration or signing here.
"""
import pathlib, subprocess, sys
root=pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv)!=2: raise SystemExit('Specify one new output directory')
dst=pathlib.Path(sys.argv[1]).resolve()
realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_trial"
if len(sys.argv)!=2 or dst.exists() or dst==root or root in dst.parents:
    raise SystemExit("Use a new temporary directory outside the repository")
subprocess.run([sys.executable,str(root/"script/prepare-world-continuation.py"),str(dst)],check=True)
expected={"farm.gno","valley.gno","profession.gno","market.gno","leaderboard.gno","needs.gno","assets.gno","continuation.gno","social-assets.gno","productive-nft.gno"}
files={p.name for p in dst.glob("*.gno") if not p.name.endswith("_test.gno")}
if files!=expected:
    raise SystemExit("Unexpected release source files")
for p in dst.glob("*.gno"):
    s=p.read_text()
    if not s.startswith("package world\n"):
        raise SystemExit("Unexpected package declaration")
    s=s.replace("package world\n","package world_trial\n",1)
    if p.name=="valley.gno":
        s=s.replace("# Growhaven World v3\\n\\nFarms claimed:","# Growhaven — isolated Onyx test farm\\n\\nFarms claimed:").replace("Claim a farm, trade through escrow, view weekly scores, care for your character and own productive hens.","Claim a fresh test farm, choose a profession, trade, build, complete quests and care for productive assets. This ledger is separate from the existing World.")
    p.write_text(s)
(dst/"gnomod.toml").write_text(f'module = "{realm}"\ngno = "0.9"\n')
print("Prepared isolated Onyx test package:",realm)
