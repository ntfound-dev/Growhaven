// Independent exact-source proof for the approved public World full namespace.
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {GNO_RPC,GNO_CHAIN_ID,normalizeHash} from "../../../app/chain/gno-rpc.mjs";
const [dir,rawHash]=process.argv.slice(2);
if(!dir)throw Error("Provide generated release package directory");
const realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full";
async function rpc(method,params={}){
 const res=await fetch(GNO_RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("Public RPC HTTP "+res.status);
 const body=await res.json();if(body.error||!body.result)throw Error("RPC failed "+method);
 return body.result;
}
async function query(endpoint,data){
 const r=await rpc("abci_query",{path:endpoint,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed "+endpoint);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const status=await rpc("status");
if(status.node_info?.network!==GNO_CHAIN_ID||status.sync_info?.catching_up!==false)throw Error("Wrong chain");
if(JSON.parse(await query("vm/qpkgmeta_json",realm)).status!=="live")throw Error("Not live");
let bytes;
if(rawHash){
 const hash=normalizeHash(rawHash),tx=await rpc("tx",{hash,prove:false});
 const height=Number(tx.height);
 if(normalizeHash(tx.hash)!==hash||!Number.isSafeInteger(height)||height<1||tx.tx_result?.ResponseBase?.Error!==null||typeof tx.tx!=="string")throw Error("Receipt not verified");
 bytes=Buffer.from(tx.tx,"base64");
 if(createHash("sha256").update(bytes).digest("base64")!==hash||!bytes.includes(Buffer.from(realm)))throw Error("Receipt hash/path mismatch");
 console.log("Verified committed receipt at height",height);
}
for(const name of ["farm.gno","valley.gno","profession.gno","market.gno","leaderboard.gno","needs.gno","assets.gno","continuation.gno","social-assets.gno","productive-nft.gno","production.gno","conversion.gno"]){
 const expected=await readFile(join(dir,name),"utf8");
 if(bytes&&!bytes.includes(Buffer.from(expected)))throw Error("Receipt missing expected source: "+name);
 const actual=await query("vm/qfile",realm+"/"+name);
 if(actual.trim()!==expected.trim())throw Error("Public source mismatch: "+name);
}
console.log("Exact twelve public World full sources verified:",realm);
