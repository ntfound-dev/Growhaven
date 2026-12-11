import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V012_REALM} from "../../../../../app/chain/gno-rpc.mjs";
import {projectUnifiedFields,unifiedFieldBatch} from "../../../../../app/professions/farmer/unified-fields.mjs";
const empty=()=>({item:"",ready:0,watered:false,fertilized:false});
function fixture(land,stock={tomatoSeed:3}){
 const business={primary:"Farmer",land,landCrops:land,cropJobs:[],stock,irrigation:{water:3},capacity:48,used:0};
 const session={scope:{realm:WORLD_V012_REALM},snapshot:{claimed:true,seeds:3},profile:{business,inventory:{cornSeeds:3,fertilizer:3},starter:{state:"CLAIMED",role:"Farmer"},propertyId:1}};
 return {session,view:projectUnifiedFields(business)};
}
test("V0.1.2 named crop batch uses one native mask, including expansion index 23",()=>{
 const {session,view}=fixture(Array.from({length:24},empty));
 const b=unifiedFieldBatch(session,view,23,1000,"tomato");
 assert.equal(b.action,"PlantLandCropBatch");assert.deepEqual(b.ids,[21,22,23]);assert.deepEqual(b.args,["tomato",(1<<21)|(1<<22)|(1<<23)]);
 assert.equal(unifiedFieldBatch({...session,pending:{}},view,23,1000,"tomato"),null);
 assert.equal(unifiedFieldBatch({...session,profile:{...session.profile,propertyId:0}},view,23,1000,"tomato"),null);
});
test("Batch watering and fertilizer share land IDs and resource bounds",()=>{
 const land=Array.from({length:6},()=>({item:"tomato",ready:100,watered:false,fertilized:false}));
 const {session,view}=fixture(land);
 assert.equal(unifiedFieldBatch(session,view,0,1000,"tomato").action,"WaterBatch");
 const watered=land.map(p=>({...p,watered:true}));const f=fixture(watered);
 assert.equal(unifiedFieldBatch(f.session,f.view,0,1000,"tomato").action,"FertilizeWheatBatch");
 f.session.profile.inventory.fertilizer=1;assert.equal(unifiedFieldBatch(f.session,f.view,0,1000,"tomato"),null);
});
test("Harvest capacity accounts for mixed crops and fertilizer, excludes legacy jobs",()=>{
 const land=[{item:"tomato",ready:10,watered:true,fertilized:true},{item:"wheat",ready:10,watered:true,fertilized:false},...Array.from({length:4},empty)];
 const {session,view}=fixture(land);
 session.profile.business.used=42;assert.equal(unifiedFieldBatch(session,view,0,11000).action,"HarvestBatch");
 session.profile.business.used=43;assert.equal(unifiedFieldBatch(session,view,0,11000),null);
});
