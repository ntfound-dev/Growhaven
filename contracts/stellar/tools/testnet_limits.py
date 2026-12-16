#!/usr/bin/env python3
"""Read-only Stellar testnet configuration probe. No wallet or transaction."""
import argparse
import base64
import json
import os
import time
import urllib.error
import urllib.parse
import struct
import urllib.request
from pathlib import Path

DEFAULT_RPC = "https://soroban-testnet.stellar.org"
RPC = os.environ.get("STELLAR_TESTNET_RPC_URL", "").strip() or DEFAULT_RPC
PASSPHRASE = "Test SDF Network ; September 2015"

def rpc(method, params=None):
    data = {"jsonrpc": "2.0", "id": 1, "method": method}
    if params is not None:
        data["params"] = params
    req = urllib.request.Request(RPC, data=json.dumps(data).encode(),
                                 headers={"Content-Type": "application/json", "Accept": "application/json",
                                          "User-Agent": "Growhaven-Testnet-Preflight/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                body = json.load(response)
            break
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise RuntimeError(f"{method}: HTTP {exc.code}") from None
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2:
                raise RuntimeError(f"{method}: connection unavailable") from None
        time.sleep(2 ** attempt)
    if "error" in body:
        raise RuntimeError(f"{method}: JSON-RPC error")
    return body["result"]

def setting_key(setting):
    # LedgerKey::ConfigSetting (8), ConfigSettingID (u32 discriminator).
    return base64.b64encode(struct.pack(">II", 8, setting)).decode()

def read_limits():
    url = urllib.parse.urlparse(RPC)
    if url.scheme != "https" or not url.hostname or url.username or url.password:
        raise RuntimeError("RPC must be an HTTPS endpoint without embedded credentials")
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
    return {"network_verified": True, "rpc_host": urllib.parse.urlparse(RPC).hostname, "passphrase": PASSPHRASE,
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
        report = {"network_verified": False, "rpc_host": urllib.parse.urlparse(RPC).hostname, "error": str(exc)}
        print("::warning::Testnet configuration not verified; deployment remains blocked.")
    a.report.write_text(json.dumps(report, indent=2) + "\n")
    return int(a.strict and not report["network_verified"])

if __name__ == "__main__":
    raise SystemExit(main())
