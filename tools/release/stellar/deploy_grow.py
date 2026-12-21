#!/usr/bin/env python3
"""Deploy TGROW with distinct local controller and registrar authorization."""
import argparse
import json
from pathlib import Path
import re
import time

from deploy_testnet import (RPC, PASSPHRASE, NET, cli, digest, strkey,
                            read_limits, deployed_hash, save, view)


def verify_token(source, row):
    if deployed_hash(row["id"]) != row["sha256"]:
        raise RuntimeError("TGROW instance hash mismatch")
    expected = row["constructor"]
    actual = view(source, row["id"], "distribution_config")
    if (actual["controller"] != expected["controller"] or
            actual["registrar"] != expected["registrar"] or
            int(actual["launch"]) != expected["launch"]):
        raise RuntimeError("TGROW constructor mismatch")
    if int(view(source, row["id"], "balance", "--account", row["id"])) != 100_000_000 * 10**6:
        raise RuntimeError("Initial reserve differs from expected amount")
    if int(view(source, row["id"], "total_supply")) != 100_000_000 * 10**6:
        raise RuntimeError("TGROW supply mismatch")
    if int(view(source, row["id"], "decimals")) != 6 or view(source, row["id"], "symbol") != "TGROW":
        raise RuntimeError("TGROW metadata mismatch")
    print("Verified TGROW authorities, launch, metadata, total supply and 100 million token reserve.")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True, help="Local Testnet controller identity")
    p.add_argument("--registrar", required=True, help="Different local Testnet identity")
    p.add_argument("--launch", type=int, required=True, help="Future Unix timestamp in seconds")
    p.add_argument("--wasm", type=Path, required=True)
    p.add_argument("--manifest", type=Path, required=True)
    p.add_argument("--submit", action="store_true")
    a = p.parse_args()
    for alias in (a.source, a.registrar):
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", alias) or re.fullmatch(r"[SG][A-Z2-7]{55}", alias):
            p.error("Use local identity aliases, never secret keys")
    if not re.search(r"\b30\.0\.1\b", cli("--version")):
        raise RuntimeError("Reviewed Stellar CLI 30.0.1 required")
    read_limits()
    m = json.loads(a.manifest.read_text())
    if m["network"] != PASSPHRASE or m["rpc"] != RPC:
        raise RuntimeError("Testnet plan required")
    controller, registrar = cli("keys", "address", a.source), cli("keys", "address", a.registrar)
    strkey(controller, 48)
    strkey(registrar, 48)
    if controller != m["source"] or controller == registrar:
        raise RuntimeError("Controller must be planned source and distinct from registrar")
    row = m["contracts"]["grow"]
    if digest(a.wasm) != row["sha256"]:
        raise RuntimeError("TGROW WASM differs from plan")
    predicted = cli("contract", "id", "wasm", "--source-account", a.source, *NET, "--salt", row["salt"])
    if predicted != row["id"]:
        raise RuntimeError("TGROW predicted ID mismatch")
    config = {"controller": controller, "registrar": registrar, "launch": a.launch}
    if "constructor" in row and row["constructor"] != config:
        raise RuntimeError("Constructor differs from existing plan")
    actual = deployed_hash(row["id"])
    if actual is not None:
        if row.get("constructor") != config:
            raise RuntimeError("Existing instance has no matching constructor plan")
        verify_token(a.source, row)
        row["status"] = "verified"
        save(a.manifest, m)
        return
    if row["status"] != "planned":
        raise RuntimeError("Prior submission uncertain or instance archived; investigate before retry")
    if a.launch <= int(time.time()) + 300:
        p.error("Choose a launch at least 5 minutes in the future")
    if a.submit and row.get("constructor") != config:
        p.error("Review a constructor plan without --submit first")
    row["constructor"] = config
    save(a.manifest, m)
    print(json.dumps(row, indent=2))
    if not a.submit:
        return
    if input("Type TESTNET TGROW to submit: ") != "TESTNET TGROW":
        raise SystemExit("Cancelled")
    # Explicit local signing only. No secret in shell arguments, manifest or logs.
    # Explicit SDK constructor authorization for both distinct authorities.
    from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval
    from stellar_sdk.contract import AssembledTransaction
    from stellar_sdk.soroban_rpc import AuthMode
    controller_key = Keypair.from_secret(cli("keys", "secret", a.source))
    registrar_key = Keypair.from_secret(cli("keys", "secret", a.registrar))
    if controller_key.public_key != controller or registrar_key.public_key != registrar:
        raise RuntimeError("Local signer does not match plan")
    row["status"] = "uploading"
    save(a.manifest, m)
    h = cli("contract", "upload", "--wasm", a.wasm.resolve(), "--source-account", a.source, *NET)
    if h != row["sha256"]:
        raise RuntimeError("Uploaded hash mismatch")
    row["status"] = "wasm_uploaded"
    save(a.manifest, m)
    with SorobanServer(RPC) as server:
        if server.get_network().passphrase != PASSPHRASE:
            raise RuntimeError("Unexpected RPC network")
        account = server.load_account(controller)
        server.load_account(registrar)
        builder = TransactionBuilder(account, PASSPHRASE, base_fee=100).append_create_contract_op(
            h, controller,
            constructor_args=[scval.to_address(controller), scval.to_address(registrar),
                              scval.to_uint64(a.launch)],
            salt=bytes.fromhex(row["salt"])).set_timeout(300)
        # Registrar requires authorization inside the constructor, not at the
        # create-contract root. SDK 17.0.2 defaults to root-only recording.
        tx = AssembledTransaction(builder, server, transaction_signer=controller_key,
                                  auth_mode=AuthMode.RECORD_ALL_NOROOT)
        try:
            tx.simulate(restore=False)
        except Exception:
            row["status"] = "recording_failed"
            row["simulation_error"] = str(getattr(tx.simulation, "error", None))[:512]
            save(a.manifest, m)
            raise
        if tx.simulation.error or tx.simulation.restore_preamble:
            raise RuntimeError("TGROW constructor simulation rejected")
        required = set(map(str, tx.needs_non_invoker_signing_by()))
        if required != {registrar}:
            raise RuntimeError("Unexpected constructor authorization principals: " + str(required))
        tx.authorize(registrar_key, valid_for_ledger_count=30)
        if list(tx.needs_non_invoker_signing_by()):
            raise RuntimeError("Incomplete constructor authorization")
        # Non-root recording is only for discovery. The final transaction
        # must pass enforced auth with no implicit restore or fee increase.
        tx.auth_mode = AuthMode.ENFORCE
        tx.prepare(restore=False)
        if tx.simulation.error or tx.simulation.restore_preamble:
            raise RuntimeError("Enforced constructor simulation rejected")
        if not 0 < tx.built_transaction.transaction.fee <= 100_000_000:
            raise RuntimeError("Disposable Testnet fee ceiling exceeded")
        row["status"] = "submitting"
        row["transaction_hash"] = tx.built_transaction.hash_hex()
        row["prepared_fee_stroops"] = tx.built_transaction.transaction.fee
        row["authorization_verified"] = True
        save(a.manifest, m)
        print("PASS recorded registrar authorization and enforced constructor simulation", flush=True)
        result = tx.sign_and_submit(force=True)
        receipt = tx.get_transaction_response
        if receipt.status.value != "SUCCESS":
            raise RuntimeError("TGROW deployment not confirmed")
        row["receipt"] = {"hash": receipt.transaction_hash, "ledger": receipt.ledger, "status": receipt.status.value}
        save(a.manifest, m)
        if scval.from_address(result).address != row["id"]:
            raise RuntimeError("Returned TGROW address mismatch")
    verify_token(a.source, row)
    row["status"] = "verified"
    save(a.manifest, m)
    print("TGROW deployed and verified.")


if __name__ == "__main__":
    main()
