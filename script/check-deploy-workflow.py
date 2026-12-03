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
assert steps[-4]["if"] == "inputs.package != 'valley' && inputs.mode == 'deploy'"
print("Deployment workflow syntax, unique steps and secret boundaries verified")

# Test exact staged-byte authorization offline in a disposable repository copy.
# A stub curl is the only possible network boundary; no real signer is run.
import os
import shutil
import tempfile

safe_env = dict(os.environ, GITHUB_REF="refs/heads/main",
    GITHUB_REPOSITORY="ntfound-dev/Growhaven", DEPLOY_MODE="deploy",
    GNO_CHAIN_ID="onyx-1", GNO_RPC_URL="https://rpc.onyx.testnets.gno.land:443",
    GNO_DEPLOYER_ADDRESS="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",
    GNO_MNEMONIC="dummy-not-a-seed", GNO_KEY_PASSWORD="dummy-not-a-password",
    GNO_PACKAGE="world_full")
with tempfile.TemporaryDirectory() as tmp:
    root = pathlib.Path(tmp)
    (root / "script").mkdir()
    (root / "contracts").mkdir()
    for name in ("deploy-gno-onyx.sh", "prepare-world-full-release.py"):
        shutil.copyfile(pathlib.Path("script") / name, root / "script" / name)
    shutil.copytree("contracts/world", root / "contracts/world")
    bin_dir = root / "bin"
    bin_dir.mkdir()
    for name in ("curl", "gnokey"):
        stub = bin_dir / name
        stub.write_text("#!/bin/sh\necho 'OFFLINE NETWORK BOUNDARY' >&2\nexit 42\n")
        stub.chmod(0o755)
    safe_env["PATH"] = str(bin_dir) + os.pathsep + os.environ["PATH"]
    cmd = ["bash", str(root / "script/deploy-gno-onyx.sh")]
    exact = subprocess.run(cmd, env=safe_env, capture_output=True, text=True, timeout=10)
    assert exact.returncode == 42 and "Exact simulated World full source manifest verified." in exact.stdout
    assert "OFFLINE NETWORK BOUNDARY" in exact.stderr
    with (root / "contracts/world/farm.gno").open("a") as f:
        f.write("\n// intentionally changed release bytes\n")
    changed = subprocess.run(cmd, env=safe_env, capture_output=True, text=True, timeout=10)
    assert changed.returncode != 0 and "Release source differs from simulated source: farm.gno" in changed.stderr
    assert "OFFLINE NETWORK BOUNDARY" not in changed.stderr
print("Exact World full release manifest accepts approved bytes and rejects altered bytes before network or signer access")
