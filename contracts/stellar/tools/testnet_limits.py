#!/usr/bin/env python3
"""Read-only Stellar testnet configuration probe. No wallet or transaction."""
import argparse
import base64
import json
import struct
import urllib.request
from pathlib import Path

RPC = "https://soroban-testnet.stellar.org"
PASSPHRASE = "Test SDF Network ; September 2015"

def rpc(method, params=None):
    data = {"jsonrpc": "2.0", "id": 1, "method": method}
    if params is not None:
        data["params"] = params
    req = urllib.request.Request(RPC, data=json.dumps(data).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as response:
        body = json.load(response)
    if "error" in body:
        raise RuntimeError(f"{method}: {body['error']}")
    return body["result"]

def setting_key(setting):
    # LedgerKey::ConfigSetting (8), ConfigSettingID (u32 discriminator).
    return base64.b64encode(struct.pack(">II", 8, setting)).decode()

def read_limits():
    network = rpc("getNetwork")
    if network.get("passphrase") != PASSPHRASE:
        raise RuntimeError("Unexpected network passphrase")
    settings = {0: "contract_max_size_bytes", 8: "contract_data_key_size_bytes",
                9: "contract_data_entry_size_bytes"}
    result = rpc("getLedgerEntries", {"keys": [setting_key(k) for k in settings]})
    values = {}
    for row in result["entries"]:
        raw = base64.b64decode(row["xdr"], validate=True)
        # RPC returns LedgerEntryData XDR: type, setting discriminator, scalar.
        if len(raw) != 12:
            raise RuntimeError("Unexpected scalar configuration XDR length")
        kind, setting, value = struct.unpack(">III", raw)
        if kind != 8 or setting not in settings or value == 0:
            raise RuntimeError("Unexpected configuration entry")
        if row.get("key") != setting_key(setting):
            raise RuntimeError("Configuration key mismatch")
        values[settings[setting]] = value
    if len(values) != len(settings):
        raise RuntimeError("Missing network configuration")
    return {"network_verified": True, "rpc": RPC, "passphrase": PASSPHRASE,
            "protocol_version": network.get("protocolVersion"),
            "latest_ledger": result.get("latestLedger"), **values}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report", type=Path, required=True)
    p.add_argument("--strict", action="store_true")
    a = p.parse_args()
    try:
        report = read_limits()
    except Exception as exc:
        report = {"network_verified": False, "rpc": RPC, "error": str(exc)}
        print("::warning::Testnet configuration not verified; deployment remains blocked.")
    a.report.write_text(json.dumps(report, indent=2) + "\n")
    return int(a.strict and not report["network_verified"])

if __name__ == "__main__":
    raise SystemExit(main())
