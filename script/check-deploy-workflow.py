# Validate the workflow's actual run blocks, not only its standalone scripts.
import pathlib
import subprocess
import yaml

p = pathlib.Path(".github/workflows/deploy-gno.yml")
doc = yaml.safe_load(p.read_text())
steps = doc["jobs"]["deploy"]["steps"]
expected = [
    "Install pinned official Gno toolchain",
    "Require successful CI for this exact economy commit before signing",
    "Verify source and realm",
    "Verify existing realm without signing",
    "Simulate or deploy with disposable testnet keybase",
]
assert [s["name"] for s in steps if "name" in s] == expected
for s in steps:
    if "run" in s:
        subprocess.run(["bash", "-n"], input=s["run"], text=True, check=True)
    if "GNO_MNEMONIC" in s.get("env", {}):
        assert s["name"] == expected[-1]
assert steps[-1]["if"] == "inputs.mode != 'verify'"
assert steps[-2]["if"] == "inputs.mode == 'verify'"
assert steps[-4]["if"] == "inputs.package == 'economy' && inputs.mode != 'verify'"
print("Deployment workflow syntax, unique steps and secret boundaries verified")
