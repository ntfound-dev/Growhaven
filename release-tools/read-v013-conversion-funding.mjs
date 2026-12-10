// Read-only conversion funding preflight. No mnemonic, signing or broadcast.
const rpc="https://rpc.onyx.testnets.gno.land:443";
const deployer="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const actor="g1yk8hgwgtrqr5pnvp3hx3cdtf2ae74f7pte0n0l";
const prefix="gno.land/r/"+deployer+"/";
const grow=prefix+"grow",market=prefix+"growhaven_market_v0_1_3";
async function call(method,params={}){
 const res=await fetch(rpc,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("RPC HTTP "+res.status);
 const b=await res.json();if(b.error||!b.result)throw Error("RPC failed "+method);return b.result;
}
async function read(expr){
 const r=await call("abci_query",{path:"vm/qeval",data:Buffer.from(expr).toString("base64"),height:"0",prove:false});
 const b=r.response?.ResponseBase;
 if(!b||b.Error!==null||typeof b.Data!=="string")throw Error("Query failed "+expr);
 return Buffer.from(b.Data,"base64").toString("utf8").trim();
}
function integer(raw){
 const m=/^\((\d+) int64\)$/.exec(raw);if(!m)throw Error("Unexpected integer: "+raw);return BigInt(m[1]);
}
function fields(raw,count){
 const m=/^\("(v1(?:\|\d+)+)" string\)$/.exec(raw);
 if(!m)throw Error("Unexpected state: "+raw);
 const v=m[1].split("|").slice(1).map(BigInt);if(v.length!==count)throw Error("Invalid field count");return v;
}
const status=await call("status");
if(status.node_info?.network!=="onyx-1"||status.sync_info?.catching_up!==false)throw Error("Wrong or unsynced chain");
if(await read(market+".MarketActor()")!=='("'+actor+'" string)')throw Error("Market actor mismatch");
const [balance,allowance,launch,accounting,pool,custody]=await Promise.all([
 read(grow+'.BalanceOf("'+deployer+'")').then(integer),
 read(grow+'.Allowance("'+deployer+'","'+actor+'")').then(integer),
 read(grow+".LaunchAt()").then(integer),
 read(grow+".VaultAccounting()").then(v=>fields(v,4)),
 read(market+".ConversionPoolState()").then(v=>fields(v,5)),
 read(market+".GrowCustodyState()").then(v=>fields(v,4))
]);
if(accounting[0]!==100000000000000n||pool[1]!==custody[0])throw Error("Unexpected supply or custody state");
const target=100000000n,needed=target-pool[1];
if(needed<0n)throw Error("Pool cap exceeded");
const state={height:status.sync_info.latest_block_height,unit:"microGROW (1 GROW = 1000000)",deployerBalance:balance,existingAllowance:allowance,launchAt:launch,totalSupply:accounting[0],released:accounting[1],premiumRevenue:accounting[2],vaultBalance:accounting[3],poolBalance:pool[1],target,needed,eligible:needed>0n&&balance>=needed,reason:needed===0n?"Pool already full":balance<needed?"Insufficient spendable GROW in deployer wallet":"Spendable GROW available; exact funding can be separately authorized"};
const report=JSON.stringify(state,(_,v)=>typeof v==="bigint"?v.toString():v,2);
console.log(report);
if(process.env.GITHUB_STEP_SUMMARY){
 const {appendFile}=await import("node:fs/promises");
 await appendFile(process.env.GITHUB_STEP_SUMMARY,"### Read-only funding preflight\n\n```json\n"+report+"\n```\nNo transactions or token release attempted.\n");
}
