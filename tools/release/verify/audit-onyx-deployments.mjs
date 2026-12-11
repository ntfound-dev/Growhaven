import {readFile,readdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {GNO_RPC,GNO_CHAIN_ID,GROW_REALM} from "../../../app/chain/gno-rpc.mjs";
const prefix=GROW_REALM.slice(0,-5);
const targets=Object.freeze({valley:"contracts/gno/legacy/realm",economy:"contracts/gno/legacy/realm-v2",world:"contracts/gno/legacy/realm-v3",grow:"contracts/gno/grow",world_full:"contracts/gno/world"});
// Read-only retries: never use this transport for broadcast or signing.
export async function readInventoryRpc(method,params={},{
 fetchFn=globalThis.fetch,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),timeoutMs=12000
}={}){
 if(!["status","abci_query"].includes(method))throw Error("Inventory RPC is read-only");
 for(let attempt=0;attempt<2;attempt++){
  let response;
  try{
   response=await fetchFn(GNO_RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(timeoutMs)});
  }catch(error){
   if(attempt===0&&["TimeoutError","AbortError","TypeError"].includes(error.name)){await delay(600);continue;}
   throw error;
  }
  if(!response.ok){
   if(attempt===0&&[408,429,502,503,504].includes(response.status)){await delay(600);continue;}
   throw Error("RPC HTTP "+response.status);
  }
  const body=await response.json();
  if(body.error||!body.result)throw Error("RPC query failed: "+method);
  return body.result;
 }
 throw Error("RPC attempts exhausted");
}
const rpc=readInventoryRpc;
async function query(endpoint,data){
 const result=await rpc("abci_query",{path:endpoint,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=result.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed: "+endpoint);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const gitBlob=bytes=>{const b=Buffer.from(bytes,"utf8");return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
async function historicalWorldManifest(){
 const raw=await readFile(new URL("../../../contracts/gno/release/world-full-onyx-simulation.json",import.meta.url),"utf8");
 if(gitBlob(raw)!=="42020a181d32f9924d04bb67cc78f907c214cd3d")throw Error("Historical World Full manifest changed");
 const m=JSON.parse(raw);
 if(m.realm!==prefix+"/world_full"||m.chain!==GNO_CHAIN_ID||m.source_commit!=="70fbef73e6e52ac6a6bbd93479208dfd8cf50c11"||Object.keys(m.files).length!==13)throw Error("Invalid historical World Full manifest");
 return m;
}
export async function auditTarget(name,{queryFn=query,sourceFiles=readSources}={}){
 if(!Object.hasOwn(targets,name))throw Error("Unknown deployment target");
 const realm=prefix+"/"+name;
 const meta=JSON.parse(await queryFn("vm/qpkgmeta_json",realm));
 if(!["absent","inert","live"].includes(meta.status))throw Error("Unrecognized package status");
 const result={name,realm,status:meta.status,source:"not checked",read:"not checked"};
 if(meta.status!=="live")return result;
 const historical=name==="world_full"?await historicalWorldManifest():null;
 const expected=historical?Object.entries(historical.files).filter(([file])=>file.endsWith(".gno")):await sourceFiles(targets[name]);
 if(historical){result.sourceBaseline="historical deployed World Full manifest";result.sourceCommit=historical.source_commit;result.candidateSourceNotCompared=true;}
 const mismatches=[],sourceFailures=[];
 const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
 for(const [file,content] of expected){
  try{
   const actual=await queryFn("vm/qfile",realm+"/"+file);
   if(historical?gitBlob(actual)!==content:actual!==content){
    mismatches.push(file);
    sourceFailures.push(historical?{file,reason:"historical blob mismatch",expectedBlob:content,actualBlob:gitBlob(actual),actualBytes:Buffer.byteLength(actual)}:{file,reason:"byte mismatch",expectedSha256:hash(content),actualSha256:hash(actual),expectedBytes:Buffer.byteLength(content),actualBytes:Buffer.byteLength(actual)});
   }
  }catch{mismatches.push(file);sourceFailures.push({file,reason:"qfile unavailable"});}
 }
 result.source=mismatches.length?"mismatch or unavailable":"listed source bytes match";
 result.mismatches=mismatches;
 result.sourceFailures=sourceFailures;
 const checks=name==="grow"?[["TotalSupply()",/^\(\d+ int64\)$/],["PresaleState()",/^\("v1\|\d+\|\d+\|\d+\|\d+" string\)$/]]:[["FarmCount()",/^\(\d+ int\)$/],...(name==="world_full"?[["AssetCount()",/^\(\d+ int\)$/],["TotalSupply()",/^\(\d+ int64\)$/]]:[])];
 for(const [expr,pattern] of checks){
  let value;
  try{value=(await queryFn("vm/qeval",realm+"."+expr)).trim();}
  catch{result.read="unavailable";result.readFailure=expr;return result;}
  if(!pattern.test(value)){result.read="unexpected format";result.readFailure=expr;result.readValue=value.slice(0,200);return result;}
  if(name==="grow"&&expr==="TotalSupply()")result.totalSupply=value;
 }
 result.read="verified";
 if(name==="grow"){
  let key;
  try{key=(await queryFn("vm/qeval",realm+".RegistryKey()")).trim();}
  catch{result.read="unavailable";result.readFailure="RegistryKey()";return result;}
  const expectedKey='("'+realm+'.GROW" string)';
  // Onyx qeval renders empty strings as "( string)"; some fixtures use quotes.
  const emptyKey=key==='("" string)'||key==='( string)';
  const emptySupply="(0 int64)";
  const fixedSupply="(100000000000000 int64)";
  // A live source package and an initialized, registered token are separate gates.
  result.registryKey=key;
  if(result.totalSupply===emptySupply&&emptyKey)result.tokenReadiness="uninitialized";
  else if(result.totalSupply===fixedSupply&&emptyKey)result.tokenReadiness="unregistered";
  else if(result.totalSupply===fixedSupply&&key===expectedKey){
   let registeredSupply;
   try{registeredSupply=(await queryFn("vm/qeval",'gno.land/r/nt/grc20reg/v0.Get("'+realm+'.GROW").TotalSupply()')).trim();}
   catch{result.read="unavailable";result.readFailure="registry.Get().TotalSupply()";return result;}
   result.registeredSupply=registeredSupply;
   result.tokenReadiness=registeredSupply===fixedSupply?"ready":"inconsistent";
  }else result.tokenReadiness="inconsistent";
 }
 return result;
}
async function readSources(dir){
 const url=new URL("../../../"+dir+"/",import.meta.url);
 const names=(await readdir(url)).filter(n=>n.endsWith(".gno")&&!n.endsWith("_test.gno")).sort();
 if(!names.length)throw Error("No expected production source");
 return Promise.all(names.map(async name=>[name,await readFile(new URL(name,url),"utf8")]));
}
async function main(){
 const status=await rpc("status");
 if(status.node_info?.network!==GNO_CHAIN_ID||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx");
 const results=[];let errors=0;
 for(const name of Object.keys(targets)){
  try{const result=await auditTarget(name);results.push(result);if(result.status==="live"&&(result.source!=="listed source bytes match"||result.read!=="verified"||(name==="grow"&&!["uninitialized","unregistered","ready"].includes(result.tokenReadiness))))errors++;}
  catch(e){errors++;results.push({name,status:"unverified",error:e.message});}
 }
 console.log(JSON.stringify({chain:GNO_CHAIN_ID,height:status.sync_info.latest_block_height,results},null,2));
 console.log("Read-only audit; absent and inert are observations, not deployment approval. No receipt or wallet proof.");
 if(errors)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
