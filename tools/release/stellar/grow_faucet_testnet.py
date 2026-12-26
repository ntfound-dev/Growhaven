#!/usr/bin/env python3
"""Send Testnet TGROW from the dedicated faucet identity. Never mainnet."""
import argparse
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from deploy_testnet import RPC, PASSPHRASE, cli, strkey
from deploy_v016_testnet import invoke

UNIT = 1_000_000


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", required=True, type=Path)
    p.add_argument("--to", required=True, help="Recipient G or C address")
    p.add_argument("--amount", type=int, default=1000, help="Whole TGROW units")
    p.add_argument("--faucet", default="gh-v016-faucet")
    args = p.parse_args()
    manifest = json.loads(args.manifest.read_text())
    if manifest.get("network") != PASSPHRASE or manifest.get("rpc") != RPC:
        raise SystemExit("Testnet manifest required")
    strkey(args.to, 48 if args.to.startswith("G") else 16)
    if args.amount <= 0 or args.amount > 10_000:
        raise SystemExit("Amount must be 1..10000 TGROW")
    from stellar_sdk import scval
    receipt = invoke(args.faucet, manifest["contracts"]["grow"]["id"], "transfer", [
        scval.to_address(cli("keys", "address", args.faucet)),
        scval.to_address(args.to),
        scval.to_int128(args.amount * UNIT),
    ], [args.faucet])
    print(json.dumps({"to": args.to, "amount": args.amount, **{k: receipt[k] for k in ("hash", "ledger")}}, indent=2))


if __name__ == "__main__":
    main()
