#!/usr/bin/env python3
"""Prepare a disposable owner-controlled Testnet wallet lab, never mainnet.

Uses local Stellar CLI aliases only; do not use a real player or mainnet key.
Creates a new C-account and optional test farmer. No migration is attempted.
All files are private operator files outside the repository. No auto retry.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets

from stellar_sdk import Keypair, SorobanServer, TransactionBuilder, scval, xdr
from stellar_sdk.soroban_rpc import AuthMode
from deploy_lab_testnet import ROOT, WASM, RPC, PASSPHRASE, NET, cli, read_limits, deployed_hash
from world_session_smoke import delegated_owner
from session_xdr import WORLD

CAP = 10 * 10**7


def alias(value):
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", value) or re.fullmatch(r"[SG][A-Z2-7]{55}", value):
        raise ValueError("Use a local disposable CLI identity alias")
    return value


def private_json(path, data):
    # Exclusive creation; never overwrite a previous configuration or plan.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as stream:
        json.dump(data, stream, indent=2)
        stream.write("\n")


def append_record(path, row):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    with os.fdopen(fd, "a") as stream:
        stream.write(json.dumps(row, separators=(",", ":")) + "\n")
        stream.flush()
        os.fsync(stream.fileno())


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--owner", required=True, type=alias)
    p.add_argument("--sponsor", required=True, type=alias)
    p.add_argument("--output", required=True, type=Path)
    p.add_argument("--submit", action="store_true", help="Explicitly authorize a fresh disposable Testnet deployment")
    args = p.parse_args()
    p.error('Protocol 30 provisioning disabled pending new reviewed WASM hashes and delegated-owner verification')
    if not args.submit:
        p.error("Review the lab README and use --submit only for disposable Testnet identities")
    out = args.output.resolve()
    if out == ROOT or ROOT in out.parents:
        p.error("Use a private directory outside the repository")
    if args.owner == args.sponsor:
        p.error("Use distinct owner and sponsor aliases")
    if RPC != "https://soroban-testnet.stellar.org" or not re.search(r"\b26\.0\.0\b", cli("--version")):
        raise RuntimeError("Reviewed Testnet CLI required")
    limits = read_limits()
    owner, sponsor = [cli("keys", "address", name) for name in (args.owner,args.sponsor)]
    if owner == sponsor:
        raise RuntimeError("Owner and sponsor must be different accounts")
    # Confirm both identities are funded on Testnet before planning writes.
    with SorobanServer(RPC) as rpc:
        if rpc.get_network().passphrase != PASSPHRASE:
            raise RuntimeError("Wrong RPC network")
        rpc.load_account(owner)
        rpc.load_account(sponsor)
    artifacts = {}
    for name,(file,size,digest) in WASM.items():
        path = Path(__file__).resolve().parent/"target/wasm32v1-none/release"/file
        data = path.read_bytes()
        if (len(data)!=size or size>limits["contract_max_size_bytes"] or
                hashlib.sha256(data).hexdigest()!=digest):
            raise RuntimeError("Reviewed WASM mismatch: "+name)
        artifacts[name]=path
    if input("Type DISPOSABLE TESTNET to create a new account and test farmer: ") != "DISPOSABLE TESTNET":
        raise SystemExit("Cancelled")
    out.mkdir(mode=0o700,parents=True,exist_ok=False)
    journal = out/"provision.jsonl"
    ids, salts = {}, {}
    for name in WASM:
        salts[name]=secrets.token_hex(32)
        ids[name]=cli("contract","id","wasm","--source-account",args.owner,*NET,"--salt",salts[name])
    private_json(out/"plan.json",{"network":PASSPHRASE,"owner":owner,"sponsor":sponsor,"contracts":ids,"salts":salts})
    for name,(_,_,digest) in WASM.items():
        append_record(journal,{"contract":name,"id":ids[name],"status":"submitting"})
        actual=cli("contract","upload","--wasm",artifacts[name],"--source-account",args.owner,*NET)
        if actual!=digest:
            raise RuntimeError("Upload hash mismatch")
        ctor=["--","--owner",owner,"--policy",ids["policy"],"--verifier",ids["verifier"]] if name=="account" else []
        actual=cli("contract","deploy","--wasm-hash",digest,"--source-account",args.owner,*NET,"--salt",salts[name],*ctor)
        if actual!=ids[name] or deployed_hash(actual)!=digest:
            raise RuntimeError("Deployment verification failed")
        append_record(journal,{"contract":name,"id":actual,"status":"verified"})
    account=ids["account"]
    # Disposable CLI owner only. The secret is used locally in memory and
    # never exported into the browser, output files or command arguments.
    owner_key=Keypair.from_secret(cli("keys","secret",args.owner))
    if owner_key.public_key!=owner:
        raise RuntimeError("Owner key mismatch")
    with SorobanServer(RPC) as rpc:
        def build(method,params):
            return (TransactionBuilder(rpc.load_account(owner),PASSPHRASE,base_fee=100)
                .append_invoke_contract_function_op(WORLD,method,params).set_timeout(90).build())
        read=rpc.simulate_transaction(build("player",[scval.to_address(account)]))
        if read.error or read.restore_preamble or not read.results:
            raise RuntimeError("Player lookup failed")
        if scval.to_native(xdr.SCVal.from_xdr(read.results[0].xdr)) is not None:
            raise RuntimeError("Unexpected existing player: do not migrate")
        def submit(label,opcode,params):
            tx=build("execute",[scval.to_address(account),scval.to_uint32(opcode),scval.to_vec(params)])
            sim=rpc.simulate_transaction(tx,auth_mode=AuthMode.RECORD)
            if sim.error or sim.restore_preamble or not sim.results or len(sim.results[0].auth or [])!=1:
                raise RuntimeError("Recording failed: "+label)
            entry=xdr.SorobanAuthorizationEntry.from_xdr(sim.results[0].auth[0])
            tx.transaction.operations[0].auth=delegated_owner(entry,account,owner_key,sim.latest_ledger+20)
            enforced=rpc.simulate_transaction(tx,auth_mode=AuthMode.ENFORCE)
            if enforced.error or enforced.restore_preamble or not enforced.results:
                raise RuntimeError("Enforced simulation failed: "+label)
            final=rpc.prepare_transaction(tx,enforced)
            if not 0<final.transaction.fee<=CAP:
                raise RuntimeError("Owner Testnet fee limit exceeded")
            body=final.hash_hex()
            append_record(journal,{"method":label,"hash":body,"status":"submitting"})
            final.sign(owner_key)
            sent=rpc.send_transaction(final)
            if sent.hash!=body or sent.status.value!="PENDING":
                raise RuntimeError("Uncertain submission: inspect journal")
            receipt=rpc.poll_transaction(body,max_attempts=90)
            append_record(journal,{"method":label,"hash":body,"status":receipt.status.value})
            if receipt.status.value!="SUCCESS":
                raise RuntimeError("Transaction not confirmed")
        variant=lambda name:scval.to_vec([scval.to_symbol(name)])
        submit("create test farmer",1025,[scval.to_string("sa_"+secrets.token_hex(4)),variant("Female")])
        submit("claim starter",1281,[variant("Farmer")])
        submit("plant wheat",2049,[variant("Plant"),scval.to_symbol("wheat")])
    del owner_key
    token=secrets.token_urlsafe(32)
    config={"owner":owner,"account":account,"policy":ids["policy"],"verifier":ids["verifier"],
            "sponsor":sponsor,"journal":str(out/"budget.sqlite"),"global_cap":2*CAP,
            "tx_cap":CAP,"session_cap":2*CAP,"access_sha256":hashlib.sha256(token.encode()).hexdigest()}
    private_json(out/"lab-config.json",config)
    private_json(out/"access-token.json",{"token":token})
    print("Disposable Testnet account provisioned. Private config and access token are in",out)
    print("Connect the matching disposable owner in Varial; never share the seed or token.")


if __name__=="__main__":
    main()
