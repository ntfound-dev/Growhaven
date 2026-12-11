import test from "node:test";
import assert from "node:assert/strict";
import {readReferral,readReferralRewards,inviteLink} from "../../../../app/chain/referral-v013.mjs";
import {getReferralView} from "../../../../app/chain/referral-view.mjs";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
import {WORLD_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {gameplayV015Allowed} from "../../../../app/chain/gameplay-v015.mjs";
import {v015SessionActionAllowed} from "../../../../app/chain/gameplay-session.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
test("candidate referral reads never fall back to the old realm",async()=>{
 const calls=[],rpc={queryRealm:async(...args)=>{calls.push(args);return args[1]==="ReferralProfile"?'("v1|1|GH-1|0|Registered|0" string)':args[1]==="ReferralHistory"?'("v1|0|0" string)':'("unclaimed" string)';}};
 const referral=await readReferral(account,{rpc,realm:WORLD_V015_REALM});
 await readReferralRewards(account,rpc,WORLD_V015_REALM);
 assert.equal(calls.length,3);assert.ok(calls.every(c=>c[0]===WORLD_V015_REALM));
 const model=getReferralView({realm:WORLD_V015_REALM,account,referral,base:"https://example.test/app/"});
 assert.equal(model.available,true);assert.equal(new URL(model.invite.link).searchParams.get("release"),"v015");
 assert.equal(new URL(inviteLink("GH-1","https://example.test/",WORLD_V013_REALM)).searchParams.has("release"),false);
 await assert.rejects(readReferral(account,{rpc,realm:"legacy"}));
});
test("referral qualification and cosmetics are manual only for claimed professions",()=>{
 for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
  const profession={role,state:"CLAIMED",claimed:true};
  for(const command of [{action:"QualifyReferral",args:[]},{action:"ClaimReferralCosmetic",args:["referral_banner"]}]){
   assert.equal(gameplayV015Allowed(profession,command),true);
   assert.equal(v015SessionActionAllowed(profession,command),false);
   assert.equal(gameplayV015Allowed({...profession,claimed:false},command),false);
  }
 }
});
