#!/usr/bin/env python3
"""Deploy a fresh Growhaven V0.1.6 Stellar Testnet world with GROW TokenTreasury.

Testnet only. Never mainnet. Does not migrate old player data. Does not print secrets.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "contracts/stellar/tools"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from testnet_limits import RPC, PASSPHRASE, read_limits
from deploy_testnet import NET, CORE, FILES, cli, digest, strkey, deployed_hash, save, view

SESSION_FILES = {
    "policy": "growhaven_session_policy_lab.wasm",
    "account": "growhaven_session_account_lab.wasm",
    "verifier": "growhaven_session_verifier_lab.wasm",
}
UNIT = 1_000_000
AUTO = os.environ.get("STELLAR_TESTNET_AUTO") == "1"


def confirm(prompt, expected):
    if AUTO:
        print(f"{prompt} [auto:{expected}]")
        return
    if input(prompt) != expected:
        raise SystemExit("Cancelled")


def friendbot(address):
    url = "https://friendbot.stellar.org/?addr=" + address
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            response.read()
    except Exception:
        # Already-funded Testnet accounts return an error; continue if the account exists.
        pass


def ensure_key(alias):
    try:
        address = cli("keys", "address", alias)
        strkey(address, 48)
        return address
    except subprocess.CalledProcessError:
        cli("keys", "generate", alias, "--network", "testnet", "--fund", capture=False)
        address = cli("keys", "address", alias)
        strkey(address, 48)
        return address


def invoke(source, contract, method, args, signers):
    from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval
    from stellar_sdk.contract import AssembledTransaction
    from stellar_sdk.soroban_rpc import AuthMode
    keys = {alias: Keypair.from_secret(cli("keys", "secret", alias)) for alias in signers}
    source_key = keys[source]
    with SorobanServer(RPC) as server:
        if server.get_network().passphrase != PASSPHRASE:
            raise RuntimeError("Wrong network")
        builder = TransactionBuilder(server.load_account(source_key.public_key), PASSPHRASE, base_fee=100)
        builder.append_invoke_contract_function_op(contract, method, args)
        tx = AssembledTransaction(builder.set_timeout(300), server, transaction_signer=source_key,
                                  auth_mode=AuthMode.RECORD_ALL_NOROOT)
        tx.simulate(restore=False)
        if tx.simulation.error or tx.simulation.restore_preamble:
            raise RuntimeError("Simulation failed: " + method)
        needed = set(map(str, tx.needs_non_invoker_signing_by()))
        for alias in signers:
            if keys[alias].public_key in needed:
                tx.authorize(keys[alias], valid_for_ledger_count=30)
        if list(tx.needs_non_invoker_signing_by()):
            raise RuntimeError("Incomplete authorization: " + method)
        tx.auth_mode = AuthMode.ENFORCE
        tx.prepare(restore=False)
        result = tx.sign_and_submit(force=True)
        receipt = tx.get_transaction_response
        if receipt.status.value != "SUCCESS":
            raise RuntimeError(method + " not confirmed")
        return {"hash": receipt.transaction_hash, "ledger": receipt.ledger, "result": result}


def deploy_one(source, wasm, salt, constructor_args, extra_aliases):
    from stellar_sdk import Keypair, SorobanServer, TransactionBuilder
    from stellar_sdk.contract import AssembledTransaction
    from stellar_sdk.soroban_rpc import AuthMode
    uploaded = cli("contract", "upload", "--wasm", wasm, "--source-account", source, *NET)
    expected = digest(Path(wasm))
    if uploaded != expected:
        raise RuntimeError("Uploaded hash mismatch")
    source_key = Keypair.from_secret(cli("keys", "secret", source))
    extras = [Keypair.from_secret(cli("keys", "secret", alias)) for alias in extra_aliases]
    with SorobanServer(RPC) as server:
        builder = TransactionBuilder(server.load_account(source_key.public_key), PASSPHRASE, base_fee=100)
        builder.append_create_contract_op(uploaded, source_key.public_key, constructor_args=constructor_args,
                                          salt=bytes.fromhex(salt))
        tx = AssembledTransaction(builder.set_timeout(300), server, transaction_signer=source_key,
                                  auth_mode=AuthMode.RECORD_ALL_NOROOT)
        tx.simulate(restore=False)
        if tx.simulation.error or tx.simulation.restore_preamble:
            raise RuntimeError("Constructor simulation failed")
        needed = set(map(str, tx.needs_non_invoker_signing_by()))
        for key in extras:
            if key.public_key in needed:
                tx.authorize(key, valid_for_ledger_count=30)
        if list(tx.needs_non_invoker_signing_by()):
            raise RuntimeError("Incomplete constructor authorization")
        tx.auth_mode = AuthMode.ENFORCE
        tx.prepare(restore=False)
        result = tx.sign_and_submit(force=True)
        receipt = tx.get_transaction_response
        if receipt.status.value != "SUCCESS":
            raise RuntimeError("Deployment not confirmed")
        from stellar_sdk import scval
        contract_id = scval.from_address(result).address
        if deployed_hash(contract_id) != expected:
            raise RuntimeError("Deployed hash mismatch")
        return contract_id, {"hash": receipt.transaction_hash, "ledger": receipt.ledger}


def plan_ids(source, salts):
    return {name: cli("contract", "id", "wasm", "--source-account", source, *NET, "--salt", salt)
            for name, salt in salts.items()}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--wasm-dir", required=True, type=Path)
    p.add_argument("--session-wasm-dir", required=True, type=Path)
    p.add_argument("--manifest", required=True, type=Path)
    p.add_argument("--submit", action="store_true")
    p.add_argument("--deployer", default="gh-v016-deployer")
    p.add_argument("--registrar", default="gh-v016-registrar")
    p.add_argument("--treasury", default="gh-v016-treasury")
    p.add_argument("--faucet", default="gh-v016-faucet")
    args = p.parse_args()
    if not re_alias(args.deployer) or not re_alias(args.registrar) or not re_alias(args.treasury) or not re_alias(args.faucet):
        p.error("Use local identity aliases")
    if not __import__("re").search(r"\b30\.0\.1\b", cli("--version")):
        raise RuntimeError("Use Stellar CLI 30.0.1")
    read_limits()
    wasm = {name: args.wasm_dir / file for name, file in FILES.items()}
    session = {name: args.session_wasm_dir / file for name, file in SESSION_FILES.items()}
    for path in list(wasm.values()) + list(session.values()):
        data = path.read_bytes()
        if data[:8] != b"\x00asm\x01\x00\x00\x00" or len(data) > 131072:
            raise RuntimeError("Invalid or oversized WASM: " + path.name)
    if args.manifest.exists():
        manifest = json.loads(args.manifest.read_text())
    else:
        if args.submit:
            p.error("Create the plan without --submit first")
        deployer = ensure_key(args.deployer)
        registrar = ensure_key(args.registrar)
        treasury = ensure_key(args.treasury)
        faucet = ensure_key(args.faucet)
        if len({deployer, registrar, treasury, faucet}) != 4:
            raise RuntimeError("Deployer, registrar, treasury and faucet must be distinct")
        salts = {name: secrets.token_hex(32) for name in list(CORE) + ["grow", "policy", "account_wasm", "verifier"]}
        ids = plan_ids(args.deployer, {k: v for k, v in salts.items() if k != "account_wasm"})
        launch = int(time.time()) + 12 * 60
        manifest = {
            "network": PASSPHRASE, "rpc": RPC, "release": "V0.1.6",
            "deployer_alias": args.deployer, "registrar_alias": args.registrar,
            "treasury_alias": args.treasury, "faucet_alias": args.faucet,
            "source": deployer, "registrar": registrar, "treasury": treasury, "faucet": faucet,
            "settlement": "TokenTreasury", "review": "Reviewer", "conversion": False,
            "launch": launch, "contracts": {}, "session": {},
        }
        for name, path in wasm.items():
            manifest["contracts"][name] = {"id": ids[name], "salt": salts[name], "sha256": digest(path),
                                           "bytes": path.stat().st_size, "status": "planned"}
        for name in ("policy", "verifier"):
            manifest["session"][name] = {"id": ids[name], "salt": salts[name], "sha256": digest(session[name]),
                                         "bytes": session[name].stat().st_size, "status": "planned"}
        manifest["session"]["account_wasm"] = {"sha256": digest(session["account"]),
                                               "bytes": session["account"].stat().st_size, "status": "planned"}
        args.manifest.parent.mkdir(parents=True, exist_ok=True)
        save(args.manifest, manifest)
        print(json.dumps({k: manifest[k] for k in ("source", "treasury", "launch", "contracts", "session")}, indent=2))
        print("Plan only; no deployment.")
        return
    if not args.submit:
        print(json.dumps(manifest, indent=2))
        return
    confirm("Type TESTNET V016 to deploy a fresh world: ", "TESTNET V016")
    from stellar_sdk import scval
    deployer, registrar, treasury, faucet = args.deployer, args.registrar, args.treasury, args.faucet
    for alias in (deployer, registrar, treasury, faucet):
        friendbot(cli("keys", "address", alias))
    # Token first so Settlement can bind TokenTreasury.
    grow = manifest["contracts"]["grow"]
    if deployed_hash(grow["id"]) is None:
        cid, receipt = deploy_one(deployer, wasm["grow"], grow["salt"], [
            scval.to_address(manifest["source"]), scval.to_address(manifest["registrar"]),
            scval.to_uint64(manifest["launch"])
        ], [registrar])
        if cid != grow["id"]:
            raise RuntimeError("TGROW ID mismatch")
        grow["status"] = "verified"
        grow["receipt"] = receipt
        save(args.manifest, manifest)
    # Register Testnet grants before launch.
    if int(time.time()) < manifest["launch"]:
        for beneficiary, amount in ((manifest["treasury"], 1_000_000 * UNIT), (manifest["faucet"], 4_000_000 * UNIT)):
            existing = view(deployer, grow["id"], "grant", "--pool", "public_presale", "--beneficiary", beneficiary)
            if not existing:
                invoke(deployer, grow["id"], "register_grant", [
                    scval.to_symbol("public_presale"), scval.to_address(beneficiary), scval.to_int128(amount)
                ], [deployer])
        wait = manifest["launch"] - int(time.time()) + 5
        if wait > 0:
            print(f"Waiting {wait}s for TGROW launch")
            time.sleep(wait)
    for alias, address in ((treasury, manifest["treasury"]), (faucet, manifest["faucet"])):
        grant = view(alias, grow["id"], "grant", "--pool", "public_presale", "--beneficiary", address)
        if grant and int(grant.get("released", 0)) == 0:
            invoke(alias, grow["id"], "claim_grant", [
                scval.to_symbol("public_presale"), scval.to_address(address)
            ], [alias])
    ids = {name: row["id"] for name, row in manifest["contracts"].items()}
    constructors = {
        "rules": [],
        "ranking": [scval.to_address(ids["world"])],
        "settlement": [scval.to_address(ids["world"]),
                       scval.to_vec([scval.to_symbol("TokenTreasury"), scval.to_address(ids["grow"]),
                                     scval.to_address(manifest["treasury"])])],
        "commerce": [scval.to_address(ids["world"]), scval.to_address(ids["settlement"])],
        "world": [scval.to_address(ids["settlement"]),
                  scval.to_vec([scval.to_symbol("Reviewer"), scval.to_address(manifest["source"])]),
                  scval.to_address(ids["ranking"]), scval.to_address(ids["rules"]),
                  scval.to_address(ids["commerce"])],
    }
    extras = {"settlement": [treasury], "world": [deployer]}
    for name in CORE:
        row = manifest["contracts"][name]
        if deployed_hash(row["id"]) is None:
            cid, receipt = deploy_one(deployer, wasm[name], row["salt"], constructors[name], extras.get(name, []))
            if cid != row["id"]:
                raise RuntimeError("Contract ID mismatch: " + name)
            row["receipt"] = receipt
        row["status"] = "verified"
        save(args.manifest, manifest)
    if view(deployer, ids["settlement"], "conversion_enabled") is not False:
        raise RuntimeError("Conversion must stay disabled")
    if view(deployer, ids["settlement"], "treasury") != manifest["treasury"]:
        raise RuntimeError("Treasury binding mismatch")
    # Session policy and verifier bound to the new World. Account WASM is uploaded for later enrollment.
    policy = manifest["session"]["policy"]
    if deployed_hash(policy["id"]) is None:
        cid, receipt = deploy_one(deployer, session["policy"], policy["salt"],
                                  [scval.to_address(ids["world"])], [])
        if cid != policy["id"]:
            raise RuntimeError("Policy ID mismatch")
        policy["receipt"] = receipt
    policy["status"] = "verified"
    verifier = manifest["session"]["verifier"]
    if deployed_hash(verifier["id"]) is None:
        cid, receipt = deploy_one(deployer, session["verifier"], verifier["salt"], [], [])
        if cid != verifier["id"]:
            raise RuntimeError("Verifier ID mismatch")
        verifier["receipt"] = receipt
    verifier["status"] = "verified"
    uploaded = cli("contract", "upload", "--wasm", session["account"], "--source-account", deployer, *NET)
    if uploaded != manifest["session"]["account_wasm"]["sha256"]:
        raise RuntimeError("Account WASM upload mismatch")
    manifest["session"]["account_wasm"]["status"] = "uploaded"
    manifest["core_verified"] = True
    save(args.manifest, manifest)
    print(json.dumps({
        "world": ids["world"], "grow": ids["grow"], "treasury": manifest["treasury"],
        "policy": policy["id"], "verifier": verifier["id"],
        "account_wasm": manifest["session"]["account_wasm"]["sha256"],
    }, indent=2))


def re_alias(value):
    import re
    return bool(re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", value)) and not re.fullmatch(r"[SG][A-Z2-7]{55}", value)


if __name__ == "__main__":
    main()
