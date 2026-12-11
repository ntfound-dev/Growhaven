// Read-only migration inventory and token adoption probe. No signing or secrets.
import {writeFile} from "node:fs/promises";
const rpcURL="https://rpc.onyx.testnets.gno.land:443";
const chain="onyx-1";
const prefix="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/";
const realms=["world_full","growhaven_v0_1","growhaven_v0_1_2","growhaven_market_v0_1","growhaven_market_v0_1_2","growhaven_v0_1_3","growhaven_market_v0_1_3","grow"];
const result={chain,mode:"latest-state observation, not a migration snapshot",realms:{},errors:[]};
async function rpc(method,params={}){
 const res=await fetch(rpcURL,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("HTTP "+res.status);
 const b=await res.json();if(b.error||!b.result)throw Error("RPC "+method+" failed");return b.result;
}
async function height(){
 const s=await rpc("status");if(s.node_info?.network!==chain||s.sync_info?.catching_up!==false)throw Error("Wrong or unsynced network");
 const n=Number(s.sync_info.latest_block_height);if(!Number.isSafeInteger(n)||n<1)throw Error("Invalid height");return n;
}
async function query(path,data){
 const r=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query rejected: "+path);
 return Buffer.from(b.Data,"base64").toString("utf8").trim();
}
async function read(name,expr){
 try{return await query("vm/qeval",prefix+name+"."+expr);}
 catch(e){result.errors.push({realm:name,query:expr,error:e.message});return null;}
}
function integer(v){
 const m=typeof v==="string"&&v.match(/^\((\d+) int(?:64)?\)$/);
 if(!m)return null;const n=Number(m[1]);return Number.isSafeInteger(n)?n:null;
}
function stringValue(v){
 const m=typeof v==="string"&&v.match(/^\("(.*)" string\)$/s);return m?m[1]:null;
}
async function recent(name,countExpr,rowExpr){
 const raw=await read(name,countExpr+"()"),n=integer(raw);
 if(n===null)return {count:null,sample:null};
 const start=Math.max(1,n-24),sample={from:start,to:n,read:0,states:{},missing:0};
 for(let i=start;i<=n;i++){
  const v=stringValue(await read(name,rowExpr+"("+i+")"));
  const fields=v?.split("|");
  const state=fields?.[2];
  if(fields?.[0]!=="v1"||fields[1]!==String(i)||!["OPEN","ACCEPTED","SOLD","COMPLETED","CANCELLED","EXPIRED"].includes(state)){sample.missing++;continue;}
  sample.read++;sample.states[state]=(sample.states[state]||0)+1;
 }
 return {count:n,sample};
}
try{
 result.startHeight=await height();
 for(const name of realms){
  let status;
  try{status=JSON.parse(await query("vm/qpkgmeta_json",prefix+name)).status;if(!["live","absent","inert"].includes(status))throw Error("Unknown package status");}
  catch(e){result.errors.push({realm:name,error:e.message});status="unverified";}
  result.realms[name]={status};
 }
 // The V0.1.2 source is the proposed origin; older realms are checked separately.
 for(const name of ["world_full","growhaven_v0_1","growhaven_v0_1_2"]){
  const r=result.realms[name];if(r.status!=="live")continue;
  r.reads={};
  for(const fn of ["FarmCount","CoinSupply","TotalSupply","ToolTotalSupply","PropertyTotalSupply","VehicleTotalSupply","OrderCount","BarterCount",...(name==="growhaven_v0_1_2"?["CharacterCount"]:[])])r.reads[fn]=await read(name,fn+"()");
 }
 for(const name of ["growhaven_market_v0_1","growhaven_market_v0_1_2"]){
  const r=result.realms[name];if(r.status!=="live")continue;
  r.reads={};
  for(const fn of ["MarketActor","ConversionPoolState","GrowCustodyState"])r.reads[fn]=await read(name,fn+"()");
  r.commodity=await recent(name,"ListingCount","Listing");
  r.nft=await recent(name,"NFTListingCount","NFTListing");
  r.orders=await recent(name,"GrowOrderCount","GrowOrder");
 }
 if(result.realms.grow.status==="live"){
  const r=result.realms.grow;r.reads={};
  for(const fn of ["TotalSupply","RegistryKey","LaunchAt","PremiumRevenue","VaultAccounting","VaultSurplus","PresaleState"])r.reads[fn]=await read("grow",fn+"()");
 }
 result.endHeight=await height();
}catch(e){result.errors.push({error:e.message});}
const output=JSON.stringify(result,null,2);
console.log(output);
await writeFile("v013-migration-inventory.json",output+"\n");
if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,"## Read-only migration and GROW activity\n\n```json\n"+output+"\n```\n",{flag:"a"});
// Incomplete evidence is never reported as a complete audit.
if(result.errors.length||!result.endHeight||result.realms.grow?.status!=="live"||result.realms.growhaven_v0_1_2?.status!=="live"||result.realms.growhaven_market_v0_1_2?.status!=="live")process.exitCode=1;
