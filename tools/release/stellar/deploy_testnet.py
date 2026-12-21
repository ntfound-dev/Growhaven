#!/usr/bin/env python3
"""Manual Testnet-only deployment of the five gameplay contracts."""
import argparse
import base64
import binascii
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import struct
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "contracts/stellar/tools"))
from testnet_limits import RPC, PASSPHRASE, read_limits, rpc

FILES = {
    "rules": "growhaven_rules.wasm",
    "ranking": "growhaven_ranking.wasm",
    "settlement": "growhaven_settlement.wasm",
    "commerce": "growhaven_commerce.wasm",
    "world": "growhaven_stellar.wasm",
    "grow": "grow_stellar.wasm",
}
CORE = tuple(name for name in FILES if name != "grow")
NET = ["--rpc-url", RPC, "--network-passphrase", PASSPHRASE]


def cli(*args, capture=True, capture_stderr=False):
    env = {k: v for k, v in os.environ.items() if not k.startswith("STELLAR_")}
    result = subprocess.run(["stellar", *map(str, args)], env=env, check=True,
                            stdout=subprocess.PIPE if capture else None,
                            stderr=subprocess.PIPE if capture_stderr else None, text=True)
    return result.stdout.strip() if capture else None


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def strkey(value, version):
    raw = base64.b32decode(value)
    if len(raw) != 35 or raw[0] != version:
        raise ValueError("Unexpected Stellar address type")
    if raw[-2:] != struct.pack("<H", binascii.crc_hqx(raw[:-2], 0)):
        raise ValueError("Invalid Stellar address checksum")
    return raw[1:33]


def instance_key(contract):
    # LedgerKey::ContractData / ScAddress::Contract /
    # ScVal::LedgerKeyContractInstance / Persistent.
    return base64.b64encode(struct.pack(">II", 6, 1) + strkey(contract, 16)
                            + struct.pack(">II", 20, 1)).decode()


def deployed_hash(contract):
    key = instance_key(contract)
    result = rpc("getLedgerEntries", {"keys": [key]})
    rows = result.get("entries", [])
    if not rows:
        return None
    if len(rows) != 1 or rows[0]["key"] != key:
        raise RuntimeError("Unexpected instance lookup")
    # LedgerEntryData::ContractData / ext V0 / address / key /
    # durability / ScVal::ContractInstance / executable Wasm.
    raw = base64.b64decode(rows[0]["xdr"], validate=True)
    prefix = (struct.pack(">III", 6, 0, 1) + strkey(contract, 16)
              + struct.pack(">IIII", 20, 1, 19, 0))
    if not raw.startswith(prefix) or len(raw) < len(prefix) + 32:
        raise RuntimeError("Unexpected instance XDR")
    return raw[len(prefix):len(prefix)+32].hex()


def save(path, data):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, indent=2) + "\n")
    os.replace(temp, path)


def view(source, contract, method, *args):
    # Only read-only --send=no RPC invocations may be retried. Never retry
    # an upload, deployment, signed transaction, or a contract rejection here.
    for attempt, delay in enumerate((3, 6, 12, 24, 0), 1):
        try:
            return json.loads(cli("contract", "invoke", "--id", contract, "--source-account",
                                  source, *NET, "--send=no", "--", method, *args,
                                  capture_stderr=True))
        except subprocess.CalledProcessError as exc:
            message = exc.stderr or ""
            if "preflight queue full" not in message.lower() or not delay:
                if message:
                    print(message, file=sys.stderr, end="")
                raise
            print(f"RPC preflight busy ({method}, attempt {attempt}/5); retrying read in {delay}s", flush=True)
            time.sleep(delay)


def verify_core(source, manifest):
    ids = {name: row["id"] for name, row in manifest["contracts"].items()}
    for name in CORE:
        row = manifest["contracts"][name]
        if deployed_hash(row["id"]) != row["sha256"]:
            raise RuntimeError("On-chain hash mismatch: " + name)
    for selector, name in [(1, "commerce"), (2, "rules"), (3, "ranking"), (4, "settlement")]:
        if view(source, ids["world"], "contract_addr", "--kind", str(selector)) != ids[name]:
            raise RuntimeError("World module binding mismatch: " + name)
    for name in ("ranking", "settlement", "commerce"):
        if view(source, ids[name], "world") != ids["world"]:
            raise RuntimeError("Module World binding mismatch: " + name)
    if view(source, ids["settlement"], "conversion_enabled") is not False:
        raise RuntimeError("Conversion must be disabled")
    print("Verified five on-chain hashes, reciprocal bindings and disabled conversion.")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True, help="Local Stellar CLI identity alias, not a seed")
    p.add_argument("--wasm-dir", required=True, type=Path)
    p.add_argument("--manifest", required=True, type=Path)
    p.add_argument("--submit", action="store_true", help="Submit Testnet transactions from existing plan")
    a = p.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", a.source) or re.fullmatch(r"[SG][A-Z2-7]{55}", a.source):
        p.error("Use a local identity alias, never a secret or raw key")
    version = cli("--version")
    if not re.search(r"\b30\.0\.1\b", version):
        raise RuntimeError("Use reviewed Stellar CLI 30.0.1")
    # Explicit URL and passphrase prevent accidental deployment to mainnet.
    network = read_limits()
    address = cli("keys", "address", a.source)
    strkey(address, 48)
    paths = {name: a.wasm_dir.resolve() / file for name, file in FILES.items()}
    hashes = {}
    for name, path in paths.items():
        data = path.read_bytes()
        if data[:8] != b"\x00asm\x01\x00\x00\x00" or len(data) > min(131072, network["contract_max_size_bytes"]):
            raise RuntimeError("Invalid or oversized WASM: " + name)
        hashes[name] = digest(path)
    if a.manifest.exists():
        m = json.loads(a.manifest.read_text())
        if m["network"] != PASSPHRASE or m["rpc"] != RPC or m["source"] != address:
            raise RuntimeError("Plan network or source mismatch")
        if any(m["contracts"][n]["sha256"] != h for n, h in hashes.items()):
            raise RuntimeError("Artifacts changed; use an explicitly new deployment plan")
    else:
        if a.submit:
            p.error("Create and review a plan without --submit first")
        m = {"network": PASSPHRASE, "rpc": RPC, "source": address,
             "settlement": "Disabled", "review": "Disabled", "contracts": {}}
        for name, h in hashes.items():
            salt = secrets.token_hex(32)
            cid = cli("contract", "id", "wasm", "--source-account", a.source, *NET, "--salt", salt)
            strkey(cid, 16)
            m["contracts"][name] = {"id": cid, "salt": salt, "sha256": h, "status": "planned"}
        a.manifest.parent.mkdir(parents=True, exist_ok=True)
        save(a.manifest, m)
    for name, row in m["contracts"].items():
        if not re.fullmatch(r"[0-9a-f]{64}", row["salt"]):
            raise RuntimeError("Invalid plan salt: " + name)
        predicted = cli("contract", "id", "wasm", "--source-account", a.source, *NET, "--salt", row["salt"])
        if predicted != row["id"]:
            raise RuntimeError("Plan ID does not match source and salt: " + name)
    print(json.dumps(m, indent=2))
    if not a.submit:
        return
    ids = {name: row["id"] for name, row in m["contracts"].items()}
    ctor = {"rules": [], "ranking": ["--world", ids["world"]],
            "settlement": ["--bound", ids["world"], "--config", "Disabled"],
            "commerce": ["--bound", ids["world"]],
            "world": ["--settlement", ids["settlement"], "--review", "Disabled",
                      "--rank", ids["ranking"], "--rules", ids["rules"],
                      "--commerce", ids["commerce"]]}
    # Persist plan before signing; never silently generate a replacement ID.
    if input("Type TESTNET to submit five gameplay deployments: ") != "TESTNET":
        raise SystemExit("Cancelled")
    for name in CORE:
        row = m["contracts"][name]
        actual = deployed_hash(row["id"])
        if actual is not None:
            if actual != row["sha256"]:
                raise RuntimeError("Existing contract has different code: " + name)
        else:
            if row["status"] == "verified":
                raise RuntimeError("Previously deployed instance absent/archived; investigate reset or restore")
            if row["status"] == "submitting":
                raise RuntimeError("Previous submission uncertain; inspect CLI transaction log and ledger before retry")
            row["status"] = "submitting"
            save(a.manifest, m)
            h = cli("contract", "upload", "--wasm", paths[name], "--source-account", a.source, *NET)
            if h != row["sha256"]:
                raise RuntimeError("Uploaded hash mismatch")
            args = ctor[name]
            actual_id = cli("contract", "deploy", "--wasm-hash", h, "--salt", row["salt"],
                            "--source-account", a.source, *NET, *(["--", *args] if args else []))
            if actual_id != row["id"] or deployed_hash(row["id"]) != row["sha256"]:
                raise RuntimeError("Deployment verification failed")
        row["status"] = "verified"
        save(a.manifest, m)
    verify_core(a.source, m)
    m["core_verified"] = True
    save(a.manifest, m)
    print("Gameplay core ready for smoke tests. TGROW remains a separate two-authority deployment.")


if __name__ == "__main__":
    main()
