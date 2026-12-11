import test from "node:test";
import assert from "node:assert/strict";
import {candidateSceneReady,createCandidateSceneAdapter} from "../../../../app/chain/scene-entry-v015.mjs";
const worldActor="g1"+"a".repeat(38);
const proof={world:"live",market:"live",marketInitialized:true,worldActor};
test("candidate scene never opens an unverified or legacy wallet",()=>{
 assert.equal(candidateSceneReady(),false);
 let calls=0;
 const makeAdapter=()=>{calls++;};
 for(const p of [null,{...proof,world:"inert"},{...proof,worldActor:null},{...proof,marketInitialized:false}]){
  assert.throws(()=>createCandidateSceneAdapter({proof:p,makeAdapter}),/not yet verified/);
 }
 assert.equal(calls,0);
});
test("candidate factory forwards only reviewed actor and readiness and gates delegated signing",async()=>{
 const opts=createCandidateSceneAdapter({proof,makeAdapter:o=>o});
 assert.equal(opts.verifiedWorldActor,worldActor);
 assert.equal(await opts.readiness(),proof);
 assert.equal(opts.gameplayFactory,null);
 const enabled=createCandidateSceneAdapter({proof:{...proof,sessionPolicyVerified:true},makeAdapter:o=>o});
 assert.equal(typeof enabled.gameplayFactory,"function");
});
