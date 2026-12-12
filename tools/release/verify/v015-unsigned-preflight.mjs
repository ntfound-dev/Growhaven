// Unsigned release preflight. No wallet, signing, simulation or broadcast.
import {readFile,readdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {readInventoryRpc} from "./audit-onyx-deployments.mjs";
// One additional bounded read-only retry after transport exhaustion.
// Semantic errors, occupied paths and malformed proofs still fail closed.
async function rpc(method,params={}){
 try{return await readInventoryRpc(method,params)}
 catch(error){
  if(!["TimeoutError","AbortError","TypeError"].includes(error.name)&&!/^RPC HTTP (408|429|502|503|504)$/.test(error.message))throw error;
  console.warn("Retrying transient read-only RPC failure: "+method+" ("+error.name+")");
  await new Promise(resolve=>setTimeout(resolve,1000));
  return readInventoryRpc(method,params);
 }
}
const dir=process.argv[2];
if(!dir)throw Error("Expected staged bundle");
const prefix="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/";
const mode=process.argv[3]??"v015";
if(!["v015","economy"].includes(mode))throw Error("Unknown release scope");
const suffix=mode==="economy"?"_5":"";
const release=mode==="economy"?"growhavenV0.1.5.5":"growhavenV0.1.5";
const names=["growhaven_v0_1_5"+suffix,"growhaven_market_v0_1_5"+suffix];
const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
if(manifest.release!==release||manifest.chain!=="onyx-1"||manifest.broadcast_authorized!==false||manifest.stage!=="development-incomplete"||manifest.existing_dependency!==prefix+"grow"||manifest.source_commit!==process.env.GITHUB_SHA||manifest.packages.length!==2)throw Error("Invalid candidate scope");
const report={sourceCommit:manifest.source_commit,stage:manifest.stage,broadcastAuthorized:false,packages:[],blocked:manifest.blocked};
for(const name of names){
 const pkg=manifest.packages.find(x=>x.realm===prefix+name);
 if(!pkg)throw Error("Missing package "+name);
 const files=(await readdir(join(dir,name))).sort();
 if(JSON.stringify(files)!==JSON.stringify(Object.keys(pkg.files).sort()))throw Error("Manifest file mismatch");
 let bytes=0;
 for(const file of files){
  if(!/^[a-zA-Z0-9_-]+\.(gno|toml)$/.test(file)||file.endsWith("_test.gno")||file.startsWith("local_"))throw Error("Unexpected release file");
  const data=await readFile(join(dir,name,file));
  if(createHash("sha256").update(data).digest("hex")!==pkg.files[file])throw Error("Digest mismatch "+file);
  if(file.endsWith(".gno")&&!data.toString("utf8").startsWith("package "+name+"\n"))throw Error("Wrong package declaration");
  if(file==="gnomod.toml"&&data.toString("utf8")!=='module = "'+prefix+name+'"\ngno = "0.9"\n')throw Error("Wrong package path");
  bytes+=data.length;
 }
 report.packages.push({realm:pkg.realm,files:files.length,sourceBytes:bytes,indicativeSourceDepositUgnotAt100PerByte:bytes*100});
}
const market=await readFile(join(dir,names[1],"market.gno"),"utf8");
const world=await readFile(join(dir,names[0],"market.gno"),"utf8");
if(!market.includes('world "'+prefix+names[0]+'"')||!market.includes('grow "'+prefix+'grow"')||!world.includes('const growMarketRealm = "'+prefix+names[1]+'"')||!world.includes('const growMarketWorld = "'+prefix+names[0]+'"'))throw Error("Candidate dependency mismatch");
const status=await rpc("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong/unsynced chain");
report.observedHeight=status.sync_info.latest_block_height;
for(const pkg of report.packages){
 const x=await rpc("abci_query",{path:"vm/qpkgmeta_json",data:Buffer.from(pkg.realm).toString("base64"),height:"0",prove:false});
 const b=x.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Metadata unavailable");
 pkg.status=JSON.parse(Buffer.from(b.Data,"base64").toString("utf8")).status;
 if(pkg.status!=="absent")throw Error("Candidate package is not absent: "+pkg.realm);
}
report.note="Source byte estimate only, not gas simulation, GPAS quote or activation cost. Migration policy and browser acceptance remain unresolved.";
console.log(JSON.stringify(report,null,2));
await writeFile(join(dir,"preflight.json"),JSON.stringify(report,null,2)+"\n");
