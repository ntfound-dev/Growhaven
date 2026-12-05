import test from "node:test";
import assert from "node:assert/strict";
import {createWorldWallet,createWorldSceneSession} from "../gno3d/chain/world-wallet.mjs";
import {WORLD_REALM} from "../gno3d/chain/gno-rpc.mjs";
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

import {WORLD_FULL_REALM} from "../gno3d/chain/gno-rpc.mjs";
test("Full retains last verified display while pending, never authorizes another write",async()=>{let record=null,writes=0;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins:20}}),submit:async()=>{writes++;record={state:"hash",hash};return {hash,status:"pending"};},receipt:async()=>({status:"pending",hash})};const session=createWorldSceneSession(api);await session.resume();await session.submit("plant",0);assert.equal(session.state().snapshot,null);assert.equal(session.state().displayProfile.snapshot.coins,20);await assert.rejects(session.submit("plant",1),/Refresh/);assert.equal(writes,1);});

test("Full pending view refresh reads verified data without unlocking the unresolved request",async()=>{let record=null,coins=20;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins}}),submit:async()=>{record={state:"request"};throw Error("callback missing");}};const s=createWorldSceneSession(api);await s.resume();await assert.rejects(s.submit("plant",0));coins=18;await s.refreshPendingView();assert.equal(s.state().displayProfile.snapshot.coins,18);assert.equal(s.state().snapshot,null);assert.equal(s.state().pending.state,"request");await assert.rejects(s.submit("plant",1));});


test("Full reads committed display while Adena callback is still outstanding without unlocking writes",async()=>{let record=null,coins=20,finish;const scope={realm:WORLD_FULL_REALM,account,chainId:"onyx-1"};const api={resume:async()=>scope,recovery:()=>record,profile:async()=>({snapshot:{claimed:true,coins}}),submit:async()=>{record={state:"request"};return new Promise(resolve=>{finish=()=>{record={state:"hash",hash};resolve({hash,status:"pending"});};});}};const s=createWorldSceneSession(api);await s.resume();const request=s.submit("plant",0);coins=18;await s.refreshPendingView();assert.equal(s.state().displayProfile.snapshot.coins,18);assert.equal(s.state().busy,true);await assert.rejects(s.submit("plant",1),/progress/);finish();await request;assert.equal(s.state().pending.hash,hash);assert.equal(s.state().displayProfile.snapshot.coins,18);});
