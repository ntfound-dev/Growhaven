import {readFile,readdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {GNO_RPC,GNO_CHAIN_ID,GROW_REALM} from "../gno3d/chain/gno-rpc.mjs";
const prefix=GROW_REALM.slice(0,-5);
const targets=Object.freeze({valley:"gno3d/realm",economy:"gno3d/realm-v2",world:"gno3d/realm-v3",grow:"contracts/grow",world_full:"contracts/world"});
async function rpc(method,params={}){
 const response=await fetch(GNO_RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error("RPC HTTP "+response.status);
 const body=await response.json();if(body.error||!body.result)throw Error("RPC query failed: "+method);return body.result;
}
async function query(endpoint,data){
 const result=await rpc("abci_query",{path:endpoint,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=result.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed: "+endpoint);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
export async function auditTarget(name,{queryFn=query,sourceFiles=readSources}={}){
 if(!Object.hasOwn(targets,name))throw Error("Unknown deployment target");
 const realm=prefix+"/"+name;
 const meta=JSON.parse(await queryFn("vm/qpkgmeta_json",realm));
 if(!["absent","inert","live"].includes(meta.status))throw Error("Unrecognized package status");
 const result={name,realm,status:meta.status,source:"not checked",read:"not checked"};
 if(meta.status!=="live")return result;
 const expected=await sourceFiles(targets[name]);
 const mismatches=[];
 for(const [file,content] of expected){
  try{if(await queryFn("vm/qfile",realm+"/"+file)!==content)mismatches.push(file);}
  catch{mismatches.push(file);}
 }
 result.source=mismatches.length?"mismatch or unavailable":"listed source bytes match";
 result.mismatches=mismatches;
 const checks=name==="grow"?[["TotalSupply()",/^\(\d+ int64\)$/],["PresaleState()",/^\("v1\|\d+\|\d+\|\d+\|\d+" string\)$/]]:[["FarmCount()",/^\(\d+ int\)$/],...(name==="world_full"?[["AssetCount()",/^\(\d+ int\)$/],["TotalSupply()",/^\(\d+ int64\)$/]]:[])];
 for(const [expr,pattern] of checks){const value=await queryFn("vm/qeval",realm+"."+expr);if(!pattern.test(value.trim()))throw Error("Unexpected read: "+expr);if(name==="grow"&&expr==="TotalSupply()")result.totalSupply=value.trim();}
 result.read="verified";
 if(name==="grow"){
  const key=(await queryFn("vm/qeval",realm+".RegistryKey()")).trim();
  const expectedKey='("'+realm+'.GROW" string)';
  const emptyKey='("" string)';
  const emptySupply="(0 int64)";
  const fixedSupply="(100000000000000 int64)";
  // A live source package and an initialized, registered token are separate gates.
  result.registryKey=key;
  if(result.totalSupply===emptySupply&&key===emptyKey)result.tokenReadiness="uninitialized";
  else if(result.totalSupply===fixedSupply&&key===emptyKey)result.tokenReadiness="unregistered";
  else if(result.totalSupply===fixedSupply&&key===expectedKey){
   const registeredSupply=(await queryFn("vm/qeval",'gno.land/r/nt/grc20reg/v0.Get("'+realm+'.GROW").TotalSupply()')).trim();
   result.registeredSupply=registeredSupply;
   result.tokenReadiness=registeredSupply===fixedSupply?"ready":"inconsistent";
  }else result.tokenReadiness="inconsistent";
 }
 return result;
}
async function readSources(dir){
 const url=new URL("../"+dir+"/",import.meta.url);
 const names=(await readdir(url)).filter(n=>n.endsWith(".gno")&&!n.endsWith("_test.gno")).sort();
 if(!names.length)throw Error("No expected production source");
 return Promise.all(names.map(async name=>[name,await readFile(new URL(name,url),"utf8")]));
}
async function main(){
 const status=await rpc("status");
 if(status.node_info?.network!==GNO_CHAIN_ID||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx");
 const results=[];let errors=0;
 for(const name of Object.keys(targets)){
  try{results.push(await auditTarget(name));}
  catch(e){errors++;results.push({name,status:"unverified",error:e.message});}
 }
 console.log(JSON.stringify({chain:GNO_CHAIN_ID,height:status.sync_info.latest_block_height,results},null,2));
 console.log("Read-only audit; absent and inert are observations, not deployment approval. No receipt or wallet proof.");
 if(errors)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
