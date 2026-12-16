import test from "node:test";
import assert from "node:assert/strict";
import {parseSnapshot,createRpc,normalizeHash,createRpcRecovery} from "../../../../app/chain/gno-rpc.mjs";
import {createAdena,makeCall} from "../../../../app/chain/adena.mjs";
import {createGnoAdapter} from "../../../../app/chain/gno.mjs";
const account="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",realm="gno.land/r/growhaven/valley",hash=btoa("a".repeat(32));
const raw='("v1|20,5,0|145,false|0,false|0,false|0,false|0,false|0,false" string)';
const ok=data=>({code:0,status:"success",data});
const status={node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:"100"}};
const response=body=>({ok:true,json:async()=>body});
test("snapshot decoding distinguishes unclaimed from failed or malformed state",()=>{
 assert.deepEqual(parseSnapshot('("unclaimed" string)'),{claimed:false});
 assert.equal(parseSnapshot(raw).plots[0].ready,145);
 for(const s of ["unclaimed","",raw.replace("20,5,0","-1,5,0"),raw.replace("0,false","0,true"),raw.replace("20,5,0","1000000001,5,0")])assert.throws(()=>parseSnapshot(s));
});
test("RPC verifies network and checks nested ABCI error",async()=>{
 const rpc=createRpc(async url=>response({result:url.pathname==="/status"?status:{response:{ResponseBase:{Error:null,Data:btoa(raw)}}}}));
 assert.equal((await rpc.readFarm(realm,account)).coins,20);
 const fail=createRpc(async url=>response({result:url.pathname==="/status"?status:{response:{ResponseBase:{Error:{},Data:btoa(raw)}}}}));
 await assert.rejects(fail.readFarm(realm,account),/query failed/);
 await assert.rejects(createRpc(async()=>response({result:{...status,node_info:{network:"gnoland-1"}}})).status(),/Wrong/);
});
test("RPC pending, committed success and committed failure are distinct",async()=>{
 for(const [data,want] of [[{error:{code:-32603,message:"Could not find tx result"}},"pending"],[{result:{hash,height:"101",tx_result:{ResponseBase:{Error:null}}}},"confirmed"],[{result:{hash,height:"101",tx_result:{ResponseBase:{Error:{}}}}},"failed"]]){
  const rpc=createRpc(async url=>response(url.pathname==="/status"?{result:status}:data));
  assert.equal((await rpc.transaction(hash)).status,want);
 }
 assert.equal(normalizeHash("61".repeat(32)),hash);
});
test("wallet action targets only the specified realm with zero native transfer",async()=>{
 let request;
 const wallet=createAdena({AddEstablish:async()=>ok({}),GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:async (req,visible)=>{assert.equal(visible,false,"Adena auto-close result returns callback");request=req;assert.ok(Array.isArray(req?.messages),"Adena validateDoContractRequest requires top-level messages");assert.equal(Object.hasOwn(req,"tx"),false);return ok({hash})}});
 assert.equal(await wallet.connect(),account);
 assert.equal(await wallet.submit(account,realm,{action:"plant",plot:2}),hash);
 assert.deepEqual(request.messages[0].value,{caller:account,send:"",pkg_path:realm,func:"Plant",args:["2"]});
 assert.throws(()=>makeCall(account,realm,{action:"mint"}));
 await assert.rejects(createAdena({GetAccount:async()=>ok({chainId:"gnoland-1",address:account})}).account(),/Switch/);
});
test("configured adapter does not report confirmation from wallet submission",async()=>{
 const adapter=createGnoAdapter({realm,rpc:{status:async()=>status,readFarm:async()=>parseSnapshot(raw),transaction:async()=>({hash,status:"confirmed",height:101})},wallet:{connect:async()=>account,submit:async()=>hash}});
 const scope=await adapter.connect();
 assert.equal((await adapter.submit(scope,{action:"claim"})).status,"pending");
 assert.equal((await adapter.getTransaction(scope,hash)).status,"confirmed");
 await assert.rejects(adapter.getTransaction({...scope,account:"other"},hash),/scope changed/);
});

test("already-connected response still requires verified account and chain",async()=>{
 const provider={AddEstablish:async()=>({status:"failure",code:4001,type:"ALREADY_CONNECTED"}),GetAccount:async()=>ok({address:account,chainId:"onyx-1"})};
 assert.equal(await createAdena(provider).connect(),account);
 provider.GetAccount=async()=>ok({address:account,chainId:"wrong"});
 await assert.rejects(createAdena(provider).connect(),/Switch/);
});
test("connection and account reads time out without signing or auto retry",async()=>{
 let calls=0;
 const never=()=>new Promise(()=>{});
 await assert.rejects(createAdena({AddEstablish:()=>{calls++;return never();}},{connectTimeout:5}).connect(),/did not return/);
 assert.equal(calls,1);
 await assert.rejects(createAdena({GetAccount:never},{accountTimeout:5}).accountInfo(),/timed out/);
 await assert.rejects(createAdena({AddEstablish:async()=>({status:"failure",code:2000,type:"WALLET_LOCKED"})}).connect(),/Unlock Adena/);
});

test("Adena reports actual structured errors instead of an opaque generic failure",async()=>{const provider={GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:async()=>({status:"failure",code:1002,type:"INVALID_FORMAT",message:"Invalid transaction format"})};await assert.rejects(createAdena(provider).submit(account,realm,{action:"claim"}),/INVALID_FORMAT \/ 1002.*Invalid transaction format/);provider.DoContract=async()=>({status:"failure",code:9000,type:"UNEXPECTED_ERROR",message:"RPC unavailable"});await assert.rejects(createAdena(provider).submit(account,realm,{action:"claim"}),/UNEXPECTED_ERROR \/ 9000.*RPC unavailable/);});

import {worldCall} from "../../../../app/chain/world-contract.mjs";
import {WORLD_FULL_REALM} from "../../../../app/chain/gno-rpc.mjs";
test("World Full claim and gameplay use Adena TransactionParams directly",async()=>{let requests=0;const provider={GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:async params=>{requests++;if(!Array.isArray(params?.messages))return {status:"failure",code:1002,type:"INVALID_FORMAT"};assert.equal(params.messages.length,1);const msg=params.messages[0];assert.equal(msg.type,"/vm.m_call");assert.equal(msg.value.caller,account);assert.equal(msg.value.pkg_path,WORLD_FULL_REALM);assert.equal(msg.value.send,"");assert.ok(Array.isArray(msg.value.args));return ok({hash});}};const wallet=createAdena(provider,{callBuilder:worldCall});for(const command of [{action:"Claim",args:[]},{action:"Plant",args:[6]},{action:"BuyCow",args:[]},{action:"CreateBarter",args:["bread","wood",1,2,3600]}])assert.equal(await wallet.submit(account,WORLD_FULL_REALM,command),hash);assert.equal(requests,4);});

test("Adena submission timeout never sends a second transaction",async()=>{let writes=0;const provider={GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:()=>{writes++;return new Promise(()=>{});}};await assert.rejects(createAdena(provider,{submitTimeout:5}).submit(account,realm,{action:"claim"}),/may already have been sent/);assert.equal(writes,1);});

test("Adena correlates a request with its signed memo and accepts the documented hash variants",async()=>{
 const memo="GH:"+"a".repeat(32);
 const wallet=createAdena({GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:async req=>{assert.equal(req.memo,memo);return ok({txHash:hash});}});
 assert.equal(await wallet.submit(account,realm,{action:"plant",plot:0},{memo}),hash);
});

test("Village connect reuses verified Adena authorization without a new popup",async()=>{
 let popups=0;const provider={GetAccount:async()=>ok({chainId:"onyx-1",address:account}),AddEstablish:async()=>{popups++;return ok({});}};
 const wallet=createAdena(provider,{preferExisting:true});assert.equal(await wallet.connect(),account);assert.equal(popups,0);
 let reads=0;provider.GetAccount=async()=>++reads===1?{status:"failure",code:1000,type:"NOT_CONNECTED"}:ok({chainId:"onyx-1",address:account});assert.equal(await wallet.connect(),account);assert.equal(popups,1);
});

test("Full wallet permission propagation retries only the account read, never approval or signing",async()=>{
 let reads=0,popups=0,writes=0;
 const provider={GetAccount:async()=>++reads<3?{status:"failure",code:1000,type:"NOT_CONNECTED"}:ok({address:account,chainId:"onyx-1"}),AddEstablish:async()=>{popups++;return ok({});},DoContract:async()=>{writes++;return ok({hash});}};
 assert.equal(await createAdena(provider,{preferExisting:true,postConnectRetryMs:0}).connect(),account);
 assert.equal(popups,1);assert.equal(reads,3);assert.equal(writes,0);
});
test("A rejected permission does not retry approval",async()=>{
 let popups=0;
 const provider={GetAccount:async()=>({status:"failure",code:1000,type:"NOT_CONNECTED"}),AddEstablish:async()=>{popups++;return {status:"failure",code:1000,type:"CONNECTION_REJECTED"};}};
 await assert.rejects(createAdena(provider,{preferExisting:true}).connect(),/declined/);
 assert.equal(popups,1);
});

// Real injected API signature: SwitchNetwork(chainId), AddEstablish(name, chainId).
test("wrong network is read-only on resume and submit; explicit connect requests one switch",async()=>{
 let chainId="dev",switches=0,approvals=0,writes=0,reads=0;
 const provider={GetNetwork:async()=>ok({chainId}),GetAccount:async()=>{reads++;return ok({chainId,address:account});},SwitchNetwork:async target=>{switches++;assert.equal(target,"onyx-1");chainId=target;return ok({});},AddEstablish:async(name,target)=>{approvals++;assert.equal(name,"Growhaven");assert.equal(target,"onyx-1");return ok({});},DoContract:async()=>{writes++;return ok({hash});}};
 const wallet=createAdena(provider,{preferExisting:true});await assert.rejects(wallet.account(),{walletType:"WRONG_NETWORK"});await assert.rejects(wallet.submit(account,realm,{action:"claim"}),{walletType:"WRONG_NETWORK"});assert.equal(switches,0);assert.equal(approvals,0);assert.equal(writes,0);assert.equal(reads,0);
 assert.equal(await wallet.connect(),account);assert.equal(switches,1);assert.equal(approvals,1);assert.equal(writes,0);assert.ok(reads>=2);
 assert.equal(await wallet.account(),account);assert.equal(switches,1);
});
test("network switch rejection, missing network and session restriction never authorize or sign",async()=>{
 for(const [type,expected] of [["SWITCH_NETWORK_REJECTED","SWITCH_NETWORK_REJECTED"],["UNADDED_NETWORK","UNADDED_NETWORK"],["UNSUPPORTED_TYPE","NETWORK_SWITCH_UNAVAILABLE"]]){
  let switches=0,approvals=0,writes=0;const wallet=createAdena({GetNetwork:async()=>ok({chainId:"dev"}),GetAccount:async()=>ok({chainId:"dev",address:account}),SwitchNetwork:async()=>{switches++;return {status:"failure",code:4001,type};},AddEstablish:async()=>{approvals++;return ok({});},DoContract:async()=>{writes++;return ok({hash});}},{preferExisting:true});
  await assert.rejects(wallet.connect(),{walletType:expected});assert.equal(switches,1);assert.equal(approvals,0);assert.equal(writes,0);
 }
});
test("switch acknowledgement without a changed network is not accepted",async()=>{let switches=0,approvals=0;const wallet=createAdena({GetNetwork:async()=>ok({chainId:"dev"}),GetAccount:async()=>ok({chainId:"dev",address:account}),SwitchNetwork:async()=>{switches++;return ok({});},AddEstablish:async()=>{approvals++;return ok({});}},{preferExisting:true});await assert.rejects(wallet.connect(),{walletType:"WRONG_NETWORK"});assert.equal(switches,1);assert.equal(approvals,0);});
test("network switch timeout does not retry or open a second approval",async()=>{let switches=0,approvals=0;const wallet=createAdena({GetNetwork:async()=>ok({chainId:"dev"}),GetAccount:async()=>ok({chainId:"dev",address:account}),SwitchNetwork:()=>{switches++;return new Promise(()=>{});},AddEstablish:async()=>{approvals++;return ok({});}},{preferExisting:true,connectTimeout:5});await assert.rejects(wallet.connect(),/network switch timed out/);assert.equal(switches,1);assert.equal(approvals,0);});

test("RPC recovery coalesces concurrent status reads and stops after its retry budget",async()=>{
 let now=0,calls=0,available=false;const timers=new Map();let id=0;
 const recovery=createRpcRecovery({clock:()=>now,delays:[1,3],cooldown:30,setTimer:(fn,ms)=>{const key=++id;timers.set(key,{fn,ms});return key;},clearTimer:key=>timers.delete(key)});
 const check=async()=>{calls++;if(!available)throw Error("DNS failure");return {chainId:"onyx-1",height:100};};
 const first=recovery.status(check),second=recovery.status(check);assert.equal(first,second);
 await assert.rejects(first,/DNS failure/);assert.equal(calls,1);assert.equal(timers.size,1);
 await assert.rejects(recovery.status(check),/unavailable/);assert.equal(calls,1);
 for(let i=0;i<2;i++){const [key,next]=timers.entries().next().value;timers.delete(key);now+=next.ms;await next.fn();}
 assert.equal(calls,3);assert.equal(timers.size,0);assert.equal(recovery.state(),"unavailable");
 await assert.rejects(recovery.status(check),/unavailable/);assert.equal(calls,3);
 now+=30;available=true;assert.equal((await recovery.status(check)).height,100);
 assert.equal(recovery.state(),"connected");assert.equal(recovery.needsCheck(),false);assert.equal(timers.size,0);
});
test("RPC transport failures share a single scheduled read-only recovery",async()=>{
 let calls=0,timer;const recovery=createRpcRecovery({setTimer:fn=>{assert.equal(timer,undefined);timer=fn;return 1;},clearTimer:()=>{}});
 const check=async()=>{calls++;return {chainId:"onyx-1",height:101};};
 recovery.failed(check);recovery.failed(check);assert.equal(recovery.needsCheck(),true);assert.equal(calls,0);
 await assert.rejects(recovery.status(check),/unavailable/);await timer();
 assert.equal(calls,1);assert.equal(recovery.state(),"connected");assert.equal(recovery.needsCheck(),false);
});

test("RPC timeout reports the failing read separately from wallet and contract errors",async()=>{
 const rpc=createRpc(async()=>{throw new DOMException("signal timed out","TimeoutError");});
 await assert.rejects(rpc.status(),error=>error.code==="RPC_READ_FAILED"&&error.rpcMethod==="status"&&/signal timed out/.test(error.message));
});


test("native adapter preserves structured nested Adena error details without retrying",async()=>{
 let writes=0;
 const provider={GetAccount:async()=>ok({chainId:"onyx-1",address:account}),DoContract:async()=>{writes++;return {status:"failure",code:9000,type:"UNEXPECTED_ERROR",data:{error:{message:"RPC unavailable"}}};}};
 await assert.rejects(createAdena(provider).submit(account,realm,{action:"claim"}),error=>error.walletType==="UNEXPECTED_ERROR"&&/RPC unavailable/.test(error.message));
 assert.equal(writes,1);
});
