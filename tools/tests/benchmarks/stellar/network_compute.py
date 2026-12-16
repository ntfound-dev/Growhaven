#!/usr/bin/env python3
"""Read live compute limits from the same verified public Testnet RPC."""
import base64
import json
import os
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "contracts/stellar/tools"))
from testnet_limits import read_limits, rpc, setting_key

def main():
    network = read_limits()
    key = setting_key(1)  # CONFIG_SETTING_CONTRACT_COMPUTE_V0
    result = rpc("getLedgerEntries", {"keys": [key]})
    rows = result.get("entries", [])
    if len(rows) != 1 or rows[0].get("key") != key:
        raise RuntimeError("Missing or mismatched compute configuration")
    raw = base64.b64decode(rows[0]["xdr"], validate=True)
    # LedgerEntryData discriminator, ConfigSettingID, three int64, uint32.
    kind, setting, ledger_cpu, tx_cpu, rate, mem = struct.unpack(">IIqqqI", raw)
    if (kind, setting) != (8, 1) or not (0 < tx_cpu <= ledger_cpu and mem > 0 and rate >= 0):
        raise RuntimeError("Invalid compute configuration")
    report = {**network, "compute_latest_ledger": result.get("latestLedger"),
              "ledger_max_instructions": ledger_cpu, "tx_max_instructions": tx_cpu,
              "tx_memory_limit_bytes": mem, "instruction_fee_per_10000_stroops": rate}
    Path("benchmark-results").mkdir(exist_ok=True)
    Path("benchmark-results/network-limits.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if os.environ.get("GITHUB_ENV"):
        with open(os.environ["GITHUB_ENV"], "a") as f:
            f.write(f"STELLAR_TX_CPU={tx_cpu}\nSTELLAR_TX_MEMORY={mem}\n")
    else:
        print(f"export STELLAR_TX_CPU={tx_cpu} STELLAR_TX_MEMORY={mem}")

if __name__ == "__main__":
    main()
