import test from "node:test";
import assert from "node:assert/strict";
import {createVillageSession} from "../../../../app/village/village-trade.mjs";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
const scope={realm:WORLD_V015_REALM,chainId:"onyx-1",account:"g1"+"a".repeat(38)};
function setup(role,estate){
 const sent=[];
 const data={height:10,snapshot:{claimed:true},inventory:{claimed:true,role},starter:{state:"CLAIMED",role},propertyId:1,profession:{state:"CLAIMED",role,claimed:true}};
 const api={resume:async()=>scope,recovery:()=>null,read:async()=>data,submit:async(s,c)=>{assert.equal(s,scope);sent.push(c);},enableGameplay:async(s,c,minutes)=>{assert.equal(s,scope);assert.equal(c,true);assert.equal(minutes,30);sent.push("session");}};
 return {sent,session:createVillageSession(api,null,{estate})};
}
test("candidate village uses claimed role for estate production",async()=>{
 for(const [role,estate,action] of [["Chef","chef","StartRecipe"],["Craftsman","craftsman","StartCraft"]]){
  const {session,sent}=setup(role,estate);await session.resume();const command={action,args:[0,"test"]};await session.submit(command);assert.deepEqual(sent,[command]);
  const visitor=setup("Farmer",estate);await visitor.session.resume();await assert.rejects(visitor.session.submit(command),/Claim your profession/);assert.deepEqual(visitor.sent,[]);
 }
});
test("candidate village delegates session administration to scoped adapter",async()=>{
 const {session,sent}=setup("Chef","chef");await session.resume();await assert.rejects(session.gameplayAdmin(true,false),/unavailable/);await session.gameplayAdmin(true,true,30);assert.deepEqual(sent,["session"]);
});

test("V015 refuses stale or missing post-receipt heights without replaying a write",async()=>{
 for(const height of [undefined,9,10]){
  let pending=null,reads=0,writes=0;
  const profile={inventory:{claimed:true,role:"Chef"},height:10};
  const api={resume:async()=>scope,recovery:()=>pending,read:async()=>({...profile,height:++reads===1?10:height}),submit:async()=>{writes++;pending={state:"hash",hash:"abc"};return {status:"pending",hash:"abc"};},receipt:async()=>{pending=null;return {status:"confirmed",height:10};}};
  const session=createVillageSession(api);await session.resume();await session.submit({action:"Recover",args:["rest"]});
  const receipt=await session.check();assert.equal(writes,1);
  if(height===10){assert.equal(session.state().data.height,10);assert.equal(receipt.refreshFailed,undefined);}
  else{assert.equal(session.state().data,null);assert.equal(receipt.refreshFailed,true);assert.equal(session.state().displayData.height,10);}
 }
});
