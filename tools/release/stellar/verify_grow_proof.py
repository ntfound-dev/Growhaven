"""Verify the existing disposable TGROW instance without any transaction submission."""
import json
from pathlib import Path
from stellar_sdk import SorobanServer, TransactionBuilder, scval, xdr
from stellar_sdk.soroban_rpc import AuthMode
from deploy_testnet import RPC, PASSPHRASE, deployed_hash, save

def main():
    p=json.loads(Path("tools/release/stellar/requests/2026-12-21-protocol30-tgrow-readback.json").read_text())
    m=json.loads(Path("previous-proof/manifest.json").read_text())
    row=m["contracts"]["grow"]
    cid=p["contract"]
    assert m["network"]==PASSPHRASE and m["rpc"]==RPC
    assert m["activation_authorized"] is False and m["disposable_authorities"] is True
    assert row["id"]==cid and row["sha256"]==p["wasm_sha256"]
    assert row["authorization_verified"] is True
    assert row["receipt"]["status"]=="SUCCESS" and row["receipt"]["hash"]==row["transaction_hash"]
    expected=row["constructor"]
    assert expected["controller"]==m["source"] and expected["controller"]!=expected["registrar"]
    assert deployed_hash(cid)==row["sha256"], "On-chain WASM hash mismatch"
    checks=["manifest provenance","constructor authorization","on-chain WASM hash"]
    with SorobanServer(RPC) as server:
        assert server.get_network().passphrase==PASSPHRASE
        receipt=server.get_transaction(row["transaction_hash"])
        assert receipt.status.value=="SUCCESS" and receipt.transaction_hash==row["transaction_hash"]
        assert receipt.ledger==row["receipt"]["ledger"]
        checks.append("confirmed deployment receipt")
        def read(method,args=()):
            # Public source address is sufficient for unsigned read-only simulation.
            source=server.load_account(m["source"])
            tx=(TransactionBuilder(source,PASSPHRASE,base_fee=100)
                .append_invoke_contract_function_op(cid,method,list(args)).set_timeout(60).build())
            sim=server.simulate_transaction(tx,auth_mode=AuthMode.ENFORCE)
            if sim.error or sim.restore_preamble or not sim.results or len(sim.results)!=1:
                raise RuntimeError("Read-only simulation failed: "+method)
            return xdr.SCVal.from_xdr(sim.results[0].xdr)
        fields={scval.from_symbol(k):v for k,v in scval.from_map(read("distribution_config")).items()}
        assert scval.from_address(fields["controller"]).address==expected["controller"]
        assert scval.from_address(fields["registrar"]).address==expected["registrar"]
        assert int(scval.to_native(fields["launch"]))==expected["launch"]
        checks.append("distinct constructor authorities and launch")
        reserve=int(scval.to_native(read("balance",[scval.to_address(cid)])))
        supply=int(scval.to_native(read("total_supply")))
        decimals=int(scval.to_native(read("decimals")))
        symbol=scval.to_native(read("symbol"))
        if isinstance(symbol,bytes): symbol=symbol.decode("utf-8")
        assert reserve==supply==100_000_000*10**6
        assert decimals==6 and symbol=="TGROW"
        checks.extend(["100 million token reserve","fixed total supply","token metadata"])
    row["status"]="verified"
    row["readback"]={"checks":checks,"reserve_base_units":reserve,"total_supply_base_units":supply,
                     "decimals":decimals,"symbol":symbol,"original_run":p["run_id"],"read_only":True}
    out=Path("tgrow-readback/manifest.json")
    out.parent.mkdir(parents=True,exist_ok=True)
    save(out,m)
    print(json.dumps(m,indent=2))
    print("PASS existing TGROW deployment and reserve; no transaction submitted",flush=True)

if __name__=="__main__":
    main()
