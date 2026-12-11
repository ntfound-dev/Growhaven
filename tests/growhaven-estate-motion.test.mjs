import test from "node:test";
import assert from "node:assert/strict";
import {estateDefinition,estateHomeRoom} from "../app/world/profession-estates.mjs";
import {homeInteractionPoints,homeRecoveryMotion,homePose,homeMotionDuration} from "../app/world/estate-home-motion.mjs";
import {cityRoom} from "../app/village/village-layout.mjs";
import {cafeInteractions,cafeConfirmedMotion} from "../app/chef/cafe-interactions.mjs";
import {workshopInteractions,workshopMotion} from "../app/craftsman/workshop-scene.mjs";
test("old production animation points follow each relocated estate",()=>{const cafe=cityRoom(estateDefinition("chef").stations[0]),workshop=cityRoom(estateDefinition("craftsman").stations[0]);assert.ok(cafeInteractions(cafe).some(p=>p.id==="stove0"&&p.x<cafe.x));assert.equal(cafeConfirmedMotion({action:"StartRecipe",args:[0,"bread"]}),"bake");assert.ok(workshopInteractions(workshop).some(p=>p.id==="workshop-saw"));assert.equal(workshopMotion({action:"StartCraft",args:[0,"fence"]}).kind,"saw");});
test("home recovery chooses collision-checked furniture and restores stand coordinates",()=>{for(const id of ["chef","craftsman"]){const h=estateHomeRoom(estateDefinition(id).stations.find(s=>s.home)),points=homeInteractionPoints(h),start={x:h.x,z:h.z};const sleep=homeRecoveryMotion({action:"Recover",args:["sleep"]},points,start,h,()=>true);assert.equal(sleep.target.kind,"home-sleep");const p=homePose({...sleep.target,fromX:start.x,fromZ:start.z},600,false);assert.equal(p.x,sleep.target.bedX);assert.equal(p.bodyX,-Math.PI/2);assert.equal(homeMotionDuration("home-sleep"),5000);assert.equal(homeRecoveryMotion({action:"Recover",args:["rest"]},points,start,h,()=>false),null);assert.equal(homeRecoveryMotion({action:"BuySupply",args:[]},points,start,h,()=>true),null);}});
