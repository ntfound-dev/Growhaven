import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V015_REALM} from "../../../../../app/chain/onboarding-v015.mjs";
import {readLiveRanch} from "../../../../../app/professions/rancher/live-ranch.mjs";
import {readRanchProduction} from "../../../../../app/chain/ranch-production-v013.mjs";
import {readColonySplit} from "../../../../../app/chain/colony-split-v013.mjs";
import {starterLandTitle} from "../../../../../app/professions/farmer/farmer-care.mjs";
const scope={realm:WORLD_V015_REALM,account:"g1"+"a".repeat(38)};
test("V015 ranch queries remain scoped to its own realm",async()=>{
 const calls=[],raw={LivestockWaterState:"v1|0|0|6",BreedingState:"v1|0,0,0|0,0,0",RanchFeedState:"v1|,0,0|hay,0|poultryFeed,0|cattleFeed,0",CompostState:"v1|0|0|0|0|0|0|0",ApiaryState:"v1|0|0|0",RanchEstateCapacity:"v1|coopExpansion,1,0,3|barnExpansion,1,0,3|apiaryLand,1,0,3"};
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V015_REALM);assert.equal(arg,scope.account);calls.push(method);if(!raw[method])throw Error("unavailable");return '("'+raw[method]+'" string)';}};
 for(const kind of ["hen","cow"]){const result=await readLiveRanch(scope,kind,rpc,{claimed:true,assets:[]});assert.equal(result.kind,kind);assert.equal(result.capacity,6);assert.equal(result.breeding.ready,0);}
 assert.deepEqual((await readLiveRanch(scope,"apiary",rpc)).slots,[]);
 assert.equal((await readRanchProduction(scope,rpc)).compost.fertilizer,0);
 assert.deepEqual(await readColonySplit(scope,[],[],0,rpc),{parents:[],hives:[]});
 assert.ok(calls.includes("BreedingState")&&calls.includes("RanchFeedState")&&calls.includes("ApiaryState"));
 await assert.rejects(readRanchProduction({...scope,realm:"invalid"},rpc));
});
test("V015 starter title has exactly one plot",()=>{
 assert.deepEqual(starterLandTitle({realm:WORLD_V015_REALM,starter:{state:"CLAIMED",role:"Farmer"},propertyId:1}),{id:1,plots:1});
});
