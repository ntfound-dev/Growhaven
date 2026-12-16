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
    if int(view(source, row["id"], "balance", "--id", row["id"])) != 100_000_000 * 10**6:
        raise RuntimeError("Initial reserve differs from expected amount")
    print("Verified TGROW authorities, launch and 100 million token reserve.")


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
    # CLI v26's constructor deployment does not forward additional auth signers.
    from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval
    from stellar_sdk.contract import AssembledTransaction
    controller_key = Keypair.from_secret(cli("keys", "secret", a.source))
    registrar_key = Keypair.from_secret(cli("keys", "secret", a.registrar))
    if controller_key.public_key != controller or registrar_key.public_key != registrar:
        raise RuntimeError("Local signer does not match plan")
    row["status"] = "submitting"
    save(a.manifest, m)
    h = cli("contract", "upload", "--wasm", a.wasm.resolve(), "--source-account", a.source, *NET)
    if h != row["sha256"]:
        raise RuntimeError("Uploaded hash mismatch")
    with SorobanServer(RPC) as server:
        account = server.load_account(controller)
        builder = TransactionBuilder(account, PASSPHRASE, base_fee=100).append_create_contract_op(
            h, controller,
            constructor_args=[scval.to_address(controller), scval.to_address(registrar),
                              scval.to_uint64(a.launch)],
            salt=bytes.fromhex(row["salt"])).set_timeout(300)
        tx = AssembledTransaction(builder, server, transaction_signer=controller_key)
        tx.simulate(restore=False)
        tx.sign_auth_entries(registrar_key)
        result = tx.sign_and_submit(force=True)
        if scval.from_address(result).address != row["id"]:
            raise RuntimeError("Returned TGROW address mismatch")
    verify_token(a.source, row)
    row["status"] = "verified"
    save(a.manifest, m)
    print("TGROW deployed and verified.")


if __name__ == "__main__":
    main()
