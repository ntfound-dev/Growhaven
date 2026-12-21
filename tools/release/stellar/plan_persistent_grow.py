#!/usr/bin/env python3
"""Plan an operator-controlled TGROW Testnet constructor. No signing or submission."""
import argparse
import json
from pathlib import Path
import re
import secrets
import time

from deploy_testnet import RPC, PASSPHRASE, NET, cli, digest, strkey, read_limits

REQUEST = Path(__file__).resolve().parent / "requests/2026-12-21-protocol30-tgrow-proof.json"
DISPOSABLE_TOKEN = "CDVITAKXKKIAYYXULOO6RBQY327VUQFWGDXRUKDMGMPUBD6LNQ7S5PUD"


def validate_alias(alias):
    if (not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", alias)
            or re.fullmatch(r"[SGC][A-Z2-7]{55}", alias)
            or "proof" in alias.lower() or "disposable" in alias.lower()):
        raise ValueError("Use an operator-controlled local identity alias, not a key or proof alias")


def make_plan(source, registrar, launch, wasm, *, now, address, predict, salt_factory):
    validate_alias(source)
    validate_alias(registrar)
    if source == registrar:
        raise ValueError("Distinct controller and registrar identities required")
    if not isinstance(launch, int) or not now + 600 <= launch < 2**64:
        raise ValueError("Launch must be at least ten minutes in the future")
    reviewed = json.loads(REQUEST.read_text())
    expected = reviewed["wasm"]
    if wasm.stat().st_size != expected["bytes"] or digest(wasm) != expected["sha256"]:
        raise ValueError("Token WASM does not match the reviewed Protocol 30 artifact")
    controller, registrar_address = address(source), address(registrar)
    strkey(controller, 48)
    strkey(registrar_address, 48)
    if controller == registrar_address:
        raise ValueError("Aliases resolve to the same signing identity")
    salt = salt_factory()
    if not re.fullmatch(r"[0-9a-f]{64}", salt):
        raise ValueError("Invalid salt")
    cid = predict(source, salt)
    strkey(cid, 16)
    if cid == DISPOSABLE_TOKEN:
        raise ValueError("Disposable TGROW must never be used")
    return {
        "network": PASSPHRASE, "rpc": RPC, "source": controller,
        "sdk": "30.0.0", "build_run_id": reviewed["build_run"],
        "build_commit": reviewed["build_commit"],
        "artifact_id": reviewed["artifact_id"],
        "artifact_digest": reviewed["artifact_digest"],
        "scope": "operator-controlled Testnet token constructor only",
        "activation_authorized": False, "disposable_authorities": False,
        "contracts": {"grow": {
            "id": cid, "salt": salt, "sha256": expected["sha256"], "status": "planned",
            "constructor": {"controller": controller, "registrar": registrar_address, "launch": launch},
        }},
    }


def write_new(path, plan):
    path.parent.mkdir(parents=True, exist_ok=True)
    # Exclusive creation: never replace even a partially written or uncertain plan.
    with path.open("x", encoding="utf-8") as handle:
        json.dump(plan, handle, indent=2)
        handle.write("\n")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True, help="Retained controller CLI alias")
    p.add_argument("--registrar", required=True, help="Distinct retained registrar CLI alias")
    p.add_argument("--launch", required=True, type=int, help="Future Unix timestamp")
    p.add_argument("--wasm", required=True, type=Path)
    p.add_argument("--manifest", required=True, type=Path)
    a = p.parse_args()
    if a.manifest.exists():
        p.error("Existing plan: inspect it, never replace it")
    validate_alias(a.source)
    validate_alias(a.registrar)
    if not re.search(r"\b30\.0\.1\b", cli("--version")):
        raise RuntimeError("Use Stellar CLI 30.0.1")
    read_limits()
    plan = make_plan(a.source, a.registrar, a.launch, a.wasm, now=int(time.time()),
                     address=lambda alias: cli("keys", "address", alias),
                     predict=lambda alias, salt: cli("contract", "id", "wasm", "--source-account",
                                                    alias, *NET, "--salt", salt),
                     salt_factory=lambda: secrets.token_hex(32))
    write_new(a.manifest, plan)
    print(json.dumps(plan, indent=2))
    print("Plan only. No transaction signed; deployment and activation require separate review.")


if __name__ == "__main__":
    main()
