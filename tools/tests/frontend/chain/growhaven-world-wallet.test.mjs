import test from "node:test";
import assert from "node:assert/strict";
import {createWorldWallet,createWorldSceneSession} from "../../../../app/chain/world-wallet.mjs";
import {WORLD_REALM} from "../../../../app/chain/gno-rpc.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",hash="SPRRFxgU56lfUmUyVcszVvFHYKd5BDAx5B3zhgsVxw8=";
function setup(){
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let writes=0,claimed=false,result="pending",reject=false;
 const wallet={connect:async()=>account,account:async()=>account,submit:async(a,r,c)=>{assert.equal(a,account);assert.equal(r,WORLD_REALM);writes++;if(reject)throw Error("interrupted");return hash;}};
 const rpc={status:async()=>({height:1574173}),transaction:async()=>({hash,status:result,height:1574174})};
 const reader={profile:async()=>({snapshot:{claimed},inventory:{claimed},needs:claimed?{energy:100,satiety:100,hydration:100}:null}),village:async()=>({orders:[],assets:[],orderCount:0,nextOrder:0})};
 return {create:()=>createWorldWallet({rpc,wallet,storage,reader}),writes:()=>writes,finish:()=>{claimed=true;result="confirmed";},interrupt:()=>{reject=true;}};
}
test("World signing journal survives switching from 3D to actions",async()=>{
 const f=setup(),s=createWorldSceneSession(f.create());await s.resume();
 await s.submit("claim");assert.equal(s.state().snapshot,null);
 const a=f.create(),scope=await a.connect();assert.equal(a.recovery(scope).hash,hash);
 await assert.rejects(a.submit(scope,{action:"Claim",args:[]}),/Resolve/);
 f.finish();assert.equal((await a.receipt(scope,hash)).status,"confirmed");
 const again=createWorldSceneSession(f.create());await again.resume();assert.equal(again.state().snapshot.claimed,true);assert.equal(f.writes(),1);
});
test("World unknown request survives reload and requires manual review",async()=>{
 const f=setup(),s=createWorldSceneSession(f.create());await s.resume();f.interrupt();
 await assert.rejects(s.submit("claim"),/interrupted/);assert.equal(s.state().pending.state,"request");
 const a=f.create(),scope=await a.connect();assert.equal(a.recovery(scope).state,"request");
 await assert.rejects(a.submit(scope,{action:"Claim",args:[]}),/Resolve/);a.acknowledgeUnknown(scope);assert.equal(a.recovery(scope),null);assert.equal(f.writes(),1);
});
test("World validates scope and rejects unsupported calls before signing",async()=>{
 const f=setup(),a=f.create(),s=await a.connect();
 await assert.rejects(a.submit({...s,realm:s.realm.replace("/world","/valley")},{action:"Claim",args:[]}),/session changed/);
 await assert.rejects(a.submit(s,{action:"Mint",args:[]}));
 assert.equal(f.writes(),0);assert.equal(a.recovery(s),null);
});

import {WORLD_FULL_REALM} from "../../../../app/chain/gno-rpc.mjs";
test("Full retains last verified display while pending, never authorizes another write",async()=>{let record=null,writes=0;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins:20}}),submit:async()=>{writes++;record={state:"hash",hash};return {hash,status:"pending"};},receipt:async()=>({status:"pending",hash})};const session=createWorldSceneSession(api);await session.resume();await session.submit("plant",0);assert.equal(session.state().snapshot,null);assert.equal(session.state().displayProfile.snapshot.coins,20);await assert.rejects(session.submit("plant",1),/Refresh/);assert.equal(writes,1);});

test("Full pending view refresh reads verified data without unlocking the unresolved request",async()=>{let record=null,coins=20;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins}}),submit:async()=>{record={state:"request"};throw Error("callback missing");}};const s=createWorldSceneSession(api);await s.resume();await assert.rejects(s.submit("plant",0));coins=18;await s.refreshPendingView();assert.equal(s.state().displayProfile.snapshot.coins,18);assert.equal(s.state().snapshot,null);assert.equal(s.state().pending.state,"request");await assert.rejects(s.submit("plant",1));});


test("Full reads committed display while Adena callback is still outstanding without unlocking writes",async()=>{let record=null,coins=20,finish;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins}}),submit:async()=>{record={state:"request"};return new Promise(resolve=>{finish=()=>{record={state:"hash",hash};resolve({hash,status:"pending"});};});}};const s=createWorldSceneSession(api);await s.resume();const request=s.submit("plant",0);coins=18;await s.refreshPendingView();assert.equal(s.state().displayProfile.snapshot.coins,18);assert.equal(s.state().busy,true);await assert.rejects(s.submit("plant",1),/progress/);finish();await request;assert.equal(s.state().pending.hash,hash);assert.equal(s.state().displayProfile.snapshot.coins,18);});

import {gameplayGrant,verifyGameplayGrant,sessionActionAllowed,createGameplaySession} from "../../../../app/chain/gameplay-session.mjs";
test("Browser gameplay candidate narrows grants and refuses unapproved commands",async()=>{
 const master="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",address="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",key=Uint8Array.from([10,33,2,...Array(32).fill(1)]),wrapped={type_url:"/tm.PubKeySecp256k1",value:key};
 const msg=gameplayGrant(master,wrapped,2000,1000n).messages[0];
 assert.equal(msg.type,"/auth.m_create_session");assert.deepEqual(msg.value.allow_paths,["vm/exec:gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full"]);assert.equal(msg.value.spend_period,"0");assert.throws(()=>gameplayGrant(master,wrapped,2000,2000001n));
 const expected={master,address,publicKey:"key",expiresAt:2000,budget:1000n};
 const record={address,master_address:master,public_key:{"@type":"/tm.PubKeySecp256k1",value:"key"},expires_at:2000,spend_period:0,allow_paths:msg.value.allow_paths,spend_limit:"1000ugnot",spend_used:"100ugnot",account_number:"4",sequence:"0"};
 assert.deepEqual(verifyGameplayGrant(record,expected,1000),{accountNumber:"4",sequence:"0",remaining:900n});
 assert.deepEqual(verifyGameplayGrant({...record,spend_period:undefined},expected,1000),{accountNumber:"4",sequence:"0",remaining:900n});
 assert.throws(()=>verifyGameplayGrant({...record,allow_paths:["*"]},expected,1000));assert.throws(()=>verifyGameplayGrant(record,expected,2000));assert.throws(()=>verifyGameplayGrant({...record,spend_period:60},expected,1000));
 assert.ok(sessionActionAllowed("Plant"));assert.ok(sessionActionAllowed("FertilizeFarmerBatch"));assert.ok(!sessionActionAllowed("TransferAsset"));assert.ok(!sessionActionAllowed("BuyCow"));assert.ok(!sessionActionAllowed("ChangeProfession"));
 const api=createGameplaySession({sdk:{},adena:{}});await assert.rejects(api.enable(),/consent/);await assert.rejects(api.submit({action:"TransferAsset"}),/manual/);assert.equal(api.status().active,false);
});


import {gameplayFee,gameplaySimulationLimit} from "../../../../app/chain/gameplay-session.mjs";
test("Session gas estimates use bounded fee and remaining lifetime budget",()=>{
 assert.deepEqual(gameplayFee(100000n,{amount:1000,gas:100000,denom:"ugnot"},2000n),{gas_wanted:150000n,gas_fee:"1500ugnot"});
 assert.deepEqual(gameplayFee(100000n,null,1n),{gas_wanted:150000n,gas_fee:"1ugnot"});
 assert.throws(()=>gameplayFee(100000n,{amount:1000,gas:100000,denom:"ugnot"},1499n),/budget/);
 assert.throws(()=>gameplayFee(9000000n,null,200000n,10000000n),/limit/);
 assert.throws(()=>gameplayFee(100000n,{amount:1000,gas:100000,denom:"bad"},2000n),/price/);
});


test("Opt-in gameplay routes only allowed actions and journals hash before broadcast",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let active=false,delegated=0,manual=0,pendingHash=null;
 const rpc={status:async()=>({height:1}),transaction:async()=>({hash,status:"confirmed",height:2})};
 const wallet={account:async()=>account,submit:async()=>{manual++;return hash;}};
 const reader={profile:async()=>({snapshot:{claimed:true}})};
 const gameplay={status:()=>({active,pendingHash,unresolved:!!pendingHash}),enable:async(o)=>{assert.equal(o.expectedMaster,account);assert.equal(o.minutes,60);assert.equal(o.budgetUgnot,500000n);o.beforeApproval();o.onHash(hash);active=true;return {hash};},submit:async(command,o)=>{assert.equal(command.action,"Plant");o.beforeBroadcast(hash);assert.ok([...m.values()].some(v=>v.includes(hash)));delegated++;pendingHash=hash;return {hash};},settle:r=>{assert.equal(r.hash,hash);pendingHash=null;}};
 const api=createWorldWallet({realm:WORLD_FULL_REALM,rpc,wallet,reader,storage,gameplayFactory:async()=>gameplay});
 const scope=await api.resume();assert.equal(api.sessionStatus().available,true);await assert.rejects(api.enableGameplay(scope,true,61),/supported auto-sign duration/);await api.enableGameplay(scope,true,60);
 await api.submit(scope,{action:"Plant",args:[0]});assert.equal(delegated,1);assert.equal(api.recovery(scope).hash,hash);
 await assert.rejects(api.submit(scope,{action:"Plant",args:[1]}),/Resolve/);await api.receipt(scope,hash);
 await api.submit(scope,{action:"BuySeed",args:[]});assert.equal(manual,1);
});


import {matchesFarmMemo,waitForWalletHash} from "../../../../app/chain/receipt-recovery.mjs";
test("A unique committed request can recover before the wallet callback without a second write",async()=>{
 const enc=new TextEncoder(),field=(tag,bytes)=>{assert.ok(bytes.length<128);return [(tag<<3)|2,bytes.length,...bytes];},string=(tag,s)=>field(tag,enc.encode(s));
 const memo="GH:"+"a".repeat(32),message={type:"/vm.m_call",value:{caller:account,send:"",pkg_path:WORLD_FULL_REALM,func:"PlantBatch",args:["3"]}};
 const body=Uint8Array.from([...string(1,account),...string(4,WORLD_FULL_REALM),...string(5,"PlantBatch"),...string(6,"3")]);
 // Any length can exceed 127 bytes; encode length using protobuf varint.
 const bytesField=(tag,b)=>{let n=b.length;const len=[];while(n>=128){len.push((n&127)|128);n>>=7;}len.push(n);return [(tag<<3)|2,...len,...b];};
 const any=Uint8Array.from([...string(1,"/vm.m_call"),...bytesField(2,body)]);
 const bytes=Uint8Array.from([...bytesField(1,any),...field(3,Uint8Array.of(1)),...string(4,memo)]);
 assert.equal(matchesFarmMemo(bytes,memo,message),true);
 assert.equal(matchesFarmMemo(bytes,"GH:"+"b".repeat(32),message),false);
 assert.equal(matchesFarmMemo(bytes,memo,{...message,value:{...message.value,args:["7"]}}),false);
 let scans=0;assert.equal(await waitForWalletHash(new Promise(()=>{}),async()=>++scans===2?hash:null,{interval:1}),hash);assert.equal(scans,2);
 assert.equal(await waitForWalletHash(Promise.resolve(hash),async()=>null,{interval:1}),hash);
});


test("Confirmed Full receipt unlocks with quick profile before deferred details and discards stale enrichment",async()=>{
 let record=null,coins=20,fullReads=0,quickReads=0,finishDetails;
 const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};
 const api={resume:async()=>scope,recovery:()=>record,profile:async()=>{fullReads++;if(fullReads===1)return {account,height:1,snapshot:{claimed:true,coins}};return new Promise(resolve=>{finishDetails=resolve;});},quickProfile:async(_,previous)=>{assert.equal(previous.account,account);quickReads++;return {account,height:2,snapshot:{claimed:true,coins},detailsPending:true};},submit:async()=>{record={state:"hash",hash};return {hash};},receipt:async()=>{record=null;return {hash,status:"confirmed",height:2};}};
 const s=createWorldSceneSession(api);await s.resume();await s.submit("plant",0);coins=19;assert.equal((await s.check()).status,"confirmed");
 assert.equal(s.state().snapshot.coins,19);assert.equal(s.state().busy,false);assert.equal(fullReads,1);assert.equal(quickReads,1);
 const details=s.refreshDetails();await s.submit("plant",1);finishDetails({account,height:3,snapshot:{claimed:true,coins:999}});assert.equal(await details,false);assert.equal(s.state().snapshot,null);assert.equal(s.state().pending.hash,hash);
});

test("World Full recovers exact persisted request after reload without another wallet write",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let writes=0,scans=0,originalMemo;
 const rpc={status:async()=>({height:10}),scanFarmRequest:async opts=>{scans++;assert.equal(opts.message.value.func,"Plant");assert.equal(opts.message.value.caller,account);assert.equal(opts.memo,originalMemo);return {hash:scans>1?hash:null,height:11};},transaction:async()=>({hash,height:11,status:"confirmed"})};
 const wallet={account:async()=>account,submit:async(a,r,c,o)=>{writes++;originalMemo=o.memo;throw Error("Callback lost");}};
 const create=()=>createWorldWallet({realm:WORLD_FULL_REALM,rpc,wallet,storage,reader:{realm:WORLD_FULL_REALM}});
 const first=create(),scope=await first.resume();await assert.rejects(first.submit(scope,{action:"Plant",args:[0]}),/Callback lost/);
 assert.equal(first.recovery(scope).correlation.memo,originalMemo);
 const second=create(),restored=await second.resume();for(let i=0;i<3&&second.recovery(restored).state==="request";i++)await second.recoverRequest(restored);
 assert.equal(second.recovery(restored).hash,hash);await second.receipt(restored,hash);assert.equal(second.recovery(restored),null);assert.equal(writes,1);
});


import {createAdena} from "../../../../app/chain/adena.mjs";
test("World preflight errors never create a pending journal, ambiguous rejection still does",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const ok=data=>({status:"success",code:0,data});let fail=false,writes=0;
 const provider={GetAccount:async()=>fail?{status:"failure",code:1,type:"WALLET_LOCKED"}:ok({chainId:"onyx-1",address:account}),DoContract:async()=>{writes++;return {status:"failure",code:1,type:"TRANSACTION_REJECTED"};}};
 const wallet=createAdena(provider,{callBuilder:()=>({messages:[{type:"/vm.m_call"}]})});
 const api=createWorldWallet({realm:WORLD_FULL_REALM,wallet,storage,rpc:{status:async()=>({height:10})},reader:{realm:WORLD_FULL_REALM}});
 const scope=await api.resume();fail=true;await assert.rejects(api.submit(scope,{action:"Plant",args:[0]}),/Unlock/);assert.equal(api.recovery(scope),null);assert.equal(writes,0);
 fail=false;await assert.rejects(api.submit(scope,{action:"Plant",args:[0]}),/TRANSACTION_REJECTED/);assert.equal(api.recovery(scope).state,"request");assert.equal(writes,1);
});

import {sessionApprovalError,sessionFeeRate,sessionAdminFee} from "../../../../app/chain/gameplay-session.mjs";
test("Only explicit structured CheckTx fee rejection unlocks a fresh session request",()=>{
 const result={status:"failure",type:"TRANSACTION_FAILED",data:{error:"Error: broadcast_tx_sync failed: /std.InsufficientFeeError"}};
 const error=sessionApprovalError(result);assert.equal(error.definitiveSessionFailure,true);assert.match(error.message,/Network fee/);
 assert.equal(sessionApprovalError({...result,data:{error:"RPC timeout"}}).definitiveSessionFailure,undefined);
 assert.equal(sessionApprovalError({message:"InsufficientFeeError"}).definitiveSessionFailure,undefined);
});
test("Explicit failed session authorization clears journal; unknown response stays locked",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let failure=true;
 const api=createWorldWallet({realm:WORLD_FULL_REALM,storage,rpc:{status:async()=>({height:1})},wallet:{account:async()=>account},reader:{realm:WORLD_FULL_REALM},gameplayFactory:async()=>({status:()=>({active:false}),enable:async o=>{o.beforeApproval();if(failure)throw sessionApprovalError({status:"failure",type:"TRANSACTION_FAILED",data:{error:"broadcast_tx_sync failed: /std.InsufficientFeeError"}});throw Error("callback timed out");}})});
 const scope=await api.resume();await assert.rejects(api.enableGameplay(scope,true),/Network fee/);assert.equal(api.recovery(scope),null);
 failure=false;await assert.rejects(api.enableGameplay(scope,true),/timed out/);assert.equal(api.recovery(scope).state,"request");await assert.rejects(api.enableGameplay(scope,true),/pending/);
});

 test("Session fee diagnostics never confuse the network rate with the grant budget",()=>{
 const error=sessionApprovalError({status:"failure",type:"TRANSACTION_FAILED",data:{error:"broadcast_tx_sync failed: /std.InsufficientFeeError"}});
 assert.match(error.message,/separate from the 0\.5 GNOT session limit/);
 assert.match(sessionFeeRate({amount:2,gas:1000,denom:"ugnot"}),/2 ugnot per 1000 gas/);
 for(const price of [null,{amount:0,gas:1000,denom:"ugnot"},{amount:1,gas:0,denom:"ugnot"},{amount:1,gas:1000,denom:"other"}])assert.equal(sessionFeeRate(price),"");
 assert.equal(sessionApprovalError({status:"failure",type:"TRANSACTION_REJECTED",data:{error:"InsufficientFeeError"}}).definitiveSessionFailure,undefined);
});


test("Session approval keeps Adena result visible and unresolved callback cannot resend",async()=>{
 const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
 const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"})};
 const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>({connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address})},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)})};
 let requests=0,started=0;
 const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async(req,visible)=>{requests++;assert.equal(visible,true);assert.equal(req.gasWanted,2000000);assert.equal(req.gasFee,2000);assert.equal(req.networkInfo.chainId,"onyx-1");assert.equal(req.messages[0].value.spend_limit,"500000ugnot");return new Promise(()=>{});}};
 const api=createGameplaySession({sdk,adena,approvalTimeout:10});
 await assert.rejects(api.enable({confirmed:true,expectedMaster:account,beforeApproval:()=>started++}),/did not return/);
 assert.equal(started,1);assert.equal(requests,1);assert.equal(api.status().unresolved,true);assert.equal(api.status().active,false);assert.equal(api.status().busy,false);
 await assert.rejects(api.enable({confirmed:true,expectedMaster:account}),/review/);assert.equal(requests,1);
});
test("Session preflight timeout cannot open a wallet request",async()=>{
 let writes=0;const api=createGameplaySession({networkTimeout:10,sdk:{GnoWallet:{},GnoJSONRPCProvider:{create:()=>new Promise(()=>{})},secp256k1PubKeyToAny:()=>{}},adena:{GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:()=>{writes++;}}});
 await assert.rejects(api.enable({confirmed:true,expectedMaster:account,beforeApproval:()=>{writes++;}}),/Onyx connection timed out/);assert.equal(writes,0);assert.equal(api.status().busy,false);assert.equal(api.status().unresolved,false);
});


test("Session admin fee follows Onyx rate, rounds up and fails closed above ceiling",()=>{
 assert.deepEqual(sessionAdminFee({amount:1,gas:1000,denom:"ugnot"}),{gasWanted:2000000,gasFee:2000});
 assert.deepEqual(sessionAdminFee({amount:1,gas:3000,denom:"ugnot"}),{gasWanted:2000000,gasFee:1000});
 assert.deepEqual(sessionAdminFee({amount:2,gas:3,denom:"ugnot"},1001n),{gasWanted:1202,gasFee:1000});
 for(const price of [null,{amount:1,gas:0,denom:"ugnot"},{amount:1,gas:1000,denom:"bad"}])assert.throws(()=>sessionAdminFee(price),/gas price/);
 assert.throws(()=>sessionAdminFee({amount:1,gas:1,denom:"ugnot"}),/ceiling/);
});
test("A lost approval callback recovers only the exact live grant and never resends",async()=>{
 const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";let requests=0,grant;
 const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"}),getSession:async(m,a)=>{assert.equal(m,account);assert.equal(a,address);return {address,master_address:account,public_key:{"@type":"/tm.PubKeySecp256k1",value:btoa(String.fromCharCode(...key))},expires_at:Number(grant.expires_at),spend_period:0,allow_paths:grant.allow_paths,spend_limit:grant.spend_limit,spend_used:"",account_number:"4",sequence:"0"};}};
 const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>({connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address})},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)})};
 const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async req=>{requests++;grant=req.messages[0].value;return new Promise(()=>{});}};
 const api=createGameplaySession({sdk,adena,approvalTimeout:10,now:()=>1000});
 const result=await api.enable({confirmed:true,expectedMaster:account});assert.equal(result.verifiedGrant,true);assert.equal(api.status().active,true);assert.equal(requests,1);
});
test("World wallet clears unknown journal only after verified live grant",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};let active=false;
 const api=createWorldWallet({realm:WORLD_FULL_REALM,storage,rpc:{status:async()=>({height:1})},wallet:{account:async()=>account},reader:{realm:WORLD_FULL_REALM},gameplayFactory:async()=>({status:()=>({active}),enable:async o=>{o.beforeApproval();active=true;return {verifiedGrant:true};}})});
 const scope=await api.resume();await api.enableGameplay(scope,true);assert.equal(api.recovery(scope),null);
});

test("On-chain grant resolves before the wallet callback deadline, with omitted lifetime period",async()=>{
 const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";let requests=0,grant;
 const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"}),getSession:async(m,a)=>{assert.equal(m,account);assert.equal(a,address);return {address,master_address:account,public_key:{"@type":"/tm.PubKeySecp256k1",value:btoa(String.fromCharCode(...key))},expires_at:Number(grant.expires_at),allow_paths:grant.allow_paths,spend_limit:grant.spend_limit,spend_used:"",account_number:"4",sequence:"0"};}};
 const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>({connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address})},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)})};
 const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async req=>{requests++;grant=req.messages[0].value;return new Promise(()=>{});}};
 const api=createGameplaySession({sdk,adena,approvalTimeout:60000,grantPollMs:5,now:()=>1000});
 const result=await api.enable({confirmed:true,expectedMaster:account});assert.equal(result.verifiedGrant,true);assert.equal(api.status().active,true);assert.equal(requests,1);
});


test("Gameplay simulation follows consensus and signs only measured affordable gas",()=>{
 assert.equal(gameplaySimulationLimit("250000000"),200000000n);
 assert.equal(gameplaySimulationLimit("50000000"),50000000n);
 assert.equal(gameplaySimulationLimit("-1"),200000000n);
 for(const bad of [undefined,"0","-2",50,"invalid"])assert.throws(()=>gameplaySimulationLimit(bad),/block gas/);
 const price={amount:1,gas:1000,denom:"ugnot"};
 assert.deepEqual(gameplayFee(30000000n,price,500000n,50000000n),{gas_wanted:39020000n,gas_fee:"39020ugnot"});
 assert.throws(()=>gameplayFee(30000000n,price,39019n,50000000n),/budget/);
 assert.throws(()=>gameplayFee(30000000n,price,500000n,35000000n),/limit/);
 assert.throws(()=>gameplayFee(180000000n,price,500000n),/limit/);
 assert.throws(()=>gameplayFee(30000000n,{amount:1,gas:100,denom:"ugnot"},500000n),/budget/);
});


test("Delegated planting above 10M gas simulates unsigned and broadcasts only the measured fee once",async()=>{
 const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";let grant,fail=true,signs=0,writes=0,journals=0;
 const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:"100"}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"}),getConsensusParams:async height=>{assert.equal(height,100);return {consensus_params:{Block:{MaxGas:"100000000"}}};},getSession:async()=>({address,master_address:account,public_key:{"@type":"/tm.PubKeySecp256k1",value:btoa(String.fromCharCode(...key))},expires_at:Number(grant.expires_at),allow_paths:grant.allow_paths,spend_limit:grant.spend_limit,spend_used:"",account_number:"4",sequence:"0"}),simulateTx:async tx=>{assert.equal(tx.fee.gas_wanted,100000000n);assert.equal(tx.signatures[0].session_addr,address);assert.equal(tx.signatures[0].signature.length,0);if(fail)throw Error("out of gas error");return {gas_used:30000000n};}};
 const signer={connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address,signTransaction:async(tx,_,opts)=>{signs++;assert.deepEqual(tx.fee,{gas_wanted:39020000n,gas_fee:"39020ugnot"});assert.deepEqual(opts,{accountNumber:"4",sequence:"0"});return {...tx,signatures:[{signature:Uint8Array.of(1)}]};},sendTransaction:async tx=>{writes++;assert.equal(journals,1);assert.equal(tx.signatures[0].session_addr,address);return {hash:btoa(String.fromCharCode(...new Uint8Array(32)))};}};
 const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>signer},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)}),MsgCall:{encode:()=>({finish:()=>Uint8Array.of(1)})},Tx:{encode:()=>({finish:()=>Uint8Array.of(1)})},TransactionEndpoint:{BROADCAST_TX_COMMIT:"commit"}};
 const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async req=>{grant=req.messages[0].value;return new Promise(()=>{});}};
 const api=createGameplaySession({sdk,adena,grantPollMs:5,approvalTimeout:1000,now:()=>1000,cryptoApi:{subtle:{digest:async()=>new Uint8Array(32).buffer}}});
 await api.enable({confirmed:true,expectedMaster:account});
 const opts={expectedMaster:account,beforeBroadcast:()=>journals++};
 await assert.rejects(api.submit({action:"Plant",args:[0]},opts),/No transaction was sent/);assert.equal(signs,0);assert.equal(writes,0);assert.equal(journals,0);assert.equal(api.status().active,true);
 fail=false;await api.submit({action:"Plant",args:[0]},opts);assert.equal(signs,1);assert.equal(writes,1);assert.equal(journals,1);assert.equal(api.status().unresolved,true);
 await assert.rejects(api.submit({action:"Plant",args:[0]},opts),/manual wallet/);assert.equal(writes,1);
});


test("Revocation reconciles exact removed session before missing wallet callback deadline",async()=>{
 const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";let grant,removed=false,height=100,revokes=0;
 const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:String(height)}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"}),getSession:async()=>({address,master_address:account,public_key:{"@type":"/tm.PubKeySecp256k1",value:btoa(String.fromCharCode(...key))},expires_at:Number(grant.expires_at),allow_paths:grant.allow_paths,spend_limit:grant.spend_limit,account_number:"4",sequence:"0"}),getSessions:async(m,h)=>{assert.equal(m,account);assert.equal(h,height);return removed?[]:[{address,master_address:account}];}};
 const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>({connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address})},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)})};
 const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async req=>{if(req.messages[0].type==="/auth.m_create_session")grant=req.messages[0].value;else{revokes++;assert.equal(req.gasFee,2000);removed=true;height++;}return new Promise(()=>{});}};
 const api=createGameplaySession({sdk,adena,grantPollMs:5,approvalTimeout:1000,now:()=>1000});
 await api.enable({confirmed:true,expectedMaster:account});
 const result=await api.end({expectedMaster:account});assert.equal(result.verifiedEnded,true);assert.equal(api.status().active,false);assert.equal(api.status().address,null);assert.equal(api.status().unresolved,false);assert.equal(revokes,1);
});
test("Revoke proof must not treat RPC errors, stale blocks or unrelated records as removal",async()=>{
 for(const mode of ["rpc-error","stale","present","invalid"]){
  const key=Uint8Array.of(2,...Array(32).fill(1)),address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";let grant,requested=false,height=100;
  const provider={getStatus:async()=>({node_info:{network:"onyx-1"},sync_info:{catching_up:false,latest_block_height:String(height)}}),getGasPrice:async()=>({amount:1,gas:1000,denom:"ugnot"}),getSession:async()=>({address,master_address:account,public_key:{"@type":"/tm.PubKeySecp256k1",value:btoa(String.fromCharCode(...key))},expires_at:Number(grant.expires_at),allow_paths:grant.allow_paths,spend_limit:grant.spend_limit,account_number:"4",sequence:"0"}),getSessions:async()=>{if(!requested||mode==="present")return [{address,master_address:account}];if(mode==="rpc-error")throw Error("RPC unavailable");if(mode==="invalid")return [{address:"invalid"}];return [];}};
  const sdk={GnoJSONRPCProvider:{create:async()=>provider},GnoWallet:{createRandom:async()=>({connect:()=>{},getSigner:()=>({getPublicKey:async()=>key}),getAddress:async()=>address})},secp256k1PubKeyToAny:()=>({type_url:"/tm.PubKeySecp256k1",value:Uint8Array.of(10,33,...key)})};
  const adena={GetAccount:async()=>({status:"success",code:0,data:{chainId:"onyx-1",address:account}}),DoContract:async req=>{if(req.messages[0].type==="/auth.m_create_session")grant=req.messages[0].value;else{requested=true;if(mode!=="stale")height++;}return new Promise(()=>{});}};
  const api=createGameplaySession({sdk,adena,grantPollMs:2,approvalTimeout:40,now:()=>1000});await api.enable({confirmed:true,expectedMaster:account});
  await assert.rejects(api.end({expectedMaster:account}),/did not return a revocation result/);assert.equal(api.status().active,false);assert.equal(api.status().unresolved,true);assert.equal(api.status().address,address);
 }
});
test("World wallet clears revoke journal after verified ended state",async()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};let active=true;
 const api=createWorldWallet({realm:WORLD_FULL_REALM,storage,rpc:{status:async()=>({height:1})},wallet:{account:async()=>account},reader:{realm:WORLD_FULL_REALM},gameplayFactory:async()=>({status:()=>({active,address:active?account:null,unresolved:false}),end:async o=>{o.beforeApproval();active=false;return {verifiedEnded:true};}})});
 const scope=await api.resume();await api.endGameplay(scope,true);assert.equal(api.recovery(scope),null);
});

import {farmerV01ActionAllowed,farmerV01Call} from "../../../../app/chain/farmer-v01-contract.mjs";
test("V0.1 Farmer unsigned session ABI is bounded and rejects the live old realms",()=>{
 const realm="gno.land/r/"+account+"/growhaven_v0_1";
 const make=(action,args)=>farmerV01Call(account,realm,{action,args});
 assert.deepEqual(make("PlantLandCrop",[23,"tomato"]).messages[0].value,{caller:account,send:"",pkg_path:realm,func:"PlantLandCrop",args:["23","tomato"]});
 assert.equal(make("HarvestBatch",[1<<23]).messages[0].value.args[0],String(1<<23));
 assert.throws(()=>make("PlantLandCrop",[24,"tomato"]));
 assert.throws(()=>make("PlantLandCropBatch",["corn",15]));
 assert.throws(()=>make("SprayCrop",["commercial",6]));
 assert.throws(()=>make("BuySupply",["fertilizer",1]));
 assert.throws(()=>make("TransferAsset",[1,account]));
 assert.throws(()=>farmerV01Call(account,WORLD_REALM,{action:"Harvest",args:[0]}));
 assert.throws(()=>farmerV01Call(account,"gno.land/r/"+account+"/world_full",{action:"Harvest",args:[0]}));
 assert.ok(farmerV01ActionAllowed("TreatCrop"));assert.ok(!farmerV01ActionAllowed("ExpandLand"));assert.ok(!farmerV01ActionAllowed("InstallIrrigation"));
});

import {rancherV01ActionAllowed,rancherV01Call} from "../../../../app/chain/rancher-v01-contract.mjs";
test("V0.1 Rancher session candidate bounds livestock and rejects payment or old realm calls",()=>{
 const realm="gno.land/r/"+account+"/growhaven_v0_1";
 const make=(action,args)=>rancherV01Call(account,realm,{action,args});
 assert.deepEqual(make("FeedLivestock",[12,"cattleFeed"]).messages[0].value,{caller:account,send:"",pkg_path:realm,func:"FeedLivestock",args:["12","cattleFeed"]});
 assert.deepEqual(make("StartCompost",[2,4]).messages[0].value.args,["2","4"]);
 assert.throws(()=>make("WaterLivestock",[0]));
 assert.throws(()=>make("FeedLivestock",[1,"unknown"]));
 assert.throws(()=>make("StartCompost",[4,3]));
 assert.deepEqual(make("FillLivestockWater",["hen",18]).messages[0].value.args,["hen","18"]);
 assert.throws(()=>make("FillLivestockWater",["hen",19]));
 assert.throws(()=>make("FillApiaryWater",[13]));
 assert.throws(()=>make("StartRanchFeed",["hay",4]));
 for(const action of ["BuyCow","BuyBeehive","StartLivestockBreeding","FinishLivestockBreeding","RenewQueen","SplitColony","TransferAsset","BuyListedAsset","RepairFarmTool","FeedAssetsBatch","FeedBatch"])assert.ok(!rancherV01ActionAllowed(action));
 assert.throws(()=>rancherV01Call(account,WORLD_FULL_REALM,{action:"CollectHoney",args:[1]}));
 assert.ok(rancherV01ActionAllowed("CollectAnimalManure"));
});

import {chefV01ActionAllowed,chefV01Call} from "../../../../app/chain/chef-v01-contract.mjs";
test("V0.1 Chef unsigned actions scope and bounds",()=>{
 const realm="gno.land/r/"+account+"/growhaven_v0_1";
 const make=(action,args)=>chefV01Call(account,realm,{action,args});
 assert.deepEqual(make("StartRecipe",[2,"coffeeDrink"]).messages[0].value.args,["2","coffeeDrink"]);
 assert.deepEqual(make("ServeCafeTicket",[12]).messages[0].value.args,["12"]);
 assert.throws(()=>make("StartRecipe",[6,"bread"]));
 assert.throws(()=>make("StartRecipeBatch",["bread",15]));
 assert.throws(()=>make("EatFood",["unknown"]));
 for(const action of ["BuyCafeMeal","DineAtCafe","SetCafeMenu","SetCafeOpen","QueueCafeNPC","ServeCafeNPC","UpgradeFacility","TransferAsset","RepairFarmTool"])assert.ok(!chefV01ActionAllowed(action));
 assert.throws(()=>chefV01Call(account,WORLD_FULL_REALM,{action:"FinishMeal",args:[0]}));
});

test("Candidate Craftsman session grant is exact realm scoped and rejects financial actions",async()=>{
 const realm=WORLD_FULL_REALM.replace(/world_full$/,"growhaven_v0_1");
 const wrapped={type_url:"/tm.PubKeySecp256k1",value:Uint8Array.from([10,33,2,...Array(32).fill(1)])};
 const master=account,address="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
 const msg=gameplayGrant(master,wrapped,2000,1000n,realm).messages[0];
 assert.deepEqual(msg.value.allow_paths,["vm/exec:"+realm]);
 const expected={master,address,publicKey:"key",expiresAt:2000,budget:1000n,realm};
 const record={address,master_address:master,public_key:{"@type":"/tm.PubKeySecp256k1",value:"key"},expires_at:2000,spend_period:0,allow_paths:msg.value.allow_paths,spend_limit:"1000ugnot",account_number:"4",sequence:"0"};
 assert.equal(verifyGameplayGrant(record,expected,1000).remaining,1000n);
 assert.throws(()=>verifyGameplayGrant({...record,allow_paths:["vm/exec:"+WORLD_FULL_REALM]},expected,1000));
 assert.throws(()=>gameplayGrant(master,wrapped,2000,1000n,WORLD_REALM));
 assert.throws(()=>gameplayGrant(master,wrapped,2000,1000n,realm+"/child"));
 const api=createGameplaySession({realm,candidateRole:"Craftsman",sdk:{},adena:{}});
 for(const action of ["BuyWorkshopRepair","CreateWorkshopOrder","TransferTool","AcceptOrder","DeliverOrder"])await assert.rejects(api.submit({action,args:[]}),/manual/);
 await assert.rejects(api.submit({action:"StartCraft",args:[0,"plank"]}),/scope/);
 assert.equal(api.status().active,false);
});

test("Candidate sessions use explicit profession policy and reject unrelated realm grants",async()=>{
 const realm=WORLD_FULL_REALM.replace(/world_full$/,"growhaven_v0_1");
 assert.throws(()=>createGameplaySession({realm,sdk:{},adena:{}}),/profession/);
 assert.throws(()=>createGameplaySession({realm,candidateRole:"__proto__",sdk:{},adena:{}}),/profession/);
 assert.throws(()=>createGameplaySession({realm:realm.replace(/growhaven_v0_1$/,"grow"),candidateRole:"Farmer",sdk:{},adena:{}}),/realm/);
 for(const [candidateRole,action,args,other] of [["Farmer","Plant",[0],"StartCraft"],["Rancher","FillLivestockWater",["hen",18],"Plant"],["Chef","StartRecipe",[0,"bread"],"WaterLivestock"],["Craftsman","StartCraft",[0,"plank"],"StartRecipe"]]){
  const api=createGameplaySession({realm,candidateRole,sdk:{},adena:{}});
  await assert.rejects(api.submit({action,args}),/scope/);
  await assert.rejects(api.submit({action:other,args:[]}),/manual/);
  await assert.rejects(api.submit({action:"BuyListedTool",args:[]}),/manual/);
 }
});

test("Adena identity remains distinct from failed World RPC verification",async()=>{
 let offline=true,connects=0;
 const storage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
 const api=createWorldWallet({wallet:{account:async()=>account,connect:async()=>{connects++;return account;}},rpc:{status:async()=>{if(offline)throw Error("network unavailable");return {height:1};}},storage,reader:{}});
 await assert.rejects(api.resume(),/network unavailable/);
 assert.deepEqual(api.walletIdentity(),{state:"connected",account});
 await assert.rejects(api.submit({realm:WORLD_REALM,account},{action:"Claim",args:[]}),/session changed/);
 offline=false;assert.equal((await api.resume()).account,account);assert.equal(connects,0);
});
