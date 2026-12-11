import test from "node:test";
import assert from "node:assert/strict";
import {lastKnownState} from "../../../../app/chain/last-known-state.mjs";
import {GNO_CHAIN_ID,WORLD_V013_REALM,WORLD_V012_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {createVillageSession} from "../../../../app/chain/village-session.mjs";

const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const other="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const scope={account,chainId:GNO_CHAIN_ID,realm:WORLD_V013_REALM};
const character={owner:account,username:"Kiwkiw",gender:"female",id:2};
const memory=()=>{const entries=new Map();return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};};
test("cached appearance is isolated by account, realm and chain",()=>{
 const storage=memory(),cache=lastKnownState(storage);
 assert.equal(cache.save(scope,"character",character),true);
 assert.deepEqual(lastKnownState(storage).read(scope,"character").value,character);
 for(const changed of [{account:other},{realm:WORLD_V012_REALM},{chainId:"other"}])assert.equal(cache.read({...scope,...changed},"character"),null);
 assert.equal(cache.save(scope,"character",{...character,owner:other}),false);
 assert.equal(cache.read(scope,"character").value.gender,"female");
});
test("profile snapshots never roll back to a lower height",()=>{
 const cache=lastKnownState(memory());
 const profile={account,height:10,character,snapshot:{claimed:true},inventory:{claimed:true,coins:20}};
 assert.equal(cache.save(scope,"profile",profile),true);
 assert.equal(cache.save(scope,"profile",{...profile,height:9}),false);
 assert.equal(cache.read(scope,"profile").value.height,10);
 assert.equal(cache.save(scope,"profile",{...profile,inventory:{claimed:false}}),false);
});
test("blocked storage cannot break gameplay",()=>{
 const storage={getItem(){throw Error("blocked");},setItem(){throw Error("blocked");}};
 const cache=lastKnownState(storage);
 assert.equal(cache.read(scope,"character"),null);
 assert.equal(cache.save(scope,"character",character),false);
});
test("RPC failure restores only display identity without enabling writes",async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
 const storage=memory();
 Object.defineProperty(globalThis,"localStorage",{value:storage,configurable:true});
 try{
  lastKnownState(storage).save(scope,"character",character);
  let writes=0;
  const api={resume:async()=>{throw Error("offline");},identityScope:()=>scope,walletIdentity:()=>({state:"connected",account}),submit:async()=>{writes++;}};
  const s=createVillageSession(api,{character:async()=>{throw Error("offline");}});
  await assert.rejects(s.resume(),/offline/);
  assert.equal(s.state().character.gender,"female");
  assert.equal(s.state().stale,true);
  assert.equal(s.state().data,null);
  await assert.rejects(s.submit({action:"Recover",args:["rest"]}));
  assert.equal(writes,0);
 }finally{if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor);else delete globalThis.localStorage;}
});
