#!/usr/bin/env python3
"""Explicit local Testnet candidate deployment; never changes the public route."""
import argparse
import copy
import json
from pathlib import Path
import re
import secrets

from deploy_testnet import RPC, PASSPHRASE, NET, CORE, FILES, cli, digest, strkey, read_limits, deployed_hash, save, view
from plan_persistent_grow import validate_alias, write_new
from verify_settlement_candidate import CORE_REQUEST, public_ids, check_manifest, verify


def plan(source, token_plan, paths, *, current, predict, salt_factory):
    strkey(source, 48)
    reviewed = json.loads(CORE_REQUEST.read_text())
    token = token_plan["contracts"]["grow"]["id"]
    rows = {}
    for name in CORE:
        expected_size, expected_hash = reviewed["wasm"][FILES[name]]
        if paths[name].stat().st_size != expected_size or digest(paths[name]) != expected_hash:
            raise ValueError("Unreviewed artifact: " + name)
        salt = salt_factory()
        if not re.fullmatch(r"[0-9a-f]{64}", salt):
            raise ValueError("Invalid deployment salt")
        rows[name] = {"id": predict(salt), "salt": salt, "sha256": expected_hash, "status": "planned"}
    candidate = {"network": PASSPHRASE, "rpc": RPC, "source": source,
                 "settlement": "TestSettlement", "review": "Disabled", "token": token,
                 "activation_authorized": False, "contracts": rows}
    validate_plan(token_plan, candidate, current=current)
    return candidate


def validate_plan(token_plan, candidate, *, current):
    strkey(candidate["source"], 48)
    # Reuse the verifier's identity and provenance rules without claiming deployment.
    shadow = copy.deepcopy(candidate)
    for row in shadow["contracts"].values():
        if row["status"] not in ("planned", "submitting", "verified"):
            raise ValueError("Unknown or uncertain manifest status")
        if not re.fullmatch(r"[0-9a-f]{64}", row["salt"]):
            raise ValueError("Invalid salt")
        row["status"] = "verified"
    if len({row["salt"] for row in candidate["contracts"].values()}) != len(CORE):
        raise ValueError("Duplicate salts")
    return check_manifest(token_plan, shadow, current=current)


def constructor_values(ids, token, *, address, symbol, vector):
    # Wire types and order follow the pinned SDK30 contract specs.
    a = address
    return {"rules": [], "ranking": [a(ids["world"])],
            "settlement": [a(ids["world"]), vector([symbol("TestSettlement"), a(token)])],
            "commerce": [a(ids["world"])],
            "world": [a(ids["settlement"]), vector([symbol("Disabled")]),
                      a(ids["ranking"]), a(ids["rules"]), a(ids["commerce"])]}


def verify_token(source, token):
    cid = token["id"]
    if deployed_hash(cid) != token["sha256"]:
        raise ValueError("Token code hash mismatch")
    actual = view(source, cid, "distribution_config")
    expected = token["constructor"]
    if any(actual[k] != expected[k] for k in ("controller", "registrar")) or int(actual["launch"]) != expected["launch"]:
        raise ValueError("Token authorities or launch mismatch")
    if int(view(source, cid, "decimals")) != 6 or view(source, cid, "symbol") != "TGROW":
        raise ValueError("Token metadata mismatch")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True)
    p.add_argument("--token-manifest", required=True, type=Path)
    p.add_argument("--wasm-dir", required=True, type=Path)
    p.add_argument("--manifest", required=True, type=Path)
    p.add_argument("--submit", action="store_true")
    args = p.parse_args()
    validate_alias(args.source)
    if not re.search(r"\b30\.0\.1\b", cli("--version")):
        raise ValueError("Use Stellar CLI 30.0.1")
    read_limits()
    source = cli("keys", "address", args.source)
    current = public_ids()
    token_plan = json.loads(args.token_manifest.read_text())
    paths = {name: args.wasm_dir / FILES[name] for name in CORE}
    predict = lambda salt: cli("contract", "id", "wasm", "--source-account", args.source, *NET, "--salt", salt)
    if not args.manifest.exists():
        if args.submit:
            p.error("Create and review the plan without --submit first")
        candidate = plan(source, token_plan, paths, current=current, predict=predict,
                         salt_factory=lambda: secrets.token_hex(32))
        verify_token(args.source, token_plan["contracts"]["grow"])
        write_new(args.manifest, candidate)
        print(json.dumps(candidate, indent=2))
        print("Plan only; no deployment, migration or funding.")
        return
    candidate = json.loads(args.manifest.read_text())
    token, ids = validate_plan(token_plan, candidate, current=current)
    if source != candidate["source"]:
        raise ValueError("Deployment source changed")
    for name, row in candidate["contracts"].items():
        if digest(paths[name]) != row["sha256"] or predict(row["salt"]) != row["id"]:
            raise ValueError("Artifact or planned address changed")
    verify_token(args.source, token)
    print(json.dumps(candidate, indent=2))
    if not args.submit:
        return
    if input("Type TESTNET CANDIDATE to deploy five isolated modules: ") != "TESTNET CANDIDATE":
        raise SystemExit("Cancelled")
    from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval
    from stellar_sdk.contract import AssembledTransaction
    from stellar_sdk.soroban_rpc import AuthMode
    signer = Keypair.from_secret(cli("keys", "secret", args.source))
    if signer.public_key != source:
        raise ValueError("Local signer mismatch")
    constructors = constructor_values(ids, token["id"], address=scval.to_address,
                                      symbol=scval.to_symbol, vector=scval.to_vec)
    with SorobanServer(RPC) as server:
        if server.get_network().passphrase != PASSPHRASE:
            raise ValueError("Wrong network")
        for name in CORE:
            row = candidate["contracts"][name]
            actual = deployed_hash(row["id"])
            if actual is not None:
                if actual != row["sha256"] or row["status"] == "planned":
                    raise ValueError("Unexpected existing contract; investigate before resuming")
                # An uncertain receipt is not silently marked verified.
                if row["status"] != "verified":
                    raise ValueError("Prior submission uncertain; reconcile receipt before resuming")
                continue
            if row["status"] != "planned":
                raise ValueError("Missing or uncertain contract; do not redeploy automatically")
            row["status"] = "submitting"
            save(args.manifest, candidate)
            uploaded = cli("contract", "upload", "--wasm", paths[name], "--source-account", args.source, *NET)
            if uploaded != row["sha256"]:
                raise ValueError("Uploaded hash mismatch")
            builder = TransactionBuilder(server.load_account(source), PASSPHRASE, base_fee=100).append_create_contract_op(
                uploaded, source, constructor_args=constructors[name], salt=bytes.fromhex(row["salt"])).set_timeout(300)
            tx = AssembledTransaction(builder, server, transaction_signer=signer, auth_mode=AuthMode.RECORD_ALL_NOROOT)
            tx.simulate(restore=False)
            if tx.simulation.error or tx.simulation.restore_preamble or list(tx.needs_non_invoker_signing_by()):
                raise ValueError("Unexpected constructor authorization or restore")
            tx.auth_mode = AuthMode.ENFORCE
            tx.prepare(restore=False)
            if tx.simulation.error or tx.simulation.restore_preamble or not 0 < tx.built_transaction.transaction.fee <= 100_000_000:
                raise ValueError("Enforced simulation or deployment fee rejected")
            row["transaction_hash"] = tx.built_transaction.hash_hex()
            save(args.manifest, candidate)
            result = tx.sign_and_submit(force=True)
            receipt = tx.get_transaction_response
            if receipt.status.value != "SUCCESS":
                raise ValueError("Deployment not confirmed")
            row["receipt"] = {"hash": receipt.transaction_hash, "ledger": receipt.ledger, "status": receipt.status.value}
            save(args.manifest, candidate)
            if scval.from_address(result).address != row["id"] or deployed_hash(row["id"]) != row["sha256"]:
                raise ValueError("Deployed contract mismatch")
            row["status"] = "verified"
            save(args.manifest, candidate)
    result = verify(token_plan, candidate, current=current,
                    read=lambda *a: view(args.source, *a), code_hash=deployed_hash)
    candidate["verification"] = result
    save(args.manifest, candidate)
    print(json.dumps(result, indent=2))
    print("Isolated candidate only. Public route unchanged; no reserve funding or migration performed.")


if __name__ == "__main__":
    main()
