import test from "node:test";
import assert from "node:assert/strict";
import {gameplayV015Allowed,gameplayV015Call} from "../../../../app/chain/gameplay-v015.mjs";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
import {collectProduction} from "../../../../app/chain/production-v012-catalog.mjs";
import {v015SessionActionAllowed} from "../../../../app/chain/gameplay-session.mjs";
const account="g1"+"a".repeat(38),readiness={world:"live",market:"live",marketInitialized:true};
const p=role=>({role,state:"CLAIMED",claimed:true});
const cmd=(action,args)=>({action,args});
test("V015 fence output belongs to Craftsman; install and removal belong to Farmer",()=>{
 const c=collectProduction("Craftsman","fence",0,WORLD_V015_REALM);
 assert.deepEqual(c,cmd("FinishFenceNFT",[0]));
 assert.equal(gameplayV015Allowed(p("Craftsman"),c),true);
 assert.equal(gameplayV015Allowed(p("Farmer"),c),false);
 assert.equal(gameplayV015Allowed(p("Craftsman"),cmd("InstallFenceNFT",[1,0])),false);
 assert.equal(gameplayV015Allowed(p("Farmer"),cmd("InstallFenceNFT",[1,0])),true);
 assert.equal(gameplayV015Call({account,profession:p("Craftsman"),command:c,readiness}).messages[0].value.pkg_path,WORLD_V015_REALM);
});
test("V015 facility and installation permissions match owning profession",()=>{
 for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
  for(const item of ["cafeTable","henTrough","cowTrough"]){
   for(const action of ["InstallWorkshopItem","RemoveWorkshopItem"]){
    const command=cmd(action,[item]),allowed=role===(item==="cafeTable"?"Chef":"Rancher");
    assert.equal(gameplayV015Allowed(p(role),command),allowed);
    assert.equal(v015SessionActionAllowed(p(role),command),false);
    if(allowed)assert.equal(gameplayV015Call({account,profession:p(role),command,readiness}).messages[0].value.pkg_path,WORLD_V015_REALM);
   }
  }
  for(const target of ["Farmer","Rancher","Chef","Craftsman"]){
   const command=cmd("UpgradeFacility",[target]);
   assert.equal(gameplayV015Allowed(p(role),command),role===target);
   if(role===target)assert.equal(gameplayV015Call({account,profession:p(role),command,readiness}).messages[0].value.pkg_path,WORLD_V015_REALM);
  }
 }
});
