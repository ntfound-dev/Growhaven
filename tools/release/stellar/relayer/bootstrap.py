"""CI-only private Relayer bootstrap. Never print or publish secrets."""
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
import time
import uuid
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from urllib.parse import urlencode
from stellar_sdk import StrKey, SorobanServer

ROOT=Path(__file__).resolve().parents[4]
LAB=ROOT/"labs/stellar-session-policy"
sys.path.insert(0,str(LAB))
from oz_relayer import RelayerEnvelopeSigner, NoRedirect
from sponsor_budget import Denied

PORT=18080
IDENTITY="growhaven-testnet"
RPC="https://soroban-testnet.stellar.org"
NETWORK="Test SDF Network ; September 2015"

def run(*args, **kwargs):
    return subprocess.run(args,check=True,**kwargs)

def main():
    temp=Path(os.environ["RUNNER_TEMP"])/"gh-oz-relayer-private"
    temp.mkdir(mode=0o700)
    config=temp/"config"
    keys=config/"keys"
    keys.mkdir(parents=True)
    shutil.copyfile(LAB/"relayer/config.example.json",config/"config.json")
    shutil.copytree(Path(__file__).with_name("networks"),config/"networks")
    token=str(uuid.uuid4())
    password="Gh7!"+secrets.token_urlsafe(48)
    webhook=str(uuid.uuid4())
    for secret in (token,password,webhook):
        print("::add-mask::"+secret,flush=True)
    env={**os.environ,"GH_OZ_KEY_DIR":str(keys),"KEYSTORE_PASSPHRASE":password,
         "CARGO_TARGET_DIR":str(temp/"keygen-target")}
    run("cargo","run","--quiet","--manifest-path",str(Path(__file__).with_name("keygen")/"Cargo.toml"),env=env)
    # The container runs as a nonroot user; the encrypted config is mounted read-only.
    # The parent temp directory stays private to the runner.
    for p in config.rglob("*"):
        p.chmod(0o755 if p.is_dir() else 0o644)
    config.chmod(0o755)
    env_file=temp/"relayer.env"
    env_file.touch(mode=0o600)
    env_file.write_text("\n".join([
        "API_KEY="+token,"KEYSTORE_PASSPHRASE="+password,"WEBHOOK_SIGNING_KEY="+webhook,
        "REDIS_URL=redis://gh-relayer-redis:6379","CONFIG_DIR=/app/config",
        "CONFIG_FILE_NAME=config.json","APP_PORT=8080","METRICS_ENABLED=false",
        "ENABLE_SWAGGER=false","LOG_LEVEL=warn","RPC_BLOCK_PRIVATE_IPS=true",
        "RPC_ALLOWED_HOSTS=soroban-testnet.stellar.org,horizon-testnet.stellar.org",
        "ACTIX_WORKERS=1","TOKIO_WORKER_THREADS=1"])+"\n")
    # No mutable latest tag, no alternative version fallback, no exposed Redis.
    image="openzeppelin/openzeppelin-relayer:v1.10.0"
    run("docker","pull",image)
    run("docker","pull","redis:7.4-bookworm")
    immutable=subprocess.check_output(["docker","image","inspect",image,"--format","{{index .RepoDigests 0}}"],text=True).strip()
    if not immutable.startswith("openzeppelin/openzeppelin-relayer@sha256:"):
        raise RuntimeError("Unresolved official Relayer image digest")
    print("Relayer image:",immutable,flush=True)
    run("docker","network","create","gh-relayer-net")
    run("docker","run","-d","--name","gh-relayer-redis","--network","gh-relayer-net",
        "--security-opt","no-new-privileges","redis:7.4-bookworm")
    run("docker","run","-d","--name","gh-relayer","--network","gh-relayer-net",
        "--security-opt","no-new-privileges","--env-file",str(env_file),
        "-p",f"127.0.0.1:{PORT}:8080","-v",str(config)+":/app/config:ro",immutable)
    opener=build_opener(ProxyHandler({}),NoRedirect())
    endpoint=f"http://127.0.0.1:{PORT}/api/v1/relayers/{IDENTITY}"
    sponsor=None
    for _ in range(60):
        try:
            with opener.open(Request(endpoint,headers={"Authorization":"Bearer "+token}),timeout=5) as res:
                obj=json.loads(res.read(524288))
            d=obj.get("data",{})
            if (obj.get("success") is True and d.get("id")==IDENTITY and
                d.get("network_type")=="stellar" and d.get("network")=="testnet" and
                StrKey.is_valid_ed25519_public_key(d.get("address",""))):
                sponsor=d["address"]
                break
        except Exception:
            pass
        time.sleep(2)
    if sponsor is None:
        raise RuntimeError("Private Relayer Testnet metadata not ready")
    # One Friendbot funding call for the newly generated disposable sponsor.
    # Never fund a user address and never retry an uncertain funding write.
    with opener.open("https://friendbot.stellar.org/?"+urlencode({"addr":sponsor}),timeout=60) as response:
        if response.status!=200:
            raise RuntimeError("Friendbot rejected disposable sponsor")
        response.read(524288)
    adapter=RelayerEnvelopeSigner(port=PORT,relayer_id=IDENTITY,api_key=token,sponsor=sponsor)
    with SorobanServer(RPC) as rpc:
        if rpc.get_network().passphrase!=NETWORK:
            raise RuntimeError("Unexpected Testnet RPC")
        rpc.load_account(sponsor)
    for _ in range(45):
        try:
            adapter.assert_ready()
            break
        except Denied:
            time.sleep(2)
    else:
        raise RuntimeError("Relayer is not enabled for funded Testnet sponsor")
    with open(os.environ["GITHUB_ENV"],"a") as out:
        out.write(f"GH_OZ_RELAYER_PORT={PORT}\nGH_OZ_RELAYER_ID={IDENTITY}\nGH_OZ_RELAYER_API_KEY={token}\nGH_OZ_RELAYER_SPONSOR={sponsor}\n")
    print("PASS isolated Relayer and Redis ready; disposable sponsor:",sponsor,flush=True)

if __name__=="__main__":
    main()
