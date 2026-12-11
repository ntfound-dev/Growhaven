// Public chain evidence only. No secrets or signing.
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {GNO_RPC,GNO_CHAIN_ID,normalizeHash} from "../../../app/chain/gno-rpc.mjs";
const mode=process.argv[2]??"valley";
if(!["valley","economy","world"].includes(mode))throw Error("Unknown proof target");
const economy=mode==="economy",world=mode==="world";
if(economy&&!process.env.ECONOMY_DEPLOY_TX)throw Error("Supply public V2 addpkg transaction hash");
const hash=normalizeHash(world?"SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=":economy?process.env.ECONOMY_DEPLOY_TX:"bDqtN3TDId6Kkqum4Isi5TB94U3E69E0KhqE7WOcC84=");
const expectedHeight=world?1574173:economy?null:1553154;
async function rpc(method,params={}) {
 const res=await fetch(GNO_RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("Public RPC HTTP "+res.status);
 const body=await res.json();
 if(body.error||!body.result)throw Error("Public RPC query failed: "+method);
 return body.result;
}
const status=await rpc("status");
if(status.node_info?.network!==GNO_CHAIN_ID||status.sync_info?.catching_up!==false)throw Error("Wrong network");
const tx=await rpc("tx",{hash,prove:false});
const height=Number(tx.height);
if(normalizeHash(tx.hash)!==hash||!Number.isSafeInteger(height)||height<1||(expectedHeight!==null&&height!==expectedHeight)||tx.tx_result?.ResponseBase?.Error!==null||typeof tx.tx!=="string")throw Error("Deployment receipt not verified");
const bytes=Buffer.from(tx.tx,"base64");
if(createHash("sha256").update(bytes).digest("base64")!==hash)throw Error("Transaction bytes do not match hash");
const paths=[...new Set(bytes.toString("latin1").match(world?/gno\.land\/r\/g1[02-9ac-hj-np-z]{38}\/world\b/g:economy?/gno\.land\/r\/g1[02-9ac-hj-np-z]{38}\/economy\b/g:/gno\.land\/r\/g1[02-9ac-hj-np-z]{38}\/valley\b/g)??[])];
if(paths.length!==1)throw Error("Cannot unambiguously recover public realm path");
const path=paths[0];
if(world&&path!=="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world")throw Error("Unexpected World namespace");
if(economy&&path!=="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/economy")throw Error("Unexpected economy namespace");
async function query(endpoint,data) {
 const result=await rpc("abci_query",{path:endpoint,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const base=result.response?.ResponseBase;
 if(!base||base.Error!==null||typeof base.Data!=="string")throw Error("Query failed: "+endpoint);
 return Buffer.from(base.Data,"base64").toString("utf8");
}
const meta=JSON.parse(await query("vm/qpkgmeta_json",path));
if(meta.status!=="live")throw Error("Realm not live");
const count=await query("vm/qeval",path+".FarmCount()");
if(!/^\(\d+ int\)$/.test(count.trim()))throw Error("Unexpected FarmCount result");
if(economy||world){const orders=await query("vm/qeval",path+".OrderCount()");if(!/^\(\d+ int\)$/.test(orders.trim()))throw Error("Unexpected OrderCount result");}
if(world){const assets=await query("vm/qeval",path+".AssetCount()");if(!/^\(\d+ int\)$/.test(assets.trim()))throw Error("Unexpected AssetCount result");}
for(const name of world?["farm.gno","valley.gno","profession.gno","market.gno","leaderboard.gno","needs.gno","assets.gno"]:economy?["farm.gno","valley.gno","profession.gno","market.gno"]:["farm.gno","valley.gno"]) {
 const expected=await readFile(new URL("../../../app/"+(world?"realm-v3":economy?"realm-v2":"realm")+"/"+name,import.meta.url),"utf8");
 if((economy||world)&&!bytes.includes(Buffer.from(expected)))throw Error("Deployment transaction lacks expected source: "+name);
 const actual=await query("vm/qfile",path+"/"+name);
 if(expected.trim()!==actual.trim())throw Error("Published source mismatch: "+name);
}
console.log("Verified public realm: "+path);
console.log("Realm URL: https://onyx.testnets.gno.land/"+path.slice("gno.land/".length));
console.log("Deployment source matches repository; height: "+height);
