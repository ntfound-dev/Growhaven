import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blocked,rect,WORLD_LIMIT} from "../../../../../app/world/rooms.mjs";
import {farmHouses,farmRoads} from "../../../../../app/world/layout.mjs";
import {RANCH_SPAWN,CATTLE_BARN,CATTLE_ROOF,COW_PENS,COW_STALLS,STALL_FEED,STALL_WATER,CHICKEN_RUN,APIARY,RANCH_DISTRICTS,RANCH_APPROACHES,RANCH_CARE_POINTS,ranchRoads,ranchColliders,ranchLandscapeClear,ranchAnimalCounts,ranchInteraction} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {workspaceRoads,ownedWorkspaces} from "../../../../../app/professions/farmer/farm-workspaces.mjs";
test("Ranch has a long communal cattle barn with six aligned stalls and linked animal districts",()=>{
 const bounds=ranchColliders(),roads=ranchRoads(farmRoads(true));
 assert.equal(COW_PENS.length,1);assert.ok(CATTLE_BARN.w>CATTLE_BARN.d);assert.equal(COW_STALLS.length,6);assert.ok(COW_STALLS.every(s=>s.z===COW_STALLS[0].z));
 for(const p of RANCH_DISTRICTS){assert.ok(Math.abs(p.x)+p.w/2<WORLD_LIMIT&&Math.abs(p.z)+p.d/2<WORLD_LIMIT);assert.equal(ranchLandscapeClear(p.x,p.z,farmRoads(true),farmHouses(true)),false);}
 for(const p of [RANCH_SPAWN,...RANCH_APPROACHES]){assert.equal(blocked(p.x,p.z,bounds,.38),false);assert.ok(blocked(p.x,p.z,roads.map(r=>rect(r.x,r.z,r.w,r.d)),.3));}
 for(const r of roads)assert.equal(ranchLandscapeClear(r.x,r.z,farmRoads(true),farmHouses(true)),false);
 assert.equal(workspaceRoads("starter",farmRoads(true)).some(r=>r.id.startsWith("ranch-")),false);
 assert.deepEqual(workspaceRoads("rancher",farmRoads(true)),roads);
});
test("Only canonical animal ownership appears outside the explicit read-only preview",()=>{
 assert.deepEqual(ranchAnimalCounts(null),{cow:0,hen:0});assert.deepEqual(ranchAnimalCounts(null,true),{cow:6,hen:3});
 assert.deepEqual(ranchAnimalCounts({claimed:true,assets:[{collection:"GH_ASSET",kind:"cow"},{collection:"GH_ASSET",kind:"hen"},{collection:"GH_PROPERTY",kind:"cow"}]}),{cow:1,hen:1});
 const farmer={snapshot:{claimed:true},business:{primary:"Farmer",secondary:""}};
 assert.equal(ownedWorkspaces(farmer).some(w=>w.id==="rancher"),false);
 const game=readFileSync(new URL("../../../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(game,/if\(ranchPreview\|\|current.scope/);assert.match(game,/Practice only\. No blockchain honey or rewards\./);assert.match(game,/if\(v012Mode&&!ranchPreview\)/);
});

test("Open cattle and chicken gates are walkable in both directions; care is inside the enclosure",()=>{
 const solids=ranchColliders();
 for(let z=-4.7;z>=-8.5;z-=.05)assert.equal(blocked(0,z,solids,.38),false,"cattle gate or service aisle blocked");
 for(let z=6.2;z<=9.2;z+=.05)assert.equal(blocked(-12,z,solids,.38),false,"chicken gate blocked");
 for(const p of RANCH_CARE_POINTS){assert.equal(blocked(p.x,p.z,solids,.38),false);assert.equal(ranchInteraction(p.x,p.z)?.kind,p.kind);}
 for(const s of COW_STALLS)assert.equal(blocked(s.x,s.z,solids,.38),true);
 assert.equal(blocked(4,-6,solids,.38),true);assert.equal(blocked(-8,7.5,solids,.38),true);
 assert.equal(ranchInteraction(0,-4.75),null);
});

import {cowLife,RANCH_LIFE_PERIOD} from "../../../../../app/professions/rancher/ranch-life.mjs";
test("Every cow and both troughs fit under the extended roof; preview never raises canonical capacity",()=>{
 for(const s of COW_STALLS){for(const v of [STALL_FEED,STALL_WATER]){assert.ok(Math.abs(s.x+v.x-CATTLE_ROOF.x)+v.w/2<CATTLE_ROOF.w/2);assert.ok(Math.abs(s.z+v.z-CATTLE_ROOF.z)+v.d/2<CATTLE_ROOF.d/2);}assert.ok(Math.abs(s.z-CATTLE_ROOF.z)+s.d/2<CATTLE_ROOF.d/2);}
 assert.equal(ranchAnimalCounts({claimed:true,assets:Array.from({length:6},()=>({collection:"GH_ASSET",kind:"cow"}))}).cow,3);
});
test("Local cow behavior includes feed, water, hunger, illness and recovery without invented live health",()=>{
 const states=new Set(),live=new Set();
 for(let t=0;t<RANCH_LIFE_PERIOD*2;t+=.1){const p=cowLife(t,0,true),q=cowLife(t,0,false);states.add(p.state);live.add(q.state);assert.ok(p.hunger>=0&&p.hunger<=100&&p.thirst>=0&&p.thirst<=100);assert.ok(Math.abs(p.x)<=.72);if(p.state==="sick"&&p.blend>.9)assert.ok(p.energy<.4);}
 for(const state of ["idle","eat","drink","hungry","thirsty","sick","recover","rest"])assert.ok(states.has(state));
 for(const state of ["sick","recover","hungry","thirsty"])assert.equal(live.has(state),false);
});
import {RANCH_ACTIONS,ranchWorkPose,createSampleCow,sampleCowStatus,applySampleCare,ranchCommandAction} from "../../../../../app/professions/rancher/ranch-player.mjs";
test("Player care replaces the autonomous worker and uses explicit, local sample actions",()=>{
 const c=createSampleCow(2);assert.equal(sampleCowStatus(c,0).sick,true);
 assert.equal(applySampleCare(c,"milk",0),false);assert.equal(applySampleCare(c,"treat",0),true);assert.equal(sampleCowStatus(c,0).state,"recover");
 assert.equal(applySampleCare(c,"feed",1),true);assert.equal(sampleCowStatus(c,1).state,"eat");assert.equal(sampleCowStatus(c,1).hunger,12);
 assert.equal(applySampleCare(c,"water",2),true);assert.equal(sampleCowStatus(c,2).state,"drink");assert.equal(sampleCowStatus(c,2).thirst,8);
 assert.equal(applySampleCare(c,"milk",3),true);assert.equal(applySampleCare(c,"milk",4),false);
 for(const [id,spec] of Object.entries(RANCH_ACTIONS)){const pose=ranchWorkPose(id,spec.duration/2);assert.ok(pose.lean>0);assert.equal(pose.prop,spec.prop);assert.ok(Math.abs(ranchWorkPose(id,spec.duration).lean)<.001);}
 assert.equal(ranchCommandAction("FeedCow"),"feed");assert.equal(ranchCommandAction("CollectCow"),"milk");assert.equal(ranchCommandAction("TreatCow"),null);
 const actors=readFileSync(new URL("../../../../../app/professions/rancher/ranch-actors.mjs",import.meta.url),"utf8");assert.doesNotMatch(actors,/workerLife|const npc=/);
 const game=readFileSync(new URL("../../../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(game,/else if\(ranchWork\)/);assert.match(game,/if\(w.preview\)\{const ok=ranchScene.care/);
});

import {troughContact,mouthPosition,advanceCowMotion} from "../../../../../app/professions/rancher/ranch-contact.mjs";
import {ranchTrough} from "../../../../../app/professions/rancher/ranch-layout.mjs";
test("Cow mouth contacts the actual feed and water surface, not the ground or adjacent stall",()=>{
 for(const state of ["eat","drink"]){const v=state==="eat"?STALL_FEED:STALL_WATER,p=troughContact(state,1),m=mouthPosition(p);assert.ok(Math.abs(m.x-v.x)<1e-8);assert.ok(Math.abs(m.y-v.surface)<1e-8);assert.ok(Math.abs(m.z-v.z)<1e-8);assert.ok(p.z<1.2);assert.ok(Math.abs(p.x)+.65<COW_STALLS[0].w/2);assert.ok(Object.values(troughContact(state,0)).every(v=>Math.abs(v)<1e-8));}
 for(let i=0;i<COW_STALLS.length;i++)for(const action of ["feed","water"]){const t=ranchTrough(i,action),v=action==="feed"?STALL_FEED:STALL_WATER;assert.equal(t.x,COW_STALLS[i].x+v.x);assert.equal(t.z,COW_STALLS[i].z+v.z);}
 const game=readFileSync(new URL("../../../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(game,/ranchProps.show\(w.action/);assert.match(game,/can.visible=sickle.visible=fertilizerPouch.visible=seedPouch.visible=axe.visible=false/);
});

test("Legacy Onyx keeps the original barn interaction label while World Full uses individual animal care",()=>{const game=readFileSync(new URL("../../../../../app/pages/game.mjs",import.meta.url),"utf8");assert.ok(game.includes('barn:target?.zone==="feedMill"?"Prepare feed":target?.zone==="compost"?"Make compost":!fullMode?"Open My Barn":ranchPreview?'));});

import {COW_SERVICE_POINTS,cowWorkTarget} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {ranchCollectionSteps} from "../../../../../app/professions/rancher/ranch-player.mjs";
test("Rear aisle and side gate allow player access to milk and manure stations",()=>{
 const solids=ranchColliders();
 for(let x=12.5;x>=-9;x-=.05)assert.equal(blocked(x,-16.4,solids,.38),false);
 for(const point of COW_SERVICE_POINTS){assert.equal(blocked(point.x,point.z,solids,.38),false);assert.equal(ranchInteraction(point.x,point.z)?.zone,"rear");assert.ok(cowWorkTarget(point.slot,"clean").z< -14.5);}
});
test("Manure practice is collected once per cycle and live collection remains one command",()=>{
 const c=createSampleCow(0);assert.equal(sampleCowStatus(c,0).manureReady,true);assert.equal(applySampleCare(c,"clean",0),true);assert.equal(applySampleCare(c,"clean",1),false);assert.equal(sampleCowStatus(c,59).manureReady,false);assert.equal(sampleCowStatus(c,60).manureReady,true);
 assert.deepEqual(ranchCollectionSteps("CollectCow"),["milk","clean"]);assert.deepEqual(ranchCollectionSteps("FeedCow"),[]);
});

import {MANURE_PATCHES} from "../../../../../app/professions/rancher/ranch-manure.mjs";
test("Manure is a visible cluster of three ground-level pats without adding production rewards",()=>{
 assert.equal(MANURE_PATCHES.length,3);
 for(const p of MANURE_PATCHES){assert.ok(p.w>=.25&&p.d>=.20);assert.ok(p.h<=.2);assert.ok(Math.abs(p.x)+p.w<.7&&Math.abs(p.z)+p.d<.55);}
 const c=createSampleCow(0);assert.equal(applySampleCare(c,"clean",0),true);assert.equal(applySampleCare(c,"clean",1),false);
 const scene=readFileSync(new URL("../../../../../app/professions/rancher/ranch-scene.mjs",import.meta.url),"utf8");assert.match(scene,/createManurePiles\(T,root,COW_STALLS.map/);
});

import {CATTLE_GATES,cattleGateParts,cattleRearWallSegments} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {PLAYER_RADIUS} from "../../../../../app/world/rooms.mjs";
test("Front and rear barn doors are walkable through the full wall and open leaf assemblies",()=>{
 const solids=ranchColliders(),roads=ranchRoads(farmRoads(true)).map(r=>rect(r.x,r.z,r.w,r.d));
 assert.equal(CATTLE_GATES.length,2);
 for(const g of CATTLE_GATES){assert.ok(g.width>2*PLAYER_RADIUS);for(let dz=-1.65;dz<=1.65;dz+=.05){assert.equal(blocked(g.x,g.z+dz,solids,PLAYER_RADIUS),false,g.id+" doorway blocked");if(dz*g.side>=0&&Math.abs(dz)<=1.5)assert.ok(blocked(g.x,g.z+dz,roads,.05));}
 for(const part of cattleGateParts(g))assert.equal(blocked(part.x,part.z,solids,PLAYER_RADIUS),true);}
 for(const wall of cattleRearWallSegments())assert.equal(blocked(wall.x,wall.z,solids,PLAYER_RADIUS),true);
 const connector=ranchRoads(farmRoads(true)).find(r=>r.id==="ranch-rear-connector");
 const rear=CATTLE_GATES.find(g=>g.id==="rear");
 assert.ok(Math.abs(connector.z-rear.z)>rear.width/2+PLAYER_RADIUS+.15,"road must clear the full opened gate leaf");
 for(let z=connector.z;z<=-5;z+=.05)assert.equal(blocked(12.65,z,solids,PLAYER_RADIUS),false);
 for(let x=0;x<=12.65;x+=.05)assert.equal(blocked(x,connector.z,solids,PLAYER_RADIUS),false);
 for(let z=connector.z;z<=-16.4;z+=.05)assert.equal(blocked(0,z,solids,PLAYER_RADIUS),false);
});

import {cattleDoorColliders,cattleGateSweepClear,cattleLeafAngle} from "../../../../../app/professions/rancher/ranch-layout.mjs";
test("Both cattle gates close physically and reopen without obstructing the doorway",()=>{
 for(const g of CATTLE_GATES){
  const closed=ranchColliders({front:0,rear:0}),open=ranchColliders({front:1,rear:1});
  assert.equal(blocked(g.x,g.z,closed,PLAYER_RADIUS),true);
  assert.equal(blocked(g.x,g.z,open,PLAYER_RADIUS),false);
  assert.equal(blocked(g.x,g.z,cattleDoorColliders(g,.5),PLAYER_RADIUS),true);
  assert.equal(cattleGateSweepClear(g,g.x,g.z),false);
  assert.equal(cattleGateSweepClear(g,g.x,g.z+g.side*2.2),true);
  assert.equal(ranchInteraction(g.x,g.z+g.side*1.5,true)?.id,g.id);
  for(const dir of [-1,1])assert.ok(Math.abs(cattleLeafAngle(g,dir,1))===Math.PI/2);
 }
});

import {HEN_STATIONS,HEN_NESTS,CHICKEN_GATE,henWorkTarget} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import * as T from "three";
import {createHenState,henStatus,henCare,henStride,buildChickenCoop} from "../../../../../app/professions/rancher/ranch-hens.mjs";
test("Chicken coop has accessible feed, water and three separate nests",()=>{
 const solids=ranchColliders();
 for(const s of HEN_STATIONS)assert.equal(blocked(s.x,s.z,solids,PLAYER_RADIUS),false);
 assert.equal(HEN_NESTS.length,3);assert.equal(blocked(CHICKEN_GATE.x,CHICKEN_GATE.z,ranchColliders({front:1,rear:1,chicken:0}),PLAYER_RADIUS),true);
 assert.equal(blocked(CHICKEN_GATE.x,CHICKEN_GATE.z,solids,PLAYER_RADIUS),false);
 for(const s of HEN_STATIONS.filter(s=>s.zone==="eggs"))assert.equal(henWorkTarget(s,"eggs"),HEN_NESTS[s.slot]);
});
test("Hen practice care and egg production do not duplicate collection",()=>{
 const h=createHenState(0);assert.equal(henCare(h,"eggs",0),true);assert.equal(henCare(h,"eggs",1),false);assert.equal(henCare(h,"feed",2),true);assert.equal(henStatus(h,2).state,"eat");assert.equal(henCare(h,"water",3),true);assert.equal(henStatus(h,3).state,"drink");assert.equal(henStatus(h,46).eggs,0);assert.equal(henStatus(h,47).eggs,4);
 const sick=createHenState(2);sick.sick=true;assert.equal(henStatus(sick,0).sick,true);assert.equal(henCare(sick,"treat",0),true);assert.equal(henStatus(sick,1).sick,false);
});

import {PREVIEW_EGGS,EGG_SCALE,EGG_OFFSETS,NEST_HEIGHT,henNestMotion,wantsNest} from "../../../../../app/professions/rancher/ranch-hen-nest.mjs";
test("Hen climbs its ramp, settles on the eggs, then returns to the yard",()=>{
 const n=HEN_NESTS[0],b={x:n.x,z:11.9,phase:"yard"};
 assert.equal(PREVIEW_EGGS,4);assert.equal(EGG_OFFSETS.length,4);assert.ok(EGG_SCALE[1]<.12);
 assert.equal(wantsNest(0,0,"idle",4),true);assert.equal(wantsNest(0,0,"eat",4),false);
 let pose;for(let i=0;i<300;i++)pose=henNestMotion(b,n,true,.025);
 assert.equal(pose.brood,true);assert.ok(Math.abs(pose.y-NEST_HEIGHT)<1e-6);
 for(let i=0;i<300&&b.phase!=="yard";i++)pose=henNestMotion(b,n,false,.025);
 assert.equal(b.phase,"yard");assert.ok(Math.abs(pose.y)<.04);
});

import {henRoutine,henYardTarget,henTroughSpot,careFlock} from "../../../../../app/professions/rancher/ranch-hen-nest.mjs";
import {HEN_FEED,HEN_WATER,gateLeafX} from "../../../../../app/professions/rancher/ranch-layout.mjs";
test("Chicken sliding gate opens from the normal outside approach and allows passage",()=>{
 const g=CHICKEN_GATE;
 for(const side of [-1,1]){
  assert.equal(cattleGateSweepClear(g,g.x,g.z+side*.56,PLAYER_RADIUS),true);
  assert.equal(blocked(g.x,g.z+side*.56,ranchColliders({front:1,rear:1,chicken:0}),PLAYER_RADIUS),false);
 }
 assert.equal(cattleGateSweepClear(g,g.x,g.z,PLAYER_RADIUS),false);
 assert.ok(gateLeafX(g,1,1)>gateLeafX(g,1,0));
 for(let z=g.z-1;z<=g.z+1;z+=.05)assert.equal(blocked(g.x,z,ranchColliders(),PLAYER_RADIUS),false);
});
test("Hen routines cycle through the yard, both troughs and brooding; player care takes precedence",()=>{
 const seen=new Set();for(let t=0;t<54;t+=.2)seen.add(henRoutine(t,0,"idle",4));
 for(const a of ["walk","eat","drink","brood"])assert.ok(seen.has(a));
 assert.equal(henRoutine(36,0,"idle",4,"eat"),"eat");
 assert.equal(henRoutine(36,0,"idle",4,"drink"),"drink");
 assert.equal(henRoutine(36,0,"sick",4),"rest");
 const h=[0,1,2].map(createHenState);
 assert.equal(careFlock(h,"feed",1,henCare),true);assert.ok(h.every(v=>v.hunger===10&&v.action==="eat"));
 assert.equal(careFlock(h,"water",2,henCare),true);assert.ok(h.every(v=>v.thirst===8&&v.action==="drink"));
 for(let t=0;t<18;t+=3)for(let i=0;i<3;i++){const q=henYardTarget(t,i);assert.ok(q.z>=11.65&&q.z<=12.05&&q.x>-17&&q.x< -7);}
 for(const v of [HEN_FEED,HEN_WATER])for(let i=0;i<3;i++){const q=henTroughSpot(v,i);assert.ok(Math.abs(q.x-v.x)<v.w/2&&q.z>v.z+v.d/2);}
});

import {MAX_HEN_DROPPINGS,henDroppingPoint} from "../../../../../app/professions/rancher/ranch-hen-droppings.mjs";
test("All three sample hens start healthy and have varied routines; sick hens still occasionally move",()=>{
 for(let i=0;i<3;i++){const h=createHenState(i);assert.equal(h.sick,false);const seen=new Set();for(let t=0;t<54;t+=.25)seen.add(henRoutine(t,i,"idle",4));for(const a of ["walk","eat","drink","brood"])assert.ok(seen.has(a));}
 assert.equal(henRoutine(10,2,"sick",4),"walk");assert.equal(henRoutine(2,2,"sick",4),"rest");
});
test("Hen manure stays in the yard and has a fixed rendering budget",()=>{
 assert.equal(MAX_HEN_DROPPINGS,18);assert.ok(henDroppingPoint(-12,11.95,Math.PI/2));assert.equal(henDroppingPoint(-12,7.5,0),null);assert.equal(henDroppingPoint(-12,14,0),null);
});

import {CHICKEN_CARE} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {gameViewport} from "../../../../../app/ui/visible-viewport.mjs";
test("Chicken gate keeps priority from both approaches while care is deeper inside",()=>{
 const g=CHICKEN_GATE;
 for(const z of [g.z-1.2,g.z+.6,g.z+1.2,g.z+2])assert.equal(ranchInteraction(g.x,z,true)?.id,"chicken");
 assert.equal(ranchInteraction(CHICKEN_CARE.x,CHICKEN_CARE.z,true)?.kind,"hen");
 assert.equal(ranchInteraction(CHICKEN_CARE.x,CHICKEN_CARE.z,true)?.type,"barn");
 assert.equal(blocked(CHICKEN_CARE.x,CHICKEN_CARE.z,ranchColliders(),PLAYER_RADIUS),false);
 for(const station of HEN_STATIONS)assert.equal(ranchInteraction(station.x,station.z,true)?.zone,station.zone);
});
test("Visible viewport uses browser toolbar-adjusted dimensions and safe fallback",()=>{
 assert.deepEqual(gameViewport(390,844,{width:390,height:672,offsetLeft:0,offsetTop:0}),{width:390,height:672,left:0,top:0});
 assert.deepEqual(gameViewport(390,844,{width:360.9,height:610.7,offsetLeft:3,offsetTop:8}),{width:360,height:610,left:3,top:8});
 assert.deepEqual(gameViewport(1280,720,null),{width:1280,height:720,left:0,top:0});
});

import {createLitterState} from "../../../../../app/professions/rancher/ranch-hen-droppings.mjs";
test("Chicken litter can be collected once, only within range, with stable IDs across resets",()=>{
 const litter=createLitterState(2),a=litter.drop({x:-12,z:11.8}).entry;
 assert.equal(litter.nearest(-12,11.1)?.id,a.id);assert.equal(litter.nearest(-12,9),null);
 assert.equal(litter.collect(a.id),true);assert.equal(litter.collect(a.id),false);assert.equal(litter.count(),0);
 const b=litter.drop({x:-12,z:11.8}).entry;litter.reset();const c=litter.drop({x:-12,z:11.8}).entry;assert.notEqual(b.id,c.id);assert.equal(litter.get(b.id),null);
 litter.drop({x:-13,z:11.8});litter.drop({x:-14,z:11.8});assert.equal(litter.count(),2);assert.equal(litter.get(c.id),null);
});

import {APIARY_GATE,BEE_HIVES,BEE_STATIONS,BEE_FLOWERS,BEE_WATER} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {createHiveState,hiveStatus,hiveCare,beeFlight,HONEY_CYCLE} from "../../../../../app/professions/rancher/ranch-apiary.mjs";
test("Apiary has an operable gate and accessible individual hive stations",()=>{
 const g=APIARY_GATE,solids=ranchColliders();
 assert.equal(blocked(g.x,g.z,ranchColliders({front:1,rear:1,chicken:1,apiary:0}),PLAYER_RADIUS),true);
 for(let z=g.z-1;z<=g.z+1;z+=.05)assert.equal(blocked(g.x,z,solids,PLAYER_RADIUS),false);
 assert.equal(BEE_HIVES.length,6);
 for(const s of BEE_STATIONS){assert.equal(blocked(s.x,s.z,solids,PLAYER_RADIUS),false);assert.equal(ranchInteraction(s.x,s.z,true)?.slot,s.slot);}
 for(const h of BEE_HIVES)assert.equal(blocked(h.x,h.z,solids,PLAYER_RADIUS),true);
});
test("Practice honey requires a ripe hive and calming the bees; harvesting cannot replay",()=>{
 const h=createHiveState(0);assert.equal(hiveStatus(h,0).ready,true);assert.equal(hiveCare(h,"honey",0),false);
 assert.equal(hiveCare(h,"smokeHive",1),true);assert.equal(hiveCare(h,"honey",2),true);assert.equal(hiveCare(h,"honey",2),false);
 assert.equal(hiveStatus(h,3).ready,false);assert.equal(hiveCare(h,"beeCare",4),true);assert.equal(hiveStatus(h,4).health,100);
 assert.equal(hiveStatus(h,HONEY_CYCLE+10).ready,true);
 const p=beeFlight(BEE_HIVES[0],{x:6.65,z:10.1},0,0),q=beeFlight(BEE_HIVES[0],{x:6.65,z:10.1},2,0);assert.notDeepEqual(p,q);
});

import {createApiaryWater,updateApiaryWater,refillApiaryWater,beeVisit} from "../../../../../app/professions/rancher/ranch-bee-health.mjs";
import {BEE_WATER_STATION,beeWorkTarget} from "../../../../../app/professions/rancher/ranch-layout.mjs";
test("Bee colony nutrition, shared water and illness are independent from honey harvest",()=>{
 const h=createHiveState(1);const initial=hiveStatus(h,0);
 assert.ok(hiveStatus(h,20,false).thirst>initial.thirst);
 assert.equal(hiveCare(h,"beeFeed",20,false),true);assert.ok(hiveStatus(h,40,false).hunger<initial.hunger);
 const w=createApiaryWater();assert.equal(updateApiaryWater(w,300),0);assert.equal(refillApiaryWater(w,301),true);assert.equal(w.level,100);
 const sick=createHiveState(5);assert.equal(hiveStatus(sick,0).sick,true);assert.equal(hiveCare(sick,"honey",0),false);
 assert.equal(hiveCare(sick,"beeTreat",1),true);assert.equal(hiveCare(sick,"beeTreat",2),false);
 assert.equal(hiveStatus(sick,12).recovering,true);assert.equal(hiveStatus(sick,13).sick,false);
 assert.equal(beeVisit({sick:true},0,0,100),"rest");assert.equal(beeVisit({thirst:80,syrup:0},1,1,80),"water");assert.equal(beeVisit({thirst:10,syrup:50,hunger:70},1,1,80),"feed");
 assert.equal(blocked(BEE_WATER_STATION.x,BEE_WATER_STATION.z,ranchColliders(),PLAYER_RADIUS),false);
 assert.equal(ranchInteraction(BEE_WATER_STATION.x,BEE_WATER_STATION.z,true)?.slot,-1);
 assert.ok(beeWorkTarget(-1,"beeWater"));
});

import {verifiedAvatarGender} from "../../../../../app/player/player-avatar.mjs";
test("unknown or foreign character never falls back to male",()=>{const c={owner:"a",gender:"female"};assert.equal(verifiedAvatarGender("a",c),"female");assert.equal(verifiedAvatarGender("b",c),null);assert.equal(verifiedAvatarGender(null,c),null);assert.equal(verifiedAvatarGender("a",null),null);assert.equal(verifiedAvatarGender("a",{owner:"a",gender:"male"}),"male");});

test("Cow resumes trough contact smoothly after interrupted milking at 30/60/120 Hz",()=>{
 const target=troughContact("eat",1),phases=[];
 for(const hz of [30,60,120]){
  const m={...target,release:0,stride:0,yaw:0,phase:0};
  for(let i=1;i<=hz;i++)advanceCowMotion(m,target,i/hz,1/hz);
  assert.equal(m.z,-1);assert.equal(m.yaw,Math.PI/2);
  assert.ok(m.stride>0);
  for(let i=1;i<=hz;i++){
   const previous=m.yaw;
   advanceCowMotion(m,target,0,1/hz);
   assert.ok(previous>=m.yaw&&previous-m.yaw<6/hz);
  }
  assert.equal(m.x,target.x);assert.equal(m.z,target.z);
  assert.equal(m.pitch,target.pitch);assert.ok(m.stride<.001);
  phases.push(m.phase);
 }
 assert.ok(Math.max(...phases)-Math.min(...phases)<1e-6);
});

test("Hen steps follow distance, turn across the yaw seam and settle at rest",()=>{
 for(const hz of [30,60,120]){
  const b={phase:0,stride:0,g:{rotation:{y:Math.PI-.1}},feet:[{rotation:{}},{rotation:{}}]};
  for(let n=0;n<hz;n++)henStride(b,.5/hz,-Math.PI+.1,1/hz);
  assert.ok(Math.abs(b.phase-5)<1e-6);
  assert.ok(Math.abs(b.g.rotation.y-Math.PI-.1)<1e-6);
  assert.equal(b.feet[0].rotation.x,-b.feet[1].rotation.x);
  for(let n=0;n<hz;n++)henStride(b,0,0,1/hz);
  assert.ok(Math.abs(b.feet[0].rotation.x)<1e-6);
 }
});

for(const [action,trough,surface] of [["feed",HEN_FEED,HEN_FEED.y+.03],["water",HEN_WATER,HEN_WATER.y+.0175]]){
 test("Hen beaks reach the "+action+" surface and lift between contacts",()=>{
  const root=new T.Group(),coop=buildChickenCoop(T,root,()=>{}),beaks=[];
  root.traverse(node=>{if(node.name==="beak")beaks.push(node);});
  assert.equal(beaks.length,3);
  coop.setAnimals(3,true,null);coop.update(0);coop.cue(action);
  const low=[Infinity,Infinity,Infinity],high=[0,0,0],tip=new T.Vector3();
  for(let n=1;n<=240;n++){
   coop.update(n/30);
   if(n<180)continue;
   beaks.forEach((beak,i)=>{
    beak.localToWorld(tip.set(0,0,1));
    assert.ok(Math.abs(tip.z-trough.z)<trough.d/2);
    low[i]=Math.min(low[i],tip.y);high[i]=Math.max(high[i],tip.y);
   });
  }
  for(let i=0;i<3;i++){
   assert.ok(Math.abs(low[i]-surface)<.002);
   assert.ok(high[i]-low[i]>.15);
  }
 });
}

test("Bees launch from the board, clear every lid and return to their own lane",()=>{
 const p=new T.Vector3();
 for(const hive of BEE_HIVES)for(const dest of [...BEE_FLOWERS,BEE_WATER])for(let i=0;i<3;i++){
  const start=(2-i*.37)/.24;
  const home=beeFlight(hive,dest,start,i);
  assert.ok(Math.abs(home.z-hive.z+.56)<1e-6);
  for(let frame=0;frame<=500;frame++){
   assert.equal(beeFlight(hive,dest,start+frame/60,i,p),p);
   for(const box of BEE_HIVES){
    if(Math.abs(p.x-box.x)<.74&&Math.abs(p.z-box.z)<.52)assert.ok(p.y>1.75);
   }
   if(frame===250)assert.ok(Math.hypot(p.x-dest.x,p.z-dest.z)<1e-6);
  }
  assert.ok(p.distanceTo(home)<1e-6);
  assert.ok(p.distanceTo(beeFlight(hive,{rest:true},start,i))<.01);
 }
});
