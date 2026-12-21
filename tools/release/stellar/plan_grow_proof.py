"""Create an isolated, non-activatable TGROW proof plan from a pinned artifact."""
import json
from pathlib import Path
import secrets
import time
from deploy_testnet import RPC, PASSPHRASE, NET, cli, digest, strkey, save, read_limits

def main():
    request=json.loads(Path("tools/release/stellar/requests/2026-12-21-protocol30-tgrow-proof.json").read_text())
    wasm=Path("wasm/grow_stellar.wasm")
    expected=request["wasm"]
    if wasm.stat().st_size!=expected["bytes"] or digest(wasm)!=expected["sha256"]:
        raise RuntimeError("Unreviewed token artifact")
    read_limits()
    controller=cli("keys","address","gh-tgrow-proof-controller")
    registrar=cli("keys","address","gh-tgrow-proof-registrar")
    strkey(controller,48)
    strkey(registrar,48)
    if controller==registrar:
        raise RuntimeError("Distinct authorities required")
    output=Path("tgrow-proof/manifest.json")
    output.parent.mkdir(parents=True,exist_ok=True)
    if output.exists():
        raise RuntimeError("Existing proof plan: never replace uncertain submission")
    salt=secrets.token_hex(32)
    cid=cli("contract","id","wasm","--source-account","gh-tgrow-proof-controller",*NET,"--salt",salt)
    strkey(cid,16)
    launch=int(time.time())+7*86400
    save(output,{"network":PASSPHRASE,"rpc":RPC,"source":controller,
        "activation_authorized":False,"disposable_authorities":True,
        "build_run_id":request["build_run"],"sdk":"30.0.0",
        "contracts":{"grow":{"id":cid,"salt":salt,"sha256":expected["sha256"],
            "status":"planned","constructor":{"controller":controller,"registrar":registrar,"launch":launch}}}})
    print("TGROW isolated proof planned:",cid,flush=True)

if __name__=="__main__":
    main()
