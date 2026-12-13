import test from "node:test";
import assert from "node:assert/strict";
import {professionGate} from "../../../../app/village/profession-gate.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
import {WORLD_V013_REALM as realm} from "../../../../app/chain/gno-rpc.mjs";
const scope={account:"owner",realm},profile=role=>({account:scope.account,inventory:{claimed:true,role},starter:{state:"CLAIMED",role}});
test("each verified profession points to the matching real gate and V013 estate",()=>{
 const layout=professionScene(true,true,null);
 for(const [role,id,href] of [["Farmer","farm","./play.html?mode=world-v013&workspace=starter"],["Rancher","ranch","./play.html?mode=world-v013&workspace=rancher"],["Chef","well","./village.html?realm=v013&estate=chef"],["Craftsman","workshop","./village.html?realm=v013&estate=craftsman"]]){
  const gate=professionGate({scope,data:profile(role)},"v013",{realm});
  assert.equal(gate.id,id);assert.equal(gate.href,href);assert.ok(layout.stations.some(s=>s.id===id));assert.ok(layout.map.some(s=>s.id===id));
 }
});
test("same-scope cached permanent role survives a read failure, but never another wallet or realm",()=>{
 const lastKnownProfile=profile("Rancher");
 assert.equal(professionGate({appearanceScope:scope,lastKnownProfile},"v013",{realm}).id,"ranch");
 assert.equal(professionGate({scope:{...scope,account:"other"},lastKnownProfile},"v013",{realm}).id,"farm");
 assert.equal(professionGate({scope:{...scope,realm:"other"},lastKnownProfile},"v013",{realm}).id,"farm");
 assert.equal(professionGate({scope,data:{...profile("Rancher"),starter:{state:"PENDING",role:"Rancher"}}},"v013",{realm}).id,"farm");
 assert.equal(professionGate({scope,data:profile("Farmer"),lastKnownProfile},"v013",{realm}).id,"farm");
 assert.equal(professionGate({scope,data:lastKnownProfile},"v013",{realm,estate:true}).href,"./village.html?realm=v013");
});
