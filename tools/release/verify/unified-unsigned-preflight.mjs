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
const release="growhavenV0.1.6";
const names=["growhaven_v0_1_6"];
const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
if(manifest.release!==release||manifest.chain!=="onyx-1"||manifest.broadcast_authorized!==false||manifest.stage!=="development-incomplete"||manifest.existing_dependency!==prefix+"grow"||manifest.source_commit!==process.env.GITHUB_SHA||manifest.architecture!=="single-game-realm"||manifest.packages.length!==1)throw Error("Invalid candidate scope");
const report={sourceCommit:manifest.source_commit,stage:manifest.stage,architecture:manifest.architecture,broadcastAuthorized:false,packages:[],blocked:manifest.blocked};
const source=[];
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
  if(file.endsWith(".gno"))source.push(data.toString("utf8"));
  bytes+=data.length;
 }
 report.packages.push({realm:pkg.realm,files:files.length,sourceBytes:bytes,indicativeSourceDepositUgnotAt100PerByte:bytes*100});
}
const code=source.join("\n");
if(!code.includes('grow "'+prefix+'grow"')||(code.includes(prefix+"growhaven_market_v0_1_5_5")||code.includes(prefix+"growhaven_market_v0_1_6")||code.includes(prefix+"growhaven_v0_1_5_5"))||/\bgrowMarket(?:Realm|World)\b/.test(code))throw Error("Candidate dependency mismatch");
for(const suffix of ["DeliverCommodity","ReserveOrder","ReleaseOrder","DeliverOrder","DeliverNFT","DebitConversion","ServeCafe","RepairTool"]){
 if(new RegExp("\\bfunc\\s+Market"+suffix+"\\s*\\(").test(code)||!new RegExp("\\bfunc\\s+settleGrow"+suffix+"\\s*\\(").test(code))throw Error("Settlement callback scope mismatch: "+suffix);
}
const expected={"farm.gno":1,"profession.gno":1,"v01-cafe.gno":1,"continuation.gno":2,"social-assets.gno":1,"staking.gno":1};
const sites=manifest.coin_issuance_sites;
if(!sites||Object.keys(sites).length!==Object.keys(expected).length||Object.entries(expected).some(([k,n])=>!Array.isArray(sites[k])||sites[k].length!==n))throw Error("Unexpected issuance inventory");
const entries=(await readdir(dir)).sort();
if(JSON.stringify(entries)!==JSON.stringify(["growhaven_v0_1_6","manifest.json"]))throw Error("Unexpected bundle entries");
const status=await rpc("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong/unsynced chain");
report.observedHeight=status.sync_info.latest_block_height;
if(!/^\d+$/.test(String(report.observedHeight))||Number(report.observedHeight)<=0)throw Error("Invalid chain height");
async function queryAt(path,data){
 const x=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height:String(report.observedHeight),prove:false});
 const b=x.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Read-only query failed: "+path);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const growPath=prefix+"grow";
const growMeta=JSON.parse(await queryAt("vm/qpkgmeta_json",growPath));
if(growMeta.status!=="live")throw Error("GROW dependency is not live");
const totalSupply=(await queryAt("vm/qeval",growPath+".TotalSupply()")).trim();
if(!/^\(\d+ int64\)$/.test(totalSupply))throw Error("Unexpected GROW supply response");
report.growDependency={realm:growPath,status:growMeta.status,totalSupply};
for(const pkg of report.packages){
 pkg.status=JSON.parse(await queryAt("vm/qpkgmeta_json",pkg.realm)).status;
 console.log("Target package status:",pkg.realm,pkg.status);
 if(pkg.status!=="absent")throw Error("Candidate package is not absent: "+pkg.realm+" ("+pkg.status+")");
}
// Observe previous packages without authorizing activation or changing token identity.
report.previousPackages={};
for(const name of ["growhaven_v0_1_5_5","grow_v0_1_5_5"]){
 try{const realm=prefix+name,meta=JSON.parse(await queryAt("vm/qpkgmeta_json",realm));report.previousPackages[name]={realm,status:meta.status};if(name==="grow_v0_1_5_5"&&meta.status==="live")report.previousPackages[name].totalSupply=await queryAt("vm/qeval",realm+".TotalSupply()");}
 catch(error){report.previousPackages[name]={status:"unverified",error:error.message};}
}
report.note="Read-only namespace and dependency check at the reported height. Source byte estimate only, not gas simulation, GPAS quote, token source equivalence or deployment authorization. Migration, security and frontend gates remain unresolved.";
console.log(JSON.stringify(report,null,2));
await writeFile(join(dir,"preflight.json"),JSON.stringify(report,null,2)+"\n");
