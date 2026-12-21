#!/usr/bin/env python3
"""Deploy only the reviewed session lab to Stellar Testnet; disposable owner."""
import argparse
from contextlib import nullcontext
import hashlib
import json
from pathlib import Path
import secrets
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/release/stellar"))
from deploy_testnet import RPC, PASSPHRASE, NET, cli, read_limits, deployed_hash, strkey, save
from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval, xdr
from stellar_sdk.contract import AssembledTransaction

WASM = {
    "policy": ("growhaven_session_policy_lab.wasm", 12881, "221b1863876c705387854938eeb1677bd68e4cc78386299859372e30ff940706"),
    "verifier": ("growhaven_session_verifier_lab.wasm", 1156, "42f3806ae5acaf6816d487cfccc3269ae5bd70b84483e68f42a3c8d237029af8"),
    "account": ("growhaven_session_account_lab.wasm", 29964, "c5170bb286111a097632ba56e3749e5f054db83b60dd1b9d0e1c8cd33911767f"),
}
ALIAS = "gh-session-lab-owner"
FEE_CEILING = 10 * 10**7  # Disposable Testnet XLM, not production policy.


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--world-proof", action="store_true")
    parser.add_argument("--browser-proof", action="store_true")
    parser.add_argument("--relayer-proof", action="store_true", help="Use preconfigured private Testnet Relayer, never fall back to local signing")
    options = parser.parse_args()
    if not (options.world_proof and options.browser_proof):
        parser.error('This reviewed Protocol 30 request requires the complete isolated World/browser proof')
    if options.browser_proof and not options.world_proof:
        parser.error("--browser-proof requires --world-proof")
    if RPC != "https://soroban-testnet.stellar.org":
        raise RuntimeError("Only the public Stellar Testnet RPC is permitted")
    if not __import__("re").search(r"\b30\.0\.1\b", cli("--version")):
        raise RuntimeError("Reviewed CLI required")
    limits = read_limits()
    remote = None
    if options.relayer_proof:
        from oz_relayer import RelayerEnvelopeSigner
        remote = RelayerEnvelopeSigner.from_environment()
        remote.assert_ready()
        with SorobanServer(RPC) as preflight:
            if preflight.get_network().passphrase != PASSPHRASE:
                raise RuntimeError('Wrong sponsor RPC network')
            preflight.load_account(remote.public_key)  # must already be funded
        print('PASS private Testnet Relayer identity and funded account preflight', flush=True)
    wasm_dir = Path(__file__).resolve().parent / "target/wasm32v1-none/release"
    paths = {}
    for name, (filename, size, digest) in WASM.items():
        path = wasm_dir / filename
        data = path.read_bytes()
        if (data[:8] != b"\x00asm\x01\x00\x00\x00" or len(data) != size
                or len(data) > limits["contract_max_size_bytes"]
                or hashlib.sha256(data).hexdigest() != digest):
            raise RuntimeError("Reviewed WASM mismatch: " + name)
        paths[name] = path
    output = ROOT / "session-lab-results" / "report.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        raise RuntimeError("Existing deployment report: do not retry an uncertain submission")
    report = {"network": PASSPHRASE, "rpc": RPC, "limits": limits,
              "contracts": {}, "transactions": [], "checks": [], "completed": False,
              "disposable_testnet_owner": True, "world_invoked": False,
              "sponsor_backend": "oz-relayer-sign-only" if remote else "internal-testnet"}
    save(output, report)

    def check(name, ok):
        if not ok:
            raise RuntimeError("Failed check: " + name)
        report["checks"].append(name)
        save(output, report)
        print("PASS", name, flush=True)

    cli("keys", "generate", ALIAS, "--network", "testnet", "--fund")
    owner = cli("keys", "address", ALIAS)
    strkey(owner, 48)
    report["owner"] = owner
    for name, (_, size, digest) in WASM.items():
        salt = secrets.token_hex(32)
        cid = cli("contract", "id", "wasm", "--source-account", ALIAS, *NET, "--salt", salt)
        strkey(cid, 16)
        report["contracts"][name] = {"id": cid, "salt": salt, "bytes": size,
                                      "sha256": digest, "status": "planned"}
    save(output, report)
    ids = {name: row["id"] for name, row in report["contracts"].items()}
    for name, row in report["contracts"].items():
        row["status"] = "submitting"
        save(output, report)
        actual_hash = cli("contract", "upload", "--wasm", paths[name],
                          "--source-account", ALIAS, *NET)
        if actual_hash != row["sha256"]:
            raise RuntimeError("Upload hash mismatch")
        ctor = (["--", "--owner", owner, "--policy", ids["policy"], "--verifier", ids["verifier"]]
                if name == "account" else [])
        actual = cli("contract", "deploy", "--wasm-hash", actual_hash,
                     "--source-account", ALIAS, *NET, "--salt", row["salt"], *ctor)
        check(name + " address and deployed hash", actual == row["id"]
              and deployed_hash(actual) == row["sha256"])
        row["status"] = "verified"
        save(output, report)

    # Owner and session keys are generated only for this run; never logged or exported.
    owner_key = Keypair.from_secret(cli("keys", "secret", ALIAS))
    account = ids["account"]
    if options.browser_proof:
        from browser_signer_bridge import BrowserSigner
        signer_context = BrowserSigner(owner, ids)
    else:
        signer_context = nullcontext(Keypair.random())
    with signer_context as session_key, SorobanServer(RPC) as server:
        def builder(method, params):
            return (TransactionBuilder(server.load_account(owner), PASSPHRASE, base_fee=100)
                    .append_invoke_contract_function_op(account, method, params).set_timeout(120))

        def read(method, params=()):
            sim = server.simulate_transaction(builder(method, list(params)).build())
            if sim.error or sim.restore_preamble or not sim.results:
                raise RuntimeError("Read simulation failed: " + str(sim.error))
            return scval.to_native(xdr.SCVal.from_xdr(sim.results[0].xdr))

        def send(method, params):
            tx = AssembledTransaction(builder(method, params), server,
                                      transaction_signer=owner_key, submit_timeout=120)
            tx.simulate(restore=False)
            sim = tx.simulation
            if sim.error or sim.restore_preamble:
                raise RuntimeError("Unexpected simulation failure or restore")
            fee = tx.built_transaction.transaction.fee
            if not 0 < fee <= FEE_CEILING:
                raise RuntimeError("Disposable Testnet fee ceiling exceeded")
            row = {"method": method, "prepared_fee_stroops": fee,
                   "min_resource_fee_stroops": sim.min_resource_fee, "status": "submitting"}
            report["transactions"].append(row)
            save(output, report)
            value = tx.sign_and_submit(force=True)
            receipt = tx.get_transaction_response
            row.update({"status": receipt.status.value, "hash": receipt.transaction_hash,
                        "ledger": receipt.ledger})
            if receipt.result_xdr:
                row["charged_fee_stroops"] = xdr.TransactionResult.from_xdr(receipt.result_xdr).fee_charged.int64
            save(output, report)
            check(method + " signed receipt", receipt.status.value == "SUCCESS")
            return scval.to_native(value)

        # Use read-only simulation to verify the owner; the only mutations are grant/revoke.
        owner_sim = server.simulate_transaction(builder("owner", []).build())
        if owner_sim.error or not owner_sim.results:
            raise RuntimeError("Owner lookup failed")
        check("owner binding", scval.from_address(xdr.SCVal.from_xdr(owner_sim.results[0].xdr)).address == owner)
        check("initial session absent", read("active_session") is None)
        rule = send("grant", [scval.to_bytes(session_key.raw_public_key()),
                             scval.to_uint32(20), scval.to_uint32(2)])
        check("non-default session active", isinstance(rule, int) and rule > 0
              and read("active_session") == rule)
        if options.browser_proof:
            session_key.activate()
            check("JavaScript signer live grant activated", True)
        def revoke():
            send("end_session", [])
            check("session removed on chain", read("active_session") is None)

        if options.world_proof:
            from world_session_smoke import prove
            prove(server, ids, owner_key, session_key, rule, report, output, check, revoke, remote=remote)
        else:
            revoke()
    report["completed"] = True
    save(output, report)
    print("SESSION_LAB_DEPLOYMENT_COMPLETE", flush=True)


if __name__ == "__main__":
    main()
