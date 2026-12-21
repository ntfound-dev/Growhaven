#!/usr/bin/env python3
"""Read-only verification of an isolated, token-bound Testnet candidate.

This does not deploy, fund, migrate, enable public token writes or sign.
"""
import argparse
import json
from pathlib import Path
import re

from deploy_testnet import ROOT, RPC, PASSPHRASE, CORE, FILES, cli, strkey, read_limits, deployed_hash, view
from plan_persistent_grow import REQUEST, DISPOSABLE_TOKEN, validate_alias

CORE_REQUEST = REQUEST.parent / "2026-12-21-protocol30-core.json"


def public_ids():
    source = (ROOT / "packages/wallet/stellar/networks.mjs").read_text()
    ids = dict(re.findall(r"(world|rules|ranking|settlement|commerce):'([A-Z2-7]{56})'", source))
    if set(ids) != set(CORE):
        raise ValueError("Cannot identify current public core; refusing verification")
    return set(ids.values())


def integer(value):
    if isinstance(value, bool) or not re.fullmatch(r"0|[1-9][0-9]*", str(value)):
        raise ValueError("Expected a nonnegative on-chain integer")
    return int(value)


def check_manifest(token_plan, candidate, *, current):
    reviewed = json.loads(REQUEST.read_text())
    core_review = json.loads(CORE_REQUEST.read_text())
    for plan in (token_plan, candidate):
        if plan.get("network") != PASSPHRASE or plan.get("rpc") != RPC or plan.get("activation_authorized") is not False:
            raise ValueError("Only non-activated Testnet manifests are accepted")
    if token_plan.get("disposable_authorities") is not False:
        raise ValueError("Operator-controlled token required")
    if set(token_plan["contracts"]) != {"grow"}:
        raise ValueError("Separate token-only manifest required")
    token = token_plan["contracts"]["grow"]
    if token["id"] == DISPOSABLE_TOKEN or token["status"] != "verified" or token["sha256"] != reviewed["wasm"]["sha256"]:
        raise ValueError("Unverified or disposable token")
    for key, expected in (("build_run_id", reviewed["build_run"]), ("build_commit", reviewed["build_commit"]),
                          ("artifact_id", reviewed["artifact_id"]), ("artifact_digest", reviewed["artifact_digest"])):
        if token_plan.get(key) != expected:
            raise ValueError("Token artifact provenance mismatch")
    config = token["constructor"]
    strkey(config["controller"], 48)
    strkey(config["registrar"], 48)
    if config["controller"] == config["registrar"] or token_plan["source"] != config["controller"]:
        raise ValueError("Invalid token authorities")
    if candidate.get("settlement") != "TestSettlement" or candidate.get("review") != "Disabled":
        raise ValueError("Candidate must use conversion-only TestSettlement configuration")
    if candidate.get("token") != token["id"] or set(candidate["contracts"]) != set(CORE):
        raise ValueError("Candidate token or module set mismatch")
    ids = {name: row["id"] for name, row in candidate["contracts"].items()}
    all_ids = [token["id"], *ids.values()]
    for cid in all_ids:
        strkey(cid, 16)
    if len(set(all_ids)) != len(all_ids) or set(all_ids) & current:
        raise ValueError("Candidate must be isolated from the public core")
    for name, row in candidate["contracts"].items():
        if row["status"] != "verified" or row["sha256"] != core_review["wasm"][FILES[name]][1]:
            raise ValueError("Unreviewed module: " + name)
    return token, ids


def verify(token_plan, candidate, *, current, read, code_hash):
    token, ids = check_manifest(token_plan, candidate, current=current)
    cid = token["id"]
    for row in [token, *candidate["contracts"].values()]:
        if code_hash(row["id"]) != row["sha256"]:
            raise ValueError("On-chain WASM hash mismatch")
    actual = read(cid, "distribution_config")
    expected = token["constructor"]
    if any(actual[k] != expected[k] for k in ("controller", "registrar")) or integer(actual["launch"]) != integer(expected["launch"]):
        raise ValueError("On-chain token authority or launch mismatch")
    if integer(read(cid, "decimals")) != 6 or read(cid, "symbol") != "TGROW":
        raise ValueError("Token metadata mismatch")
    if integer(read(cid, "supply_target")) != 100_000_000 * 10**6 or integer(read(cid, "total_supply")) > 100_000_000 * 10**6:
        raise ValueError("Unexpected token supply")
    for selector, name in enumerate(("commerce", "rules", "ranking", "settlement"), 1):
        if read(ids["world"], "contract_addr", "--kind", str(selector)) != ids[name]:
            raise ValueError("World binding mismatch: " + name)
    for name in ("commerce", "ranking", "settlement"):
        if read(ids[name], "world") != ids["world"]:
            raise ValueError("Reciprocal binding mismatch: " + name)
    vault = ids["settlement"]
    if read(vault, "conversion_enabled") is not True or read(vault, "treasury") is not None or integer(read(ids["world"], "stat", "--kind", "4")) != 0:
        raise ValueError("Unexpected conversion/paid checkout configuration")
    custody = read(vault, "custody")
    state = read(vault, "state")
    if not custody or custody["token"] != cid:
        raise ValueError("Custody token mismatch or insolvency")
    principal, conversion, balance, surplus = (integer(custody[k]) for k in ("principal", "conversion", "balance", "surplus"))
    funded, available, paid, spent = (integer(state[k]) for k in ("funded", "available", "paid", "coin_spent"))
    if balance != principal + conversion + surplus or conversion != available or funded != available + paid or paid != spent * 100:
        raise ValueError("Custody or conversion accounting mismatch")
    if integer(read(cid, "balance", "--account", vault)) != balance:
        raise ValueError("Independent token balance mismatch")
    return {"binding_verified": True, "custody_verified": True,
            "principal_base_units": str(principal), "conversion_available_base_units": str(available),
            "conversion_funded": available > 0, "paid_checkout": False,
            "activation_authorized": False,
            "note": "Read-only candidate verification; signed tests, funding provenance and migration review remain separate."}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True, help="Local funded Testnet identity alias for simulation")
    p.add_argument("--token-manifest", required=True, type=Path)
    p.add_argument("--candidate-manifest", required=True, type=Path)
    a = p.parse_args()
    validate_alias(a.source)
    if not re.search(r"\b30\.0\.1\b", cli("--version")):
        raise RuntimeError("Use Stellar CLI 30.0.1")
    read_limits()
    token_plan = json.loads(a.token_manifest.read_text())
    candidate = json.loads(a.candidate_manifest.read_text())
    result = verify(token_plan, candidate, current=public_ids(),
                    read=lambda *args: view(a.source, *args), code_hash=deployed_hash)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
