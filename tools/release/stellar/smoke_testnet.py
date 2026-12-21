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
    p.add_argument("--trade", action="store_true", help="Include signed cross-account order, barter and NFT settlement")
    p.add_argument("--protocol30-request", required=True, type=Path, help="Reviewed fresh Testnet deployment request")
    a = p.parse_args()
    read_limits()
    m = json.loads(a.manifest.read_text())
    if m.get("network") != PASSPHRASE or m.get("rpc") != RPC or not m.get("core_verified"):
        raise RuntimeError("Verified Testnet manifest required")
    world = m["contracts"]["world"]["id"]
    request = json.loads(a.protocol30_request.read_text())
    if (request.get("network") != "stellar-testnet" or world != request.get("world")
            or world != "CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7"
            or m.get("sdk") != "30.0.0"
            or m.get("activation_authorized") is not False
            or m.get("artifact_run_id") != request.get("build_run_id")
            or m.get("artifact_source_commit") != request.get("build_commit")):
        raise RuntimeError("Unexpected Protocol 30 deployment; refusing to sign")
    reviewed = json.loads((Path(__file__).resolve().parent / "requests/2026-12-21-protocol30-core.json").read_text())
    for name, filename in {"world":"growhaven_stellar.wasm","rules":"growhaven_rules.wasm",
                           "ranking":"growhaven_ranking.wasm","commerce":"growhaven_commerce.wasm",
                           "settlement":"growhaven_settlement.wasm"}.items():
        row = m["contracts"][name]
        if row["sha256"] != reviewed["wasm"][filename][1] or row["status"] != "verified":
            raise RuntimeError("Unreviewed core artifact: " + name)
    report = {"network": PASSPHRASE, "world": world, "players": {},
              "transactions": [], "checks": [], "completed": False,
              "sdk": "30.0.0", "deployment_run_id": request["deployment_run_id"],
              "build_run_id": request["build_run_id"], "activation_authorized": False}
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
        if a.trade:
            commerce = m["contracts"]["commerce"]["id"]

            def amount(role, field):
                return number(fields(player(role))[field])

            def status(method, record_id):
                return scval.to_native(fields(read("Farmer", method, [u32(record_id)], commerce))["status"])[0]

            def reject(role, label, opcode, args, method, record_id):
                # Invalid actions must fail during simulation and leave both accounts
                # and the market record unchanged; do not submit rejected transactions.
                before = [player(r) for r in ("Farmer", "Chef", "Rancher")]
                prior = read(role, method, [u32(record_id)], commerce if method in ("order", "barter") else world)
                sim = server.simulate_transaction(builder(role, world, "execute",
                    [addr(keys[role].public_key), u32(opcode), vec(args)]).build())
                check(label + " rejected", bool(sim.error) and "Contract" in sim.error)
                check(label + " state unchanged", before == [player(r) for r in ("Farmer", "Chef", "Rancher")] and
                      prior == read(role, method, [u32(record_id)], commerce if method in ("order", "barter") else world))

            # Farmer delivers wheat to Chef. Verify actual escrow and inventory deltas.
            farmer_wheat, chef_wheat = quantity(player("Farmer"), "wheat"), quantity(player("Chef"), "wheat")
            farmer_coin, chef_coin = amount("Farmer", "coin"), amount("Chef", "coin")
            check("trade wheat available", farmer_wheat >= 1)
            order_id = execute("Chef", "delivery order create", 3329,
                [sym("wheat"), u32(1), u32(2), u64(600), scval.to_bool(False)], expected="Number")[1]
            check("delivery order open and reserved", status("order", order_id) == "Open" and
                  amount("Chef", "coin") == chef_coin - 2 and amount("Chef", "locked_coin") == 2 and
                  amount("Chef", "order_reserved") == 1)
            execute("Farmer", "delivery order accept", 1539, [u32(order_id)])
            check("delivery order accepted", status("order", order_id) == "Accepted" and amount("Farmer", "accepted_orders") == 1)
            reject("Rancher", "unassigned delivery", 1540, [u32(order_id)], "order", order_id)
            execute("Farmer", "delivery order deliver", 1540, [u32(order_id)])
            check("delivery order settled", status("order", order_id) == "Completed" and
                  amount("Chef", "locked_coin") == 0 and amount("Chef", "order_reserved") == 0 and
                  amount("Chef", "open_orders") == 0 and amount("Farmer", "accepted_orders") == 0 and
                  amount("Chef", "coin") == chef_coin - 2 and amount("Farmer", "coin") == farmer_coin + 2 and
                  quantity(player("Chef"), "wheat") == chef_wheat + 1 and quantity(player("Farmer"), "wheat") == farmer_wheat - 1)
            reject("Farmer", "duplicate delivery", 1540, [u32(order_id)], "order", order_id)

            # Rancher exchanges one egg for Chef's bread. No Coin is moved.
            r_eggs, r_bread = quantity(player("Rancher"), "eggs"), quantity(player("Rancher"), "bread")
            c_eggs, c_bread = quantity(player("Chef"), "eggs"), quantity(player("Chef"), "bread")
            r_coin, c_coin = amount("Rancher", "coin"), amount("Chef", "coin")
            check("barter goods available", r_eggs >= 1 and c_bread >= 1)
            barter_id = execute("Rancher", "barter create", 3585,
                [sym("eggs"), sym("bread"), u32(1), u32(1), u64(600)], expected="Number")[1]
            check("barter goods locked", status("barter", barter_id) == "Open" and
                  amount("Rancher", "barter_locked") == 1 and quantity(player("Rancher"), "eggs") == r_eggs - 1)
            reject("Rancher", "self barter", 1543, [u32(barter_id)], "barter", barter_id)
            execute("Chef", "barter accept", 1543, [u32(barter_id)])
            check("barter settled", status("barter", barter_id) == "Completed" and
                  amount("Rancher", "barter_locked") == 0 and amount("Rancher", "open_barters") == 0 and
                  quantity(player("Rancher"), "bread") == r_bread + 1 and quantity(player("Rancher"), "eggs") == r_eggs - 1 and
                  quantity(player("Chef"), "bread") == c_bread - 1 and quantity(player("Chef"), "eggs") == c_eggs + 1 and
                  amount("Chef", "coin") == c_coin and amount("Rancher", "coin") == r_coin)
            reject("Chef", "duplicate barter", 1543, [u32(barter_id)], "barter", barter_id)

            # Transfer a Farmer tool not already owned by Chef, preserving durability.
            f, ch = fields(player("Farmer")), fields(player("Chef"))
            f_tools, ch_tools = scval.from_map(f["tool_nfts"]), scval.from_map(ch["tool_nfts"])
            kinds = [k for k in f_tools if k not in ch_tools]
            check("NFT compatible recipient tool available", bool(kinds))
            kind = kinds[0]
            asset_id = number(f_tools[kind])
            uses = number(scval.from_map(f["tool_charges"])[kind])
            farmer_coin, chef_coin = amount("Farmer", "coin"), amount("Chef", "coin")
            check("NFT seller canonical owner", scval.from_address(read("Farmer", "owner_of", [u32(asset_id)])).address == keys["Farmer"].public_key)
            nonce = execute("Farmer", "NFT list", 257, [u32(asset_id), u32(3), u64(600)], expected="Number")[1]
            listing = fields(read("Chef", "nft_listing", [u32(asset_id)]))
            check("NFT listing quote", number(listing["nonce"]) == nonce and number(listing["price"]) == 3 and
                  scval.from_address(listing["seller"]).address == keys["Farmer"].public_key)
            reject("Chef", "wrong NFT price", 513, [u32(asset_id), u32(nonce), u32(4)], "nft_listing", asset_id)
            execute("Chef", "NFT buy", 513, [u32(asset_id), u32(nonce), u32(3)])
            f, ch = fields(player("Farmer")), fields(player("Chef"))
            check("NFT ownership and durability moved", scval.from_address(read("Chef", "owner_of", [u32(asset_id)])).address == keys["Chef"].public_key and
                  kind not in scval.from_map(f["tool_nfts"]) and number(scval.from_map(ch["tool_nfts"])[kind]) == asset_id and
                  number(scval.from_map(ch["tool_charges"])[kind]) == uses and
                  amount("Farmer", "coin") == farmer_coin + 3 and amount("Chef", "coin") == chef_coin - 3 and
                  number(fields(read("Chef", "nft_listing", [u32(asset_id)]))["price"]) == 0)
            reject("Chef", "duplicate NFT buy", 513, [u32(asset_id), u32(nonce), u32(3)], "nft_listing", asset_id)
            report["trade"] = {"order": order_id, "barter": barter_id, "nft": asset_id, "verified": True}

        report["completed"] = True
        save(a.report, report)
        print("SMOKE_COMPLETE", len(report["transactions"]), len(report["checks"]), flush=True)


if __name__ == "__main__":
    main()
