"""Serve the operator-only browser lab on loopback; never public production."""
import argparse
import json
import os
from pathlib import Path
from wsgiref.simple_server import make_server
from stellar_sdk import Keypair, SorobanServer
from sponsor_budget import BudgetJournal
from sponsor_engine import SponsorEngine, RPC
from sponsor_registry import AccountBinding, VerifiedRegistry
from sponsor_api import create_app


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--config",required=True)
    p.add_argument("--assets",default="session-lab-results/browser")
    p.add_argument("--port",type=int,default=8787)
    args=p.parse_args()
    p.error('Protocol 30 live lab disabled until new reviewed deployment and grant-reader hashes are available')
    cfg=json.loads(Path(args.config).read_text())
    key=Keypair.from_secret(os.environ["GH_STELLAR_SPONSOR_SECRET"])
    if cfg.get("sponsor") and key.public_key != cfg["sponsor"]:
        raise RuntimeError("Sponsor key does not match the provisioned Testnet configuration")
    account=cfg["account"]
    binding=AccountBinding(cfg["owner"],cfg["policy"],cfg["verifier"])
    journal=BudgetJournal(cfg["journal"],cfg["global_cap"])
    assets=Path(args.assets).resolve()
    files={"/":("index.html","text/html"),"/wallet-lab.mjs":("wallet-lab.mjs","text/javascript"),
           "/shared.css":("shared.css","text/css")}
    content={path:((assets/name).read_bytes(),kind) for path,(name,kind) in files.items()}
    content["/config"]=(json.dumps({"account":account,"owner":binding.owner,"policy":binding.policy,
                                   "verifier":binding.verifier}).encode(),"application/json")
    with SorobanServer(RPC) as rpc:
        registry=VerifiedRegistry(rpc,journal,{account:binding})
        engine=SponsorEngine(rpc,key,journal,registry)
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
