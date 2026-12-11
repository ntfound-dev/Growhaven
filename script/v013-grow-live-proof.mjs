// Compare deployed GROW source with the exact local dependency, read-only.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const manifest=JSON.parse(await readFile("contracts/gno/release/grow-onyx-simulation.json","utf8"));
const realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";
const rpcURL="https://rpc.onyx.testnets.gno.land:443";
if(manifest.realm!==realm||manifest.chain!=="onyx-1")throw Error("Unexpected release manifest");
async function rpc(method,params={}){
 const res=await fetch(rpcURL,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("HTTP "+res.status);
 const x=await res.json();if(x.error||!x.result)throw Error("RPC "+method+" failed");return x.result;
}
async function query(path,data){
 const r=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed "+path);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const status=await rpc("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong/unsynced network");
if(JSON.parse(await query("vm/qpkgmeta_json",realm)).status!=="live")throw Error("GROW not live");
const names=["conversion.gno","premium.gno","reward-proof.gno","rewards.gno","token.gno","gnomod.toml"];
for(const name of names){
 const local=await readFile("contracts/gno/grow/"+name);
 const blob=createHash("sha1").update("blob "+local.length+"\0").update(local).digest("hex");
 if(blob!==manifest.files[name])throw Error("Local dependency differs from historical manifest: "+name);
 if(name.endsWith(".gno")){
  const live=await query("vm/qfile",realm+"/"+name);
  if(live.trim()!==local.toString("utf8").trim())throw Error("Live source differs: "+name);
  console.log("PASS live source (trimmed): "+name+" sha256="+createHash("sha256").update(local).digest("hex"));
 }
}
const supply=(await query("vm/qeval",realm+".TotalSupply()")).trim();
const key=(await query("vm/qeval",realm+".RegistryKey()")).trim();
if(supply!=="(100000000000000 int64)"||key!=='("'+realm+'.GROW" string)')throw Error("Unexpected token supply or registry key");
console.log("PASS existing GROW source, supply, registry key; observed height="+status.sync_info.latest_block_height);
