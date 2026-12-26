#!/usr/bin/env python3
"""Deploy one Testnet Smart Account for a classic owner. No secrets printed."""
import argparse
import json
from pathlib import Path
import secrets
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from deploy_testnet import RPC, PASSPHRASE, NET, cli, deployed_hash
from deploy_v016_testnet import deploy_one


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", required=True, type=Path)
    p.add_argument("--owner", required=True, help="Classic Testnet owner alias")
    p.add_argument("--wasm", required=True, type=Path)
    p.add_argument("--deployer", default="gh-v016-deployer")
    args = p.parse_args()
    manifest = json.loads(args.manifest.read_text())
    if manifest.get("network") != PASSPHRASE:
        raise SystemExit("Testnet manifest required")
    owner = cli("keys", "address", args.owner)
    salt = secrets.token_hex(32)
    predicted = cli("contract", "id", "wasm", "--source-account", args.deployer, *NET, "--salt", salt)
    from stellar_sdk import scval
    cid, receipt = deploy_one(args.deployer, args.wasm, salt, [
        scval.to_address(owner),
        scval.to_address(manifest["session"]["policy"]["id"]),
        scval.to_address(manifest["session"]["verifier"]["id"]),
        scval.to_address(manifest["contracts"]["world"]["id"]),
    ], [args.owner])
    if cid != predicted or deployed_hash(cid) != manifest["session"]["account_wasm"]["sha256"]:
        raise SystemExit("Smart Account verification failed")
    print(json.dumps({"owner": owner, "account": cid, "receipt": receipt}, indent=2))


if __name__ == "__main__":
    main()
