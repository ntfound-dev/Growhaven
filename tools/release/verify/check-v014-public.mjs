// Public read-only verification of the exact candidate bundle.
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {GNO_RPC,GNO_CHAIN_ID,normalizeHash} from "../../../app/chain/gno-rpc.mjs";
const [dir,name,expected,receipt]=process.argv.slice(2);
const prefix="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/";
const realms={growhaven_v0_1_4:prefix+"growhaven_v0_1_4",growhaven_market_v0_1_4:prefix+"growhaven_market_v0_1_4"};
if(!dir||!Object.hasOwn(realms,name)||!["absent","live","inert"].includes(expected)||(receipt&&expected==="absent")|| (expected==="inert"&&(!receipt||name!=="growhaven_v0_1_4"||receipt!=="7Ei42gFZpS3x7uWqPHhpevuVjElGgkog+7TnNCF9fIw=")))throw Error("Invalid V0.1.4 proof scope");
const realm=realms[name],manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
const pkg=manifest.packages.find(x=>x.realm===realm);
if(!pkg||manifest.release!=="growhavenV0.1.4"||manifest.chain!==GNO_CHAIN_ID||manifest.broadcast_authorized!==false||manifest.source_commit!==process.env.GITHUB_SHA)throw Error("Invalid review manifest");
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
if(expected==="inert"){
 if(meta.creator!==prefix.split("/")[2]||Number(meta.height)!==1759853||meta.max_deposit!=="90000000ugnot"||meta.pending!==true)throw Error("Original pending package metadata mismatch; inspect before resubmit");
 const balance=await query("bank/balances/"+meta.creator,"");
 const m=balance.match(/^"?([0-9]+)ugnot"?$/);
 if(!m||BigInt(m[1])<151000000n)throw Error("Unable to verify balance covers 150 GNOT deposit plus fee");
 console.log("Original pending metadata and sufficient balance verified");
}
if(expected==="live"||expected==="inert"){
 let bytes;
 if(receipt){
  const hash=normalizeHash(receipt),tx=await rpc("tx",{hash,prove:false});
  if(normalizeHash(tx.hash)!==hash||!Number.isSafeInteger(Number(tx.height))||Number(tx.height)<1||(expected==="inert"&&Number(tx.height)!==1759853)||tx.tx_result?.ResponseBase?.Error!==null||typeof tx.tx!=="string")throw Error("Receipt not verified");
  bytes=Buffer.from(tx.tx,"base64");if(createHash("sha256").update(bytes).digest("base64")!==hash||!bytes.includes(Buffer.from(realm)))throw Error("Receipt mismatch");
 }
 for(const [file,digest] of Object.entries(pkg.files)){
  if(!/^[a-zA-Z0-9_-]+\.(?:gno|toml)$/.test(file))throw Error("Unexpected file");
  const source=await readFile(join(dir,name,file));
  if(createHash("sha256").update(source).digest("hex")!==digest)throw Error("Local fingerprint mismatch");
  if(!file.endsWith(".gno"))continue;
  if(bytes&&!bytes.includes(source))throw Error("Receipt source mismatch: "+file);
  if(expected==="inert")continue;
  const live=await query("vm/qfile",realm+"/"+file);
  if(live.trim()!==source.toString("utf8").trim())throw Error("Published source mismatch: "+file);
 }
 if(expected==="live"){
 const read=await query("vm/qeval",realm+(name==="growhaven_v0_1_4"?".FarmCount()":".ListingCount()"));
 if(!/^\(\d+ int\)$/.test(read.trim()))throw Error("Candidate read unavailable");
 }
}
console.log("Candidate public status:",realm,expected,expected==="live"?"listed sources verified":expected==="inert"?"original receipt and source verified":"no package deployed");
