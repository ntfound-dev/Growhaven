"""Serve the operator-only Protocol 30 wallet lab on loopback.
A retained private Testnet Relayer is required. No local sponsor secret fallback.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from wsgiref.simple_server import make_server
from stellar_sdk import Keypair, SorobanServer, StrKey
from sponsor_budget import BudgetJournal, amount
from sponsor_engine import SponsorEngine, RPC
from sponsor_registry import AccountBinding, VerifiedRegistry, HASHES, instance_key, instance, field, tag
from sponsor_api import create_app
from oz_relayer import RelayerEnvelopeSigner
from session_xdr import NETWORK, WORLD
from stellar_sdk import scval

CAP = 100_000_000


def journal_identity(cfg):
    fields = ("schema","network","world","owner","sponsor","account","policy","verifier",
              "global_cap","session_cap","tx_cap","journal_id")
    return hashlib.sha256(json.dumps({k:cfg[k] for k in fields},sort_keys=True,separators=(",",":")).encode()).hexdigest()


def validate_config(cfg, directory):
    if cfg.get("schema") != 1 or cfg.get("network") != NETWORK or cfg.get("world") != WORLD or cfg.get("hashes") != HASHES:
        raise ValueError("Reviewed Protocol 30 configuration required")
    owner, sponsor = cfg["owner"], cfg["sponsor"]
    if owner == sponsor or not all(StrKey.is_valid_ed25519_public_key(a) for a in (owner,sponsor)):
        raise ValueError("Distinct Testnet owner and sponsor required")
    ids = [cfg[k] for k in ("account","policy","verifier")]
    if len(set(ids)) != 3 or not all(StrKey.is_valid_contract(a) for a in ids):
        raise ValueError("Invalid contract identities")
    for k in ("tx_cap","session_cap","global_cap"):
        amount(cfg[k])
    if not cfg["tx_cap"] <= CAP or not cfg["tx_cap"] <= cfg["session_cap"] <= cfg["global_cap"] <= 2*CAP:
        raise ValueError("Lab fee limits exceeded")
    if not re.fullmatch(r"[0-9a-f]{64}",cfg["access_sha256"]) or not re.fullmatch(r"[0-9a-f]{64}",cfg["journal_id"]):
        raise ValueError("Invalid access digest or journal identity")
    journal=Path(cfg["journal"])
    if not journal.is_absolute() or journal.resolve().parent != directory.resolve() or journal.name != "budget.sqlite" or journal.is_symlink():
        raise ValueError("Journal must remain in the private config directory")
    return AccountBinding(owner,cfg["policy"],cfg["verifier"])


def verify_binding(rpc, cfg, binding):
    if rpc.get_network().passphrase != NETWORK:
        raise ValueError("Wrong Testnet network")
    keys=[instance_key(cfg[k]) for k in ("account","policy","verifier")]
    snapshot=rpc.get_ledger_entries(keys)
    if len(snapshot.entries or []) != 3:
        raise ValueError("Incomplete account snapshot")
    storage=instance(snapshot,keys[0],"account")
    instance(snapshot,keys[1],"policy")
    instance(snapshot,keys[2],"verifier")
    config=field(storage,tag("Config")).map
    for name in ("owner","policy","verifier"):
        if field(config,scval.to_symbol(name)) != scval.to_address(getattr(binding,name)):
            raise ValueError("Account binding mismatch")
    rpc.load_account(cfg["owner"])
    rpc.load_account(cfg["sponsor"])


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--config",required=True,type=Path)
    p.add_argument("--assets",default="session-lab-results/browser")
    p.add_argument("--port",type=int,default=8787)
    p.add_argument("--check",action="store_true",help="Validate private configuration and live dependencies without serving")
    args=p.parse_args()
    config_path=args.config.resolve()
    cfg=json.loads(config_path.read_text())
    binding=validate_config(cfg,config_path.parent)
    remote=RelayerEnvelopeSigner.from_environment()
    if remote.public_key != cfg["sponsor"]:
        raise ValueError("Relayer sponsor differs from private configuration")
    remote.assert_ready()
    account=cfg["account"]
    assets=Path(args.assets).resolve()
    files={"/":("index.html","text/html"),"/wallet-lab.mjs":("wallet-lab.mjs","text/javascript"),
           "/shared.css":("shared.css","text/css")}
    content={} if args.check else {path:((assets/name).read_bytes(),kind) for path,(name,kind) in files.items()}
    content["/config"]=(json.dumps({"account":account,"owner":binding.owner,"policy":binding.policy,
                                   "verifier":binding.verifier}).encode(),"application/json")
    with SorobanServer(RPC) as rpc:
        verify_binding(rpc,cfg,binding)
        journal_path=Path(cfg["journal"])
        # A prior config must never silently start a new empty sponsor budget.
        if not journal_path.is_file():
            raise ValueError("Private budget journal missing; do not reset it")
        journal=BudgetJournal(journal_path,cfg["global_cap"],bound_id=journal_identity(cfg),reopen=True)
        if args.check:
            print("PASS private Testnet account, Relayer and bound sponsor journal; no listener or transaction.",flush=True)
            return
        registry=VerifiedRegistry(rpc,journal,{account:binding})
        engine=SponsorEngine(rpc,Keypair.from_public_key(remote.public_key),journal,registry,envelope_signer=remote)
        api=create_app(engine,registry,{account:cfg["access_sha256"]},cfg["tx_cap"],cfg["session_cap"])
        def app(env,start):
            if env.get("HTTP_HOST") not in (f"127.0.0.1:{args.port}",f"localhost:{args.port}"):
                start("403 Forbidden",[("Content-Type","text/plain")]);return [b"Forbidden"]
            path=env.get("PATH_INFO")
            if env.get("REQUEST_METHOD")=="GET" and path in content:
                body,kind=content[path]
                start("200 OK",[("Content-Type",kind),("Cache-Control","no-store"),("X-Content-Type-Options","nosniff"),
                    ("Content-Length",str(len(body)))])
                return [body]
            return api(env,start)
        with make_server("127.0.0.1",args.port,app) as http:
            print(f"Local Testnet wallet lab: http://127.0.0.1:{args.port}/",flush=True)
            http.serve_forever()


if __name__=="__main__":main()
