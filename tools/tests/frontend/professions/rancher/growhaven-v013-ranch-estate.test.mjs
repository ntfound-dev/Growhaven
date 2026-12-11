import test from "node:test";
import assert from "node:assert/strict";
import {parseRanchCapacity,parseRanchAssets,unassignedColonies,ranchEstateOffers,readRanchEstate} from "../../../../../app/chain/ranch-estate-v013.mjs";
import {WORLD_V013_REALM} from "../../../../../app/chain/gno-rpc.mjs";
const raw=s=>"("+JSON.stringify(s)+" string)",owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const capacity=raw("v1|coopExpansion,1,3,3|barnExpansion,2,1,3|apiaryLand,2,4,6");
const animals=raw("v1|1,hen,0,0,0,0|2,hen,0,0,0,0|3,hen,0,0,0,0|4,cow,0,0,0,0|5,beeColony,0,0,0,0|6,beeColony,0,1,5,999");
test("capacity quote respects listed expansion and independent hive/colony counts",()=>{const c=parseRanchCapacity(capacity);assert.equal(c[1].reserved,true);assert.equal(c[2].nextCost,120);const offers=ranchEstateOffers({capacity:c,hives:4,colonies:2},1000);assert.equal(offers.find(x=>x.label==="Rooster").enabled,false);assert.equal(offers.find(x=>x.label==="Bull").enabled,true);assert.equal(offers.find(x=>x.label==="Beehive").enabled,true);assert.equal(offers.find(x=>x.command.args[0]==="barnExpansion").enabled,false);assert.throws(()=>parseRanchCapacity(raw("v1|coopExpansion,1,4,3|barnExpansion,1,0,3|apiaryLand,1,0,3")));});
test("assignment excludes listed and assigned colonies",()=>{const a=parseRanchAssets(animals);assert.deepEqual(unassignedColonies(a,[]).map(x=>x.id),[5]);assert.deepEqual(unassignedColonies(a,[{hive:1,colony:5}]),[]);assert.throws(()=>unassignedColonies(a,[{hive:1,colony:999}]));});
test("shop reads exact V013 realm and reconciles counts",async()=>{const r=await readRanchEstate(owner,{queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(arg,owner);return {RanchEstateCapacity:capacity,ApiaryState:raw("v1|0|0|0|10,5|11,0|12,0|13,0"),AssetPortfolio:animals}[method];}});assert.equal(r.hives,4);assert.equal(r.colonies,2);});

import {readLiveRanch} from "../../../../../app/professions/rancher/live-ranch.mjs";
import {worldCall} from "../../../../../app/chain/world-contract.mjs";
import {v012SessionActionAllowed} from "../../../../../app/chain/gameplay-session.mjs";
test("V013 trough capacity is species-specific and install/remove stay manual",async()=>{
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(arg,owner);return {LivestockWaterState:raw("v1|13|4|18"),BreedingState:raw("v1|0,0,0|0,0,0"),WorkshopInstallationState:raw("v1|true,18|false,12|false,2")}[method];}};
 const portfolio={claimed:true,assets:[]},scope={realm:WORLD_V013_REALM,account:owner};
 const hen=await readLiveRanch(scope,"hen",rpc,portfolio),cow=await readLiveRanch(scope,"cow",rpc,portfolio);
 assert.equal(hen.capacity,18);assert.equal(hen.trough.installed,true);assert.equal(cow.capacity,12);assert.equal(cow.trough.installed,false);
 for(const action of ["InstallWorkshopItem","RemoveWorkshopItem"]){assert.equal(v012SessionActionAllowed(action),false);assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action,args:["cowTrough"]}).messages[0].value.args,["cowTrough"]);}
});
