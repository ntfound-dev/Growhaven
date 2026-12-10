// Read-only fixed Onyx Market initialization state. No signer or secrets.
const rpc="https://rpc.onyx.testnets.gno.land:443";
const realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_market_v0_1_3";
const deployer="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
async function call(method,params={}){
 const res=await fetch(rpc,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("Market RPC HTTP "+res.status);
 const body=await res.json();if(body.error||!body.result)throw Error("Market RPC failed");return body.result;
}
async function read(fn){
 const r=await call("abci_query",{path:"vm/qeval",data:Buffer.from(realm+"."+fn+"()").toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Market read failed: "+fn);
 return Buffer.from(b.Data,"base64").toString("utf8").trim();
}
const status=await call("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced chain");
const mode=process.argv[2];
if(mode==="actor"){
 const raw=await read("MarketActor");
 const matches=raw.match(/g1[0-9a-z]{38}/g)??[];
 if(matches.length===1&&matches[0]!==deployer)console.log(matches[0]);
 else if(matches.length===0){
  // Match the proven V0.1.2 initialization flow. A successful qeval
  // may render the zero address differently. InitializeMarket is a
  // fixed, idempotent no-send call; the post-call actor must be valid.
  console.error("MarketActor before initialization:",JSON.stringify(raw));
  console.log("uninitialized");
 }
 else throw Error("Invalid Market actor");
}else if(mode==="state"){
 for(const fn of ["ConversionPoolState","GrowCustodyState"]){
  const raw=await read(fn);
  const match=raw.match(/v1\|[0-9]+(?:\|[0-9]+)+/);
  if(!match)throw Error("Invalid state: "+fn);
  const fields=match[0].split("|");
  if(fields.length!==(fn==="ConversionPoolState"?6:5))throw Error("Invalid field count: "+fn);
  console.log(fn+": "+match[0]);
 }
}else throw Error("Unsupported read mode");
