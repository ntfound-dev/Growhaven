import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
import {isWorldRealm,isFullWorldRealm,isStarterWorldRealm} from "../../../../app/chain/gno-rpc.mjs";
import {isFullSceneRealm,isStarterSceneRealm,isModernSceneRealm} from "../../../../app/chain/scene-realm.mjs";
import {farmlandPlantable,farmlandPlotCount} from "../../../../app/professions/farmer/land-market.mjs";
import {canReadEquipment} from "../../../../app/chain/profession-equipment.mjs";
test("candidate scene compatibility never registers a legacy signing realm",()=>{
 for(const f of [isWorldRealm,isFullWorldRealm,isStarterWorldRealm])assert.equal(f(WORLD_V015_REALM),false);
 for(const f of [isFullSceneRealm,isStarterSceneRealm,isModernSceneRealm])assert.equal(f(WORLD_V015_REALM),true);
});
test("candidate uses canonical starter and expansion slots",()=>{
 const profile={realm:WORLD_V015_REALM,propertyId:1,starter:{state:"CLAIMED",role:"Farmer"},inventory:{claimed:true,role:"Farmer"},business:{primary:"Farmer",land:[{}]}};
 assert.equal(farmlandPlotCount(profile),1);assert.equal(farmlandPlantable(profile,0),true);assert.equal(farmlandPlantable(profile,1),false);
 profile.business.land.push({});assert.equal(farmlandPlotCount(profile),2);assert.equal(farmlandPlantable(profile,1),true);
 const scope={realm:WORLD_V015_REALM,account:"g1"+"a".repeat(38)};
 assert.equal(canReadEquipment(profile,scope,"Farmer"),true);assert.equal(canReadEquipment(profile,scope,"Chef"),false);
});
