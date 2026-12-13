// Verify exact candidate source and publication receipt without initialization.
import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {normalizeHash} from "../../../app/chain/gno-rpc.mjs";
import {readOnyxRpc as rpc} from "./read-onyx-rpc.mjs";
const [dir,expected,receipt]=process.argv.slice(2);
const name="grow_v0_1_5_5",realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/"+name;
if(!dir||!["absent","committed"].includes(expected)||(expected==="committed"&&!receipt))throw Error("Invalid proof scope");
const manifest=JSON.parse(await readFile(join(dir,name+"-manifest.json"),"utf8"));
if(manifest.realm!==realm||manifest.broadcast_authorized!==false||manifest.source_commit!==process.env.GITHUB_SHA||manifest.stage!=="development-incomplete")throw Error("Invalid token candidate manifest");
const filenames=Object.keys(manifest.files).sort();
if(JSON.stringify(filenames)!==JSON.stringify((await readdir(join(dir,name))).sort())||filenames.length!==10)throw Error("Unexpected source inventory");
const files=new Map();
for(const file of filenames){
 if(!/^[a-zA-Z0-9_-]+\.(?:gno|toml)$/.test(file)||file.endsWith("_test.gno"))throw Error("Unexpected release file");
 const source=await readFile(join(dir,name,file));
 if(createHash("sha256").update(source).digest("hex")!==manifest.files[file])throw Error("Source fingerprint mismatch");
 files.set(file,source);
}
async function query(path,data){
 const r=await rpc("abci_query",{path,data:Buffer.from(data).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed "+path);
 return Buffer.from(b.Data,"base64").toString("utf8");
}
const status=await rpc("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx");
const meta=JSON.parse(await query("vm/qpkgmeta_json",realm));
if(expected==="absent"){
 if(meta.status!=="absent")throw Error("Candidate already submitted: "+meta.status);
 console.log("Candidate absent; publication not yet performed");
}else{
 const hash=normalizeHash(receipt),tx=await rpc("tx",{hash,prove:false});
 if(normalizeHash(tx.hash)!==hash||!Number.isSafeInteger(Number(tx.height))||Number(tx.height)<1||tx.tx_result?.ResponseBase?.Error!==null||typeof tx.tx!=="string")throw Error("Receipt not verified");
 const bytes=Buffer.from(tx.tx,"base64");
 if(createHash("sha256").update(bytes).digest("base64")!==hash||!bytes.includes(Buffer.from(realm)))throw Error("Receipt mismatch");
 for(const [file,source] of files){if(file.endsWith(".gno")&&!bytes.includes(source))throw Error("Receipt source mismatch "+file);}
 if(!["inert","live"].includes(meta.status))throw Error("Publication receipt exists but package status needs investigation: "+meta.status);
 if(meta.status==="live"){
  for(const [file,source] of files)if(file.endsWith(".gno")&&(await query("vm/qfile",realm+"/"+file)).trim()!==source.toString("utf8").trim())throw Error("Published source mismatch "+file);
  if((await query("vm/qeval",realm+".TotalSupply()")).trim()!=="(0 int64)"||(await query("vm/qeval",realm+".RegistryKey()")).trim()!=='("" string)')throw Error("Unexpected token initialization or registration");
 }
 console.log("Publication receipt and exact source verified; package status:",meta.status);
 if(meta.status==="inert")console.log("GPAS activation pending; supply not queryable; do not redeploy.");
}
