import test from "node:test";
import assert from "node:assert/strict";
import {parseSnapshot,createRpc,normalizeHash} from "../../../../app/chain/gno-rpc.mjs";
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
