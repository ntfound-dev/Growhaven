import test from "node:test";
import assert from "node:assert/strict";
import {estateDefinition,estateHomeRoom} from "../../../../app/world/profession-estates.mjs";
import {homeInteractionPoints,homeRecoveryMotion,homePose,homeMotionDuration} from "../../../../app/world/estate-home-motion.mjs";
import {cityRoom} from "../../../../app/village/village-layout.mjs";
import {cafeInteractions,cafeConfirmedMotion,cafeProductionMotion} from "../../../../app/professions/chef/cafe-interactions.mjs";
import {chefWorkstation,chefRecipeStationLabel} from "../../../../app/professions/chef/chef-workstations.mjs";
import {chefNeedRows,chefSlotLabel} from "../../../../app/world/estate-production-ui.mjs";
import {workshopInteractions,workshopMotion} from "../../../../app/professions/craftsman/workshop-scene.mjs";
test("old production animation points follow each relocated estate",()=>{const cafe=cityRoom(estateDefinition("chef").stations[0]),workshop=cityRoom(estateDefinition("craftsman").stations[0]);assert.ok(cafeInteractions(cafe).some(p=>p.id==="stove0"&&p.x<cafe.x));assert.equal(cafeConfirmedMotion({action:"StartRecipe",args:[0,"bread"]}),"bake");assert.ok(workshopInteractions(workshop).some(p=>p.id==="workshop-saw"));assert.equal(workshopMotion({action:"StartCraft",args:[0,"fence"]}).kind,"saw");});
test("home recovery chooses collision-checked furniture and restores stand coordinates",()=>{for(const id of ["chef","craftsman"]){const h=estateHomeRoom(estateDefinition(id).stations.find(s=>s.home)),points=homeInteractionPoints(h),start={x:h.x,z:h.z};const sleep=homeRecoveryMotion({action:"Recover",args:["sleep"]},points,start,h,()=>true);assert.equal(sleep.target.kind,"home-sleep");const p=homePose({...sleep.target,fromX:start.x,fromZ:start.z},600,false);assert.equal(p.x,sleep.target.bedX);assert.equal(p.bodyX,-Math.PI/2);assert.equal(homeMotionDuration("home-sleep"),5000);assert.equal(homeRecoveryMotion({action:"Recover",args:["rest"]},points,start,h,()=>false),null);assert.equal(homeRecoveryMotion({action:"BuySupply",args:[]},points,start,h,()=>true),null);}});

test("Chef collection and service animations use the actual kitchen station",()=>{
 assert.deepEqual(cafeProductionMotion({action:"FinishMeal",args:[0]},[{item:"bread",ready:120}]),{kind:"collect",pointId:"oven",slot:0});
 assert.deepEqual(cafeProductionMotion({action:"FinishMeal",args:[1]},[{item:"bread",ready:120},{item:"gardenSalad",ready:130}]),{kind:"collect",pointId:"prep",slot:1});
 assert.deepEqual(cafeProductionMotion({action:"FinishMeal",args:[2]},[{item:"bread",ready:120},{item:"gardenSalad",ready:130},{item:"coffeeDrink",ready:140}]),{kind:"collect",pointId:"coffee",slot:2});
 assert.deepEqual(cafeProductionMotion({action:"ServeCafeTicket",args:[44]}),{kind:"serve",pointId:"counter",slot:0});
});
test("Chef panel presents only authoritative needs and useful production slot states",()=>{
 assert.deepEqual(chefNeedRows({energy:80,satiety:35,hydration:20}),[
  {key:"energy",label:"Energy",value:80},{key:"satiety",label:"Food",value:35},{key:"hydration",label:"Water",value:20}
 ]);
 assert.deepEqual(chefNeedRows({energy:101,satiety:45,hydration:null}),[{key:"satiety",label:"Food",value:45}]);
 assert.equal(chefSlotLabel({ready:0,item:""},0,100),"Slot 1 · Free");
 assert.equal(chefSlotLabel({ready:125,item:"bread"},1,100),"Slot 2 · Bread · 25s");
 assert.equal(chefSlotLabel({ready:100,item:"bread"},1,100),"Slot 2 · Bread · Ready");
});

test("Chef appliances resolve to independent, role-specific panels",()=>{
 assert.deepEqual(chefWorkstation("stove0"),{id:"stove0",title:"Stove 1",kind:"recipe",station:"stove",slot:0});
 assert.equal(chefWorkstation("oven").station,"oven");
 assert.equal(chefWorkstation("prep").station,"prep");
 assert.equal(chefWorkstation("coffee").kind,"recipe");
 assert.equal(chefWorkstation("coffee").station,"drink");
 assert.equal(chefWorkstation("coffee").title,"Drinks Counter");
 assert.equal(chefWorkstation("sink").kind,"water");
 assert.equal(chefWorkstation("counter").kind,"service");
 assert.equal(chefWorkstation("fridge").kind,"pantry");
 assert.equal(chefWorkstation("fridge").title,"Pantry");
 assert.equal(chefWorkstation("estate-pantry").title,"Pantry");
 assert.equal(chefWorkstation("shelf2").title,"Pantry shelf 3");
 assert.equal(chefWorkstation("crate").kind,"storage");
 assert.equal(chefWorkstation("dining0--1").kind,"dining");
 assert.equal(chefWorkstation("estate-drinks"),null);
 assert.equal(chefWorkstation("counter").title,"Café");
 assert.equal(chefWorkstation("terrace0--1").outdoor,true);
 assert.equal(chefWorkstation("garden--18-14--1").title,"Garden Dining");
 assert.equal(chefRecipeStationLabel("prep"),"Prep Table");
 assert.equal(chefRecipeStationLabel("drink"),"Drinks Counter");
 assert.equal(chefWorkstation("unknown"),null);
});


test("every in-café Chef interaction resolves to its own facility panel",()=>{
 const h=cityRoom(estateDefinition("chef").stations[0]),points=cafeInteractions(h);
 assert.ok(points.length>0);
 for(const point of points){assert.equal(point.facility,"well");assert.equal(chefWorkstation(point.id)?.id,point.id,"Missing panel for "+point.id);}
 assert.equal(points.find(p=>p.id==="coffee").label,"Drinks Counter");
 assert.equal(points.find(p=>p.id==="counter").label,"Café");
});

 test("Chef water points use their own panel and confirmed motion",()=>{
  assert.equal(chefWorkstation("estate-water").kind,"water");
  assert.equal(chefWorkstation("estate-water").outdoor,true);
  assert.deepEqual(cafeProductionMotion({action:"GatherKitchenWater",args:[]}),{kind:"wash",pointId:"sink",slot:0});
 });

 test("Chef prepared drinks use drinking motion instead of eating",()=>{
  assert.equal(cafeConfirmedMotion({action:"EatFood",args:["coffeeDrink"]}),"drink");
  assert.equal(cafeConfirmedMotion({action:"EatFood",args:["bread"]}),"eat");
 });

import * as T from "three";
import {buildEstateHome,createEstateHomeDoor,estateHomeDoorNearby} from "../../../../app/world/estate-home.mjs";
import {blocked,roomWalls,doorPassable} from "../../../../app/world/rooms.mjs";
test("both estate cottages have a real local door and safe collision",()=>{
 for(const id of ["chef","craftsman"]){
  const h=estateHomeRoom(estateDefinition(id).stations.find(s=>s.home)),hinge={rotation:{y:0}},door=createEstateHomeDoor(h,hinge),front=h.z+h.front,px=h.x;
  assert.equal(estateHomeDoorNearby(h,px,front+1),true);
  assert.equal(door.toggle(px,front+4),false);
  assert.equal(blocked(px,front,[...roomWalls(h),...door.update(px,front+1,0)],.44),true);
  assert.equal(door.toggle(px,front+1),true);
  assert.equal(blocked(px,front,door.update(px,front+1,.1),.44),true);
  const open=door.update(px,front+1,.5);
  assert.equal(doorPassable(h.progress),true);assert.equal(hinge.rotation.y,Math.PI/2);
  assert.equal(blocked(px,front,[...roomWalls(h),...open],.44),false);
  assert.equal(door.toggle(px,front-.1),false);
  assert.equal(door.toggle(px,front+1),true);
  assert.equal(blocked(px,front,door.update(px,front+1,.5),.44),true);
 }
});
