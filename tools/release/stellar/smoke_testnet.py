#!/usr/bin/env python3
"""Signed Testnet smoke test for the deployed, immutable gameplay core."""
import argparse
import json
from pathlib import Path
import secrets
import time

from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval, xdr
from stellar_sdk.contract import AssembledTransaction
from deploy_testnet import RPC, PASSPHRASE, cli, read_limits, verify_core, save

sym = scval.to_symbol
u32 = scval.to_uint32
u64 = scval.to_uint64
addr = scval.to_address
vec = scval.to_vec


def variant(name):
    # Rust #[contracttype] unit enum: Vec containing one Symbol.
    return vec([sym(name)])


def fields(value):
    return {scval.from_symbol(key): val for key, val in scval.from_map(value).items()}


def number(value):
    return int(scval.to_native(value))


def quantity(player, item):
    return number(scval.from_map(fields(player)["inventory"]).get(sym(item), u32(0)))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", type=Path, required=True)
    p.add_argument("--report", type=Path, required=True)
    a = p.parse_args()
    read_limits()
    m = json.loads(a.manifest.read_text())
    if m.get("network") != PASSPHRASE or m.get("rpc") != RPC or not m.get("core_verified"):
        raise RuntimeError("Verified Testnet manifest required")
    world = m["contracts"]["world"]["id"]
    if world != "CBPSKUQ5R3MPG237LJL3WPV3H4GGVF3GABUXYA65JJKU6XG7TJSTPO7D":
        raise RuntimeError("Unexpected deployment; smoke test is pinned to the verified core")
    report = {"network": PASSPHRASE, "world": world, "players": {},
              "transactions": [], "checks": [], "completed": False}
    a.report.parent.mkdir(parents=True, exist_ok=True)
    save(a.report, report)

    def check(name, condition):
        if not condition:
            raise RuntimeError("Failed smoke assertion: " + name)
        report["checks"].append(name)
        save(a.report, report)
        print("PASS", name, flush=True)

    # Disposable users only. Never log or persist their signing seeds.
    roles = ("Farmer", "Rancher", "Chef", "Craftsman")
    keys = {}
    prefix = secrets.token_hex(4)
    for role in roles:
        alias = "gh-smoke-" + role.lower()
        cli("keys", "generate", alias, "--network", "testnet", "--fund")
        key = Keypair.from_secret(cli("keys", "secret", alias))
        keys[role] = key
        report["players"][role] = {"address": key.public_key,
                                   "username": "sm_" + role[:3].lower() + prefix}
    save(a.report, report)
    verify_core("gh-smoke-farmer", m)

    with SorobanServer(RPC) as server:
        def builder(role, contract, method, params):
            return (TransactionBuilder(server.load_account(keys[role].public_key),
                                       PASSPHRASE, base_fee=100)
                    .append_invoke_contract_function_op(contract, method, params)
                    .set_timeout(300))

        def read(role, method, params, contract=world):
            simulation = server.simulate_transaction(builder(role, contract, method, params).build())
            if simulation.error or simulation.restore_preamble or not simulation.results:
                raise RuntimeError("Read simulation failed: " + str(simulation.error))
            return xdr.SCVal.from_xdr(simulation.results[0].xdr)

        def player(role):
            return read(role, "player", [addr(keys[role].public_key)])

        def execute(role, label, opcode, args, expected="Done"):
            key = keys[role]
            tx = AssembledTransaction(
                builder(role, world, "execute", [addr(key.public_key), u32(opcode), vec(args)]),
                server, transaction_signer=key, submit_timeout=120)
            tx.simulate(restore=False)
            simulation = tx.simulation
            if simulation.restore_preamble:
                raise RuntimeError("Unexpected restore request in fresh player smoke test")
            prepared = tx.built_transaction
            resources = xdr.SorobanTransactionData.from_xdr(simulation.transaction_data).resources
            row = {"role": role, "operation": label, "opcode": opcode,
                   "simulation_ledger": simulation.latest_ledger,
                   "min_resource_fee_stroops": simulation.min_resource_fee,
                   "prepared_fee_stroops": prepared.transaction.fee,
                   "instructions": resources.instructions.uint32,
                   "footprint_read_only": len(resources.footprint.read_only),
                   "footprint_read_write": len(resources.footprint.read_write),
                   "status": "simulated"}
            # Safety ceiling for this disposable test account, never mainnet.
            if prepared.transaction.fee > 500 * 10**7:
                raise RuntimeError("Fee exceeds 500 test XLM safety ceiling")
            report["transactions"].append(row)
            save(a.report, report)
            result = tx.sign_and_submit(force=True)
            receipt = tx.get_transaction_response
            row.update({"status": receipt.status.value, "hash": receipt.transaction_hash,
                        "ledger": receipt.ledger})
            if receipt.result_xdr:
                row["charged_fee_stroops"] = xdr.TransactionResult.from_xdr(receipt.result_xdr).fee_charged.int64
            save(a.report, report)
            print(json.dumps(row), flush=True)
            output = scval.to_native(result)
            check(label + " confirmed", receipt.status.value == "SUCCESS" and
                  isinstance(output, list) and output[0] == expected)
            return output

        for role in roles:
            name = report["players"][role]["username"]
            check(role + " username available", scval.to_native(
                read(role, "username_available", [scval.to_string(name)])) is True)
            execute(role, role + " create", 1025, [scval.to_string(name), variant("Female")])
            check(role + " initial Coin zero", number(fields(player(role))["coin"]) == 0)
            execute(role, role + " starter", 1281, [variant(role)])
            pstate = fields(player(role))
            check(role + " starter Coin and role", number(pstate["coin"]) == 20 and
                  scval.to_native(pstate["role"]) == ["Selected", [role]] and
                  scval.to_native(scval.from_vec(pstate["starter"])[0]) == "Claimed")
            check(role + " property and character NFT",
                  scval.from_address(read(role, "owner_of", [pstate["property_nft"]])).address == keys[role].public_key and
                  scval.from_address(read(role, "owner_of", [pstate["character_nft"]])).address == keys[role].public_key)
            check(role + " rank position present", scval.to_native(
                read(role, "rank_position", [addr(keys[role].public_key), sym("Wealth"), u64(0)])) is not None)
            before = player(role)
            reject = server.simulate_transaction(builder(role, world, "execute",
                [addr(keys[role].public_key), u32(1281), vec([variant(role)])]).build())
            # A replay must fail during RPC simulation; no rejected tx submitted.
            check(role + " starter replay rejected", bool(reject.error) and "Contract" in reject.error)
            check(role + " state unchanged after replay simulation", player(role) == before)

        execute("Farmer", "plant wheat", 2049, [variant("Plant"), sym("wheat")])
        execute("Rancher", "water hen", 2817, [u32(0), variant("Water"), sym("poultryFeed")])
        execute("Rancher", "feed hen", 2817, [u32(0), variant("Feed"), sym("poultryFeed")])
        execute("Chef", "start bread", 2561, [u32(0), sym("bread")])
        execute("Craftsman", "start parts", 2561, [u32(0), sym("parts")])
        # Use actual chain timestamps, not wall-clock assumptions.
        farmer = fields(player("Farmer"))
        rancher = fields(player("Rancher"))
        chef = fields(player("Chef"))
        craft = fields(player("Craftsman"))
        ready = max(
            number(fields(scval.from_vec(farmer["crop"])[1])["ready"]),
            number(fields(scval.from_map(rancher["animals"])[u32(0)])["ready"]),
            number(fields(scval.from_map(chef["jobs"])[u32(0)])["ready"]),
            number(fields(scval.from_map(craft["jobs"])[u32(0)])["ready"]))
        end = time.monotonic() + 180
        while server.get_latest_ledger().close_time < ready:
            if time.monotonic() >= end:
                raise RuntimeError("Ledger did not advance to production deadline")
            time.sleep(4)
        for role, label, op, args, item in [
            ("Farmer", "harvest wheat", 2049, [variant("Harvest"), sym("wheat")], "wheat"),
            ("Rancher", "collect eggs", 2817, [u32(0), variant("Collect"), sym("poultryFeed")], "eggs"),
            ("Chef", "collect bread", 1538, [u32(0)], "bread"),
            ("Craftsman", "collect parts", 1538, [u32(0)], "parts")]:
            before = quantity(player(role), item)
            execute(role, label, op, args)
            check(label + " inventory credited", quantity(player(role), item) > before)

        order = execute("Chef", "create order", 3329,
                        [sym("wheat"), u32(1), u32(2), u64(600), scval.to_bool(False)],
                        expected="Number")[1]
        chef = fields(player("Chef"))
        check("order escrow", number(chef["coin"]) == 18 and number(chef["locked_coin"]) == 2)
        execute("Chef", "cancel order", 1542, [u32(order)])
        chef = fields(player("Chef"))
        check("order escrow refunded", number(chef["coin"]) == 20 and number(chef["locked_coin"]) == 0)
        report["completed"] = True
        save(a.report, report)
        print("SMOKE_COMPLETE", len(report["transactions"]), len(report["checks"]), flush=True)


if __name__ == "__main__":
    main()
