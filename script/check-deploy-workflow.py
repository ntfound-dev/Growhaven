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
assert steps[-4]["if"] == "inputs.mode == 'initialize' || inputs.mode == 'register' || inputs.mode == 'resubmit' || (inputs.package != 'valley' && inputs.mode == 'deploy')"
print("Deployment workflow syntax, unique steps and secret boundaries verified")

# The former Coin-only release manifest is historical, not authorization.
# Test the new GROW hold without network or signing tools.
import os
safe_env = dict(os.environ, GITHUB_REF="refs/heads/main",
    GITHUB_REPOSITORY="ntfound-dev/Growhaven", DEPLOY_MODE="deploy",
    GNO_CHAIN_ID="onyx-1", GNO_RPC_URL="https://rpc.onyx.testnets.gno.land:443",
    GNO_DEPLOYER_ADDRESS="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",
    GNO_MNEMONIC="dummy-not-a-seed", GNO_KEY_PASSWORD="dummy-not-a-password",
    GNO_PACKAGE="world_full")
held = subprocess.run(["bash", "script/deploy-gno-onyx.sh"], env=safe_env,
    capture_output=True, text=True, timeout=5)
assert held.returncode != 0 and "World Full deployment requires manual workflow dispatch" in held.stderr
print("World Full automatic broadcast denied before network/signing access")
grow_held = subprocess.run(["bash", "script/deploy-gno-onyx.sh"], env=dict(safe_env, GNO_PACKAGE="grow"), capture_output=True, text=True, timeout=5)
assert grow_held.returncode != 0 and "GROW deployment requires manual workflow dispatch" in grow_held.stderr
assert "grow" in doc["on" if "on" in doc else True]["workflow_dispatch"]["inputs"]["package"]["options"]
print("GROW automatic broadcast denied")
assert 'check-grow-source.mjs" --require-initialized' in pathlib.Path("script/deploy-gno-onyx.sh").read_text()
print("World Full requires initialized and registered GROW before signer access")
import tempfile
with tempfile.TemporaryDirectory() as tmp:
    dst = pathlib.Path(tmp) / "grow"
    subprocess.run(["python3", "script/prepare-grow-release.py", str(dst)], check=True)
    expected = {"token.gno", "rewards.gno", "reward-proof.gno", "premium.gno", "conversion.gno", "gnomod.toml"}
    assert {f.name for f in dst.iterdir()} == expected
    for name in expected:
        assert (dst/name).read_bytes() == (pathlib.Path("contracts/grow")/name).read_bytes()
    cmd = ["python3", "script/check-grow-release-manifest.py", str(dst)]
    subprocess.run(cmd, check=True)
    subprocess.run(cmd + ["deploy"], check=True)  # Historical manifest evidence only.
    subprocess.run(cmd + ["resubmit"], check=True)
    token = dst/"token.gno"
    original = token.read_bytes()
    token.write_bytes(original + b"\n")
    assert subprocess.run(cmd, capture_output=True).returncode != 0
    assert subprocess.run(cmd + ["deploy"], capture_output=True).returncode != 0
    assert subprocess.run(cmd + ["resubmit"], capture_output=True).returncode != 0
    token.write_bytes(original)
    (dst/"unexpected.gno").write_text("package grow")
    assert subprocess.run(cmd, capture_output=True).returncode != 0
    (dst/"unexpected.gno").unlink()
    token.unlink()
    assert subprocess.run(cmd, capture_output=True).returncode != 0
    token.write_bytes(original)
    subprocess.run(cmd, check=True)
    # Isolated copy: absent or tampered approval must deny deployment while
    # preserving the ability to validate simulation bytes.
    import shutil
    isolated = pathlib.Path(tmp) / "isolated"
    (isolated/"script").mkdir(parents=True)
    (isolated/"contracts/release").mkdir(parents=True)
    checker = isolated/"script/check-grow-release-manifest.py"
    shutil.copyfile("script/check-grow-release-manifest.py", checker)
    for name in ("grow-onyx-simulation.json", "grow-onyx-addpkg-approval.json", "grow-onyx-resubmit-approval.json"):
        shutil.copyfile(pathlib.Path("contracts/release")/name, isolated/"contracts/release"/name)
    approval = isolated/"contracts/release/grow-onyx-addpkg-approval.json"
    approved = approval.read_text()
    isolated_cmd = ["python3", str(checker), str(dst)]
    subprocess.run(isolated_cmd + ["deploy"], check=True)
    approval.unlink()
    assert subprocess.run(isolated_cmd + ["deploy"], capture_output=True).returncode != 0
    subprocess.run(isolated_cmd, check=True)
    approval.write_text(approved.replace("manual-addpkg-only", "other"))
    assert subprocess.run(isolated_cmd + ["deploy"], capture_output=True).returncode != 0
    retry = isolated/"contracts/release/grow-onyx-resubmit-approval.json"
    retry_original = retry.read_text()
    subprocess.run(isolated_cmd + ["resubmit"], check=True)
    retry.unlink()
    assert subprocess.run(isolated_cmd + ["resubmit"], capture_output=True).returncode != 0
    retry.write_text(retry_original.replace("35000000", "20000000"))
    assert subprocess.run(isolated_cmd + ["resubmit"], capture_output=True).returncode != 0
    retry.write_text(retry_original.replace('"inert"', '"live"'))
    assert subprocess.run(isolated_cmd + ["resubmit"], capture_output=True).returncode != 0
print("Exact GROW production staging and scoped inert resubmission authorization verified; no fixtures")

# Exhaustive local state/mode/package matrix, no network or signer.
for pkg in ("valley", "economy", "world", "world_full", "grow", "unknown"):
    for mode in ("simulate", "deploy", "resubmit", "unknown"):
        for status in ("absent", "inert", "live", "unknown"):
            allowed = ((pkg in ("valley", "economy", "world") and mode in ("simulate", "deploy") and status == "absent")
                       or (pkg == "world_full" and mode in ("simulate", "deploy") and status == "absent")
                       or (pkg == "grow" and mode == "simulate" and status in ("absent", "inert"))
                       or (pkg == "grow" and mode == "resubmit" and status == "inert"))
            got = subprocess.run(["bash", "script/check-onyx-package-state.sh", pkg, mode, status], capture_output=True)
            assert (got.returncode == 0) == allowed, (pkg, mode, status, got.stderr)
assert "resubmit" in doc["on" if "on" in doc else True]["workflow_dispatch"]["inputs"]["mode"]["options"]
deploy_script = pathlib.Path("script/deploy-gno-onyx.sh").read_text()
assert 'if [[ "$package" == grow ]]; then max_deposit=35000000; fi' in deploy_script
assert 'bash "$root/script/check-onyx-package-state.sh" "$package" "$DEPLOY_MODE" "$status"' in deploy_script
assert 'if [[ "$DEPLOY_MODE" != simulate ]]; then simulate=test; fi' in deploy_script
print("Resubmission state policy verified; all live targets denied")

# Require all active candidate shards; historical and extended lifecycle tests
# remain available through a separate manual workflow, never silently skipped.
ci_doc = yaml.safe_load(pathlib.Path(".github/workflows/ci.yml").read_text())
assert ci_doc["concurrency"]["cancel-in-progress"] == "${{ github.event_name == 'push' }}"
ci = ci_doc["jobs"]
signed = ci["gno-signed"]
expected_signed = {
    "grow-market": "bash script/gno-conversion-local-smoke.sh grow-market",
    "canonical-world": "bash script/gno-continuation-local-smoke.sh full",
    "state-scale": "bash script/gno-conversion-local-smoke.sh state-scale",
    "nft-lifecycle": "bash script/gno-conversion-local-smoke.sh nft-lifecycle",
    "grow-settlement": "bash script/gno-conversion-local-smoke.sh grow-settlement",
    "conversion": "bash script/gno-conversion-local-smoke.sh",
    "controller": "bash script/gno-conversion-local-smoke.sh controller",
    "presale": "bash script/gno-conversion-local-smoke.sh presale",
    "presale-refund": "bash script/gno-conversion-local-smoke.sh presale-refund",
}
extended_doc = yaml.safe_load(pathlib.Path(".github/workflows/gno-extended.yml").read_text())
assert set(extended_doc["on" if "on" in extended_doc else True]) == {"workflow_dispatch"}
extended = extended_doc["jobs"]
expected_extended = {
    "legacy": "bash script/gno-local-smoke.sh",
    "economy": "bash script/gno-economy-local-smoke.sh",
    "world": "bash script/gno-economy-local-smoke.sh world",
}
extended_shards = extended["gno-signed"]["strategy"]["matrix"]["include"]
assert len(extended_shards) == len(expected_extended)
assert {s["suite"]: s["command"] for s in extended_shards} == expected_extended
assert not set(expected_signed) & set(expected_extended)
assert [s["name"] for s in ci["gno-unit"]["steps"] if s.get("name","").startswith("Compile")] == ["Compile and test canonical World package", "Compile and test separate fixed-supply GROW candidate"]
assert extended["gno-realm"] == ci["gno-realm"]
shards = signed["strategy"]["matrix"]["include"]
assert len(shards) == len(expected_signed)
assert {s["suite"]: s["command"] for s in shards} == expected_signed
assert signed["strategy"]["fail-fast"] is False
for job in (signed, ci["gno-unit"]):
    assert not job.get("continue-on-error") and "if" not in job
    for step in job["steps"]:
        assert not step.get("continue-on-error")
gate = ci["gno-realm"]
assert set(gate["needs"]) == {"gno-unit", "gno-signed"}
assert gate["if"] == "${{ always() }}"
assert gate["steps"][0]["env"] == {
    "UNIT_RESULT": "${{ needs.gno-unit.result }}",
    "SIGNED_RESULT": "${{ needs.gno-signed.result }}",
}
assert 'test "$UNIT_RESULT" = success' in gate["steps"][0]["run"]
assert 'test "$SIGNED_RESULT" = success' in gate["steps"][0]["run"]
print("Nine active signed suites and three manual legacy suites verified; aggregate gate unchanged")

# All active CI and deployment toolchains must use the same immutable release.
release = "v1.8.1-rc.1"
source = "296f29ac3a70e2110bdc84c0975aa43625b31132"
digests = {
    "gno": "88d7064a54eb1e177b6c369f3a09e1f02c8cae331a147d596092917f5c0b5b60",
    "gnodev": "8298463fe4cdea821d0377239c280eef352867d4522d4a147523006460a6a5b1",
    "gnokey": "249586f30681e39d9703a3b735b27e10dc3167e25d8dc5cd4663ae55736e6142",
}
for workflow, binaries in ((p, ("gno", "gnokey")), (pathlib.Path(".github/workflows/ci.yml"), ("gno", "gnokey", "gnodev"))):
    body = workflow.read_text()
    assert "v1.8.0-rc.1" not in body
    assert "git clone --depth 1 --branch " + release in body
    assert source in body
    for binary in binaries:
        assert f"/releases/download/{release}/{binary}_linux_amd64" in body
        assert f'{digests[binary]}  $RUNNER_TEMP/gno-bin/{binary}" | sha256sum --check' in body
assert source in pathlib.Path("script/stage-grow-dependency.sh").read_text()
print("Active Gno release, source commit and binary checksum pins aligned")

# Explicit frontend/client-test-only pushes may omit the heavy suite, never a contract/deployment change.
triggers = ci_doc["on" if "on" in ci_doc else True]
ui_doc = yaml.safe_load(pathlib.Path(".github/workflows/browser-acceptance.yml").read_text())
ui_triggers = ui_doc["on" if "on" in ui_doc else True]
assert "workflow_dispatch" in triggers
for event in ("push", "pull_request"):
    ignored = set(triggers[event]["paths-ignore"])
    frontend = set(ui_triggers[event]["paths"])
    # Build inputs and shared modules run both the full and browser suites.
    both = {"gno3d/world-hud.mjs", "gno3d/workpath.mjs", "script/frontend-files.mjs",
            "script/build-frontend.mjs", "script/serve.mjs", "package.json", "package-lock.json", "vercel.json"}
    assert both.isdisjoint(ignored)
    assert frontend == (ignored - {"docs/**"}) | both
    assert ignored == {"gno3d/*.html", "gno3d/*.css", "gno3d/assets/**", "gno3d/game.mjs", "gno3d/controls.mjs", "gno3d/crop-ui.mjs", "gno3d/launcher.mjs", "gno3d/play-entry.mjs", "gno3d/world-profile-panel.mjs", "gno3d/village.mjs", "gno3d/village-layout.mjs", "gno3d/asset-catalog-ui.mjs", "gno3d/nft-market-ui.mjs", "gno3d/economy-ui.mjs", "gno3d/world-ui.mjs", "gno3d/grow-ui.mjs", "gno3d/town-feed.mjs", "gno3d/roads.mjs", "gno3d/layout.mjs", "index.html", "tests/growhaven-hud.test.mjs", "script/browser-acceptance.mjs", ".github/workflows/browser-acceptance.yml", "docs/**"} | {"gno3d/chain/*.mjs","gno3d/world-play.mjs","gno3d/village-trade.mjs","gno3d/asset-catalog.mjs","gno3d/nft-metadata.mjs","gno3d/grow-view.mjs","tests/growhaven-world-client.test.mjs","tests/growhaven-world-wallet.test.mjs","tests/growhaven-world-full-scope.test.mjs","tests/growhaven-world-panel.test.mjs","tests/growhaven-world-farm.test.mjs","tests/growhaven-village.test.mjs","tests/growhaven-village-trade.test.mjs","tests/growhaven-gno-adapter.test.mjs","tests/growhaven-gno-readiness.test.mjs","tests/growhaven-chain-contract.test.mjs","tests/growhaven-entry.test.mjs","tests/growhaven-farm-session.test.mjs","tests/growhaven-launcher.test.mjs","tests/growhaven-economy.test.mjs","tests/nft-market.test.mjs","tests/nft-portfolio.test.mjs","tests/grow-adapter.test.mjs","tests/grow-contract.test.mjs","tests/grow-view.test.mjs"}
    assert "gno3d/**" not in ignored and "contracts/**" not in ignored
    assert "gno3d/realm/**" not in ignored and "contracts/world/**" not in ignored
    assert "tests/growhaven-world-source-lock.test.mjs" not in ignored
    assert "script/**" not in ignored and ".github/workflows/ci.yml" not in ignored
assert "npm run check" in [step.get("run") for step in ui_doc["jobs"]["chromium"]["steps"]]
print("Frontend/client CI routing verified; release workflow remains manual and full")

# Controller writes are manual, fixed method, fixed signer, zero attached funds.
controller_script = pathlib.Path("script/grow-controller-onyx.sh").read_text()
assert "maketx call" in controller_script and "-simulate test" in controller_script
assert "-max-deposit 5000000ugnot" in controller_script and "-gas-wanted 30000000" in controller_script
assert "-send" not in controller_script
for mode in ("initialize", "register"):
    assert mode in doc["on" if "on" in doc else True]["workflow_dispatch"]["inputs"]["mode"]["options"]
    rejected = subprocess.run(["bash", "script/grow-controller-onyx.sh"], env=dict(safe_env, DEPLOY_MODE=mode, GNO_PACKAGE="world_full"), capture_output=True, text=True, timeout=5)
    assert rejected.returncode != 0
print("Controller operation boundaries verified")

# World Full storage probe is a separate read-only local step, not a replacement
# for the existing state-scale or signed canonical acceptance test.
probe = [s for s in signed["steps"] if s.get("name") == "Measure exact production World Full storage on disposable local node"]
assert len(probe) == 1 and probe[0]["if"] == "matrix.suite == 'state-scale'"
assert probe[0]["run"] == "bash script/measure-world-storage-local.sh"
assert '''if [[ "$package" == world_full ]]; then
  gas_wanted=250000000
  max_deposit=70000000''' in deploy_script
assert 'python3 "$root/script/check-world-release-manifest.py" "$work/pkg"' in deploy_script
assert 'World Full deployment requires exact checked-out CI commit' in deploy_script
assert 'if [[ "$package" == grow ]]; then max_deposit=35000000; fi' in deploy_script
assert 'simulate=only' in deploy_script
subprocess.run(["bash", "-n", "script/measure-world-storage-local.sh"], check=True)
print("World Full simulation and local storage evidence remain separate from broadcast authorization")

# Historical World Full approval is immutable. V0.1 candidate must NOT inherit it.
with tempfile.TemporaryDirectory() as tmp:
    dst = pathlib.Path(tmp) / "world"
    subprocess.run(["python3", "script/prepare-world-full-release.py", str(dst)], check=True)
    for f in dst.glob("*_test.gno"):
        f.unlink()
    canonical = pathlib.Path('contracts/world')
    assert {p.name for p in dst.iterdir()} == {p.name for p in canonical.iterdir() if p.name == 'gnomod.toml' or (p.suffix == '.gno' and not p.name.endswith('_test.gno'))}
    cmd = ["python3", "script/check-world-release-manifest.py", str(dst)]
    result = subprocess.run(cmd, capture_output=True, text=True)
    assert result.returncode != 0 and 'staged file set differs' in result.stderr
    original = (dst/"farm.gno").read_bytes()
    (dst/"farm.gno").write_bytes(original+b"\n")
    assert subprocess.run(cmd, capture_output=True).returncode != 0
    (dst/"farm.gno").write_bytes(original)
    (dst/"unexpected.gno").write_text("package world_full")
    assert subprocess.run(cmd, capture_output=True).returncode != 0
    (dst/"unexpected.gno").unlink()
    isolated = pathlib.Path(tmp)/"isolated"
    (isolated/"script").mkdir(parents=True)
    (isolated/"contracts/release").mkdir(parents=True)
    checker = isolated/"script/check-world-release-manifest.py"
    shutil.copyfile("script/check-world-release-manifest.py", checker)
    for name in ("world-full-onyx-simulation.json", "world-full-onyx-addpkg-approval.json"):
        shutil.copyfile(pathlib.Path("contracts/release")/name, isolated/"contracts/release"/name)
    iso = ["python3",str(checker),str(dst)]
    assert subprocess.run(iso,capture_output=True).returncode != 0
    approval=isolated/"contracts/release/world-full-onyx-addpkg-approval.json"
    approved=approval.read_text()
    approval.unlink()
    assert subprocess.run(iso,capture_output=True).returncode != 0
    approval.write_text(approved.replace("70000000","200000000"))
    assert subprocess.run(iso,capture_output=True).returncode != 0
    approval.write_text(approved)
    manifest=isolated/"contracts/release/world-full-onyx-simulation.json"
    manifest.write_text(manifest.read_text()+"\n")
    assert subprocess.run(iso,capture_output=True).returncode != 0
print("Historical World Full approval rejects changed V0.1 source; no broadcast authorized")
