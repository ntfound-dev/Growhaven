// Public read-only verification of the exact candidate bundle.
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {GNO_RPC,GNO_CHAIN_ID,WORLD_V01_REALM,MARKET_V01_REALM,normalizeHash} from "../../../app/chain/gno-rpc.mjs";
const [dir]=process.argv.slice(2);
const name="growhaven_v0_1",expected="inert",receipt="SAkV4iT5FcvD8f/uJrtVP7qhcsoYME0rudV6vpAtvxc=";
const realms={growhaven_v0_1:WORLD_V01_REALM,growhaven_market_v0_1:MARKET_V01_REALM};
if(!dir)throw Error("Invalid V0.1 proof scope");
const realm=realms[name],manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
const pkg=manifest.packages.find(x=>x.realm===realm);
if(!pkg||manifest.chain!==GNO_CHAIN_ID||manifest.broadcast_authorized!==false)throw Error("Invalid review manifest");
async function rpc(method,params={}){
 const res=await fetch(GNO_RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("Public RPC HTTP "+res.status);
 const body=await res.json();if(body.error||!body.result)throw Error("RPC failed "+method);return body.result;
}
async function query(endpoint,data){
 const r=await rpc("abci_query",{path:endpoint,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed "+endpoint);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const status=await rpc("status");
if(status.node_info?.network!==GNO_CHAIN_ID||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx");
const meta=JSON.parse(await query("vm/qpkgmeta_json",realm));
if(meta.status!==expected)throw Error("Unexpected candidate package status: "+meta.status);
{
 let bytes;
 if(receipt){
  const hash=normalizeHash(receipt),tx=await rpc("tx",{hash,prove:false});
  if(normalizeHash(tx.hash)!==hash||Number(tx.height)!==1713495||tx.tx_result?.ResponseBase?.Error!==null||typeof tx.tx!=="string")throw Error("Receipt not verified");
  bytes=Buffer.from(tx.tx,"base64");if(createHash("sha256").update(bytes).digest("base64")!==hash||!bytes.includes(Buffer.from(realm)))throw Error("Receipt mismatch");
 }
 for(const [file,digest] of Object.entries(pkg.files)){
  if(!/^[a-zA-Z0-9_-]+\.(?:gno|toml)$/.test(file))throw Error("Unexpected file");
  const source=await readFile(join(dir,name,file));
  if(createHash("sha256").update(source).digest("hex")!==digest.sha256)throw Error("Local fingerprint mismatch");
  if(!file.endsWith(".gno"))continue;
  if(bytes&&!bytes.includes(source))throw Error("Receipt source mismatch: "+file);

 }

}
console.log("Original committed receipt, height, listed source bytes and inert status verified:",realm);
