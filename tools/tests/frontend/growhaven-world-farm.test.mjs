import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {projectFarm,worldAction} from "../../../app/chain/world-farm.mjs";
const s={claimed:true,coins:20,seeds:6,wheat:2,plots:Array.from({length:6},()=>({ready:0,watered:false}))};
test("visual projection has no local balance or extra plot",()=>{
 assert.equal(projectFarm(null).coins,0);assert.equal(projectFarm(null).seeds,0);
 const view=projectFarm(s);assert.equal(view.plots.length,6);assert.equal(view.wheat,2);
 view.coins=100;assert.equal(s.coins,20);
});
test("world actions restricted to eligible chain wheat and shops",()=>{
 const state={snapshot:s};
 assert.equal(worldAction(state,{type:"plot",i:0},1000),"plant");
 assert.equal(worldAction(state,{type:"plot",i:6},1000),null);
 assert.equal(worldAction(state,{type:"shop",shop:{id:"seed"}},1000),"buySeed");
 assert.equal(worldAction(state,{type:"shop",shop:{id:"produce"}},1000),"sellWheat");
 assert.equal(worldAction(state,{type:"shop",shop:{id:"tools"}},1000),null);
 assert.equal(worldAction({...state,pending:{}},{type:"plot",i:0},1000),null);
 assert.equal(worldAction({snapshot:null},{type:"plot",i:0},1000),null);
 const grown={...s,plots:[{ready:50,watered:false},...s.plots.slice(1)]};
 assert.equal(worldAction({snapshot:grown},{type:"plot",i:0},49000),"water");
 assert.equal(worldAction({snapshot:grown},{type:"plot",i:0},50000),"harvest");
});
test("3D mode has explicit storage isolation and no optimistic chain changes",()=>{
 const code=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");
 assert.match(code,/Verified chain entry required/);assert.doesNotMatch(code,/growhaven-3d-v1|\b(?:apply|advanceWork|persist)\s*\(/);
 assert.match(code,/if\(networkMode\)\{const a=available\(\);if\(fullMode/);assert.match(code,/if\(a\)void chainWorld.act/);assert.match(code,/chainWorld.actCommand\(\{action:c.action,args:c.args\}/);
 assert.equal((code.match(/localStorage.setItem/g)||[]).length,0);
});

test("Full expansion projection uses live land and never a local save",()=>{const plots=Array.from({length:6},()=>({ready:0,watered:false})),snapshot={claimed:true,coins:20,seeds:4,wheat:0,plots};const business={land:[...plots,{ready:0,watered:false}],irrigation:{water:0}};assert.equal(projectFarm(snapshot,business).plots.length,7);assert.equal(worldAction({snapshot,profile:{business}},{type:"plot",i:6},0),"plant");});

test("Full exploration stays responsive during sync but world writes remain blocked",()=>{const code=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.ok(code.includes("const walletBusy=!fullMode&&!!chainWorld?.state().busy"));assert.equal(worldAction({snapshot:s,busy:true},{type:"plot",i:0},1000),null);assert.equal(worldAction({snapshot:s,pending:{state:"hash"}},{type:"plot",i:0},1000),null);});

import {commercialCare} from "../../../app/chain/world-farm.mjs";
test("Commercial beds use real crop slots and authorize only valid crop care",()=>{const b={cropJobs:[{item:"tomato",ready:100,watered:false,fertilized:false},{item:"",ready:0}],irrigation:{water:1},stock:{tomatoSeed:1}},state={snapshot:{claimed:true},profile:{business:b,inventory:{cornSeeds:2,fertilizer:1}}};assert.deepEqual(commercialCare(state,0,50000).map(x=>x.action),["WaterFarmerCrop","FertilizeVegetables"]);assert.equal(commercialCare(state,0,100000)[0].action,"HarvestVegetables");assert.deepEqual(commercialCare(state,1,50000,"tomato")[0].args,[1,"tomato"]);assert.equal(commercialCare({...state,pending:{}},0,50000).length,0);assert.equal(commercialCare(state,1,50000,"pesticide").length,0);});

import {professionWorkspaces,workspaceAccess,orderedWorkspaces} from "../../../app/chain/world-farm.mjs";
test("Profession workspaces prioritize verified primary and secondary without inventing exclusive rights",()=>{const p={snapshot:{claimed:true},business:{primary:"Chef",secondary:"Rancher"}};assert.deepEqual(orderedWorkspaces(p).map(w=>w.id),["chef","rancher","starter","craftsman"]);assert.equal(workspaceAccess(p,"farmer"),null);assert.equal(workspaceAccess(p,"chef"),"Primary");assert.equal(workspaceAccess({snapshot:{claimed:false}},"chef"),null);assert.equal(new Set(professionWorkspaces.map(w=>w.x+","+w.z)).size,4);});


test("Full direct crop actions animate without optimistic economy writes",()=>{const code=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.match(code,/startChainWork\(c.action,target\)/);assert.match(code,/submitFieldAction\(\)/);const animation=code.split("if(chainWork?.submitted){")[1].split("}else if(ranchWork){")[0];assert.match(animation,/can.visible=w.action==="water"/);assert.match(animation,/sickle.visible=w.action==="harvest"/);assert.doesNotMatch(animation,/\b(?:apply|advanceWork|persist)\s*\(/);});


import {wheatQuickBatch} from "../../../app/chain/world-farm.mjs";
import {WORLD_FULL_REALM} from "../../../app/chain/gno-rpc.mjs";
test("Quick wheat batch uses one typed command and respects resource and pending limits",()=>{const plots=[{ready:0,watered:false},{ready:0,watered:false},{ready:0,watered:false},{ready:200,watered:false},{ready:200,watered:false},{ready:200,watered:true}];const snapshot={claimed:true,coins:20,seeds:2,wheat:0,plots};const business={land:plots,capacity:48,used:44,irrigation:{water:2}};const s={scope:{realm:WORLD_FULL_REALM},snapshot,profile:{business}};assert.deepEqual(wheatQuickBatch(s,1,1000),{action:"PlantBatch",args:[3],ids:[0,1],label:"Plant 2 plots",gesture:"plant"});assert.equal(wheatQuickBatch(s,3,1000).action,"WaterBatch");assert.equal(wheatQuickBatch(s,3,1000).args[0],24);assert.equal(wheatQuickBatch(s,3,201000).action,"HarvestBatch");assert.equal(wheatQuickBatch({...s,pending:{state:"request"}},1,1000),null);assert.equal(wheatQuickBatch({...s,scope:{realm:"other"}},1,1000),null);assert.equal(wheatQuickBatch({...s,snapshot:{...snapshot,seeds:1}},1,1000),null);});


import {chainWorkRoute, routePoint, scatterAtStep} from "../../../app/professions/farmer/workpath.mjs";
import {rect} from "../../../app/world/rooms.mjs";

test("fertilizer lands beside the worker on both commercial crop aisles", () => {
 const bed = FIELD_SLOTS[0];
 const route = chainWorkRoute(bed, bed.x, bed.z + 2, []);
 assert.ok(route);
 const samples = [0, 0.5, 1].map(fraction => {
  const step = routePoint(route, route.approachDuration, route.duration * fraction);
  const landing = scatterAtStep(step, () => 0.75);
  assert.ok(Math.abs(landing.x - step.x - 0.2) < 1e-8);
  assert.ok(Math.abs(landing.z - step.z - 0.2) < 1e-8);
  assert.equal(landing.y, 0.18);
  return landing;
 });
 assert.ok(Math.abs(samples[0].z - samples[1].z) > 2);
 assert.ok(Math.abs(samples[0].x - samples[2].x) > 1.5);
 assert.equal(chainWorkRoute(bed, bed.x, bed.z + 3, [rect(bed.x, bed.z + 2, 5, 0.3)]), null);
});


import {ownedWorkspaces,defaultWorkspace,workspaceLayerAllows,workspaceShopLayer,workspaceRoads} from "../../../app/chain/world-farm.mjs";
import {ROADS} from "../../../app/world/layout.mjs";
test("Full workspace scene routing follows verified roles and isolates worksite layers",()=>{const p={snapshot:{claimed:true},business:{primary:"Chef",secondary:"Rancher"}};assert.equal(defaultWorkspace(p),"starter");assert.deepEqual(ownedWorkspaces(p).map(w=>w.id),["rancher","starter"]);assert.equal(defaultWorkspace(null),"starter");assert.equal(workspaceLayerAllows("chef","rancher"),false);assert.equal(workspaceLayerAllows("chef","starter"),false);assert.equal(workspaceLayerAllows("starter","irrigation"),true);assert.equal(workspaceLayerAllows("rancher","irrigation"),false);assert.equal(workspaceShopLayer("tools"),"craftsman");assert.ok(!workspaceRoads("chef",ROADS).some(r=>r.id==="cattle"));const code=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");assert.ok(code.includes("scene.remove(root)"));assert.ok(code.includes('activeLayer("rancher")&&!currentRoom'));assert.ok(code.includes('resolveWorkspaceEntry(profile,{requestedRanch:requested,requestedStarter:starter'));assert.ok(code.includes('JSON.stringify(["growhaven-workspace-v1",scope.chainId,scope.realm,scope.account])'));assert.ok(code.includes("saveWorkspace(storageKey,next)"));assert.equal(retainWorkspace(p,"rancher"),"rancher");assert.equal(retainWorkspace(p,"farmer"),"starter");assert.equal(retainWorkspace(p,"invalid"),"starter");});

import {worldBag,retainWorkspace} from "../../../app/chain/world-farm.mjs";
test("shared Coin, wheat and every purchased seed survive role selection and work area changes",()=>{
 const inventory={claimed:true,coins:11,seeds:3,cornSeeds:2,wheat:4,corn:1,eggs:0,milk:0,fertilizer:1,locked:0};
 const stock={vegetableSeeds:1,tomatoSeed:2,cabbageSeed:1,carrotSeed:1,lettuceSeed:1,bellPepperSeed:1,pumpkinSeed:1,tomato:3,vegetables:2};
 const profile={snapshot:{claimed:true},inventory,business:{primary:"",stock,used:22,capacity:48}};
 const after={...profile,business:{...profile.business,primary:"Farmer"},inventory:{...inventory,role:"Farmer"}};
 assert.equal(retainWorkspace(profile,"starter"),"starter");assert.equal(retainWorkspace(after,"starter"),"starter");assert.equal(retainWorkspace(after,"farmer"),"starter");assert.deepEqual(ownedWorkspaces(after).map(w=>w.id),["starter"]);assert.equal(workspaceAccess(after,"starter"),"Primary");
 assert.deepEqual(worldBag(profile),worldBag(after));assert.equal(worldBag(after).items.coins,11);assert.equal(worldBag(after).seeds,13);assert.equal(worldBag(after).crops,10);assert.equal(worldBag(after).items.tomatoSeed,2);
 assert.equal(retainWorkspace({...after,business:{...after.business,primary:"Chef"}},"farmer"),"starter");
 assert.equal(worldBag(null),null);
});

import {FIELD_SLOTS,FENCE_SLOTS,fenceBounds} from "../../../app/professions/farmer/build.mjs";
import {moveWithCollision,PLAYER_RADIUS} from "../../../app/world/rooms.mjs";
import {projectUnifiedFields,fieldCommands,unifiedWheatBatch} from "../../../app/professions/farmer/unified-fields.mjs";
test("Original rear fence is restored, and inner aisle stays inside the farm",()=>{
 const fences=FENCE_SLOTS.map((_,i)=>fenceBounds(i));
 const moved=moveWithCollision(2.35,.8,0,-13.5,fences,PLAYER_RADIUS);
 assert.ok(moved.z>-11.8);
 assert.ok(workspaceRoads("starter",ROADS).some(r=>r.id==="farm-inner-aisle"));
 assert.ok(!workspaceRoads("chef",ROADS).some(r=>r.id==="farm-inner-aisle"));
});
test("Unified fields select all seed types without altering native crop IDs or losing occupied jobs",()=>{
 const land=Array.from({length:6},()=>({ready:0,watered:false}));
 const jobs=[{item:"",ready:0},{item:"tomato",ready:100,watered:false,fertilized:false},{item:"",ready:0}];
 const business={land,cropJobs:jobs,stock:{carrotSeed:2,bellPepperSeed:1},irrigation:{water:2},capacity:48,used:10};
 const session={snapshot:{claimed:true,seeds:0},profile:{business,inventory:{cornSeeds:0,fertilizer:1}}};
 const view=projectUnifiedFields(business);
 assert.equal(view.beds.length,6);assert.equal(view.beds[1].kind,"commercial");
 assert.deepEqual(fieldCommands(session,view.beds[0],0,0,"carrot")[0].args,[0,"carrot"]);
 assert.deepEqual(fieldCommands(session,view.beds[4],4,0,"bellPepper")[0].args,[0,"bellPepper"]);
 assert.equal(fieldCommands(session,view.beds[0],0,0,"wheat").length,0);
 assert.equal(fieldCommands(session,view.beds[1],1,100000)[0].action,"HarvestVegetables");
 assert.equal(fieldCommands({...session,pending:{}},view.beds[0],0,0,"carrot").length,0);
 assert.equal(projectUnifiedFields(business,{1:4}).beds[4].index,1);
 const crowded={...business,land:land.map(()=>({ready:100,watered:true}))};
 const overflow=projectUnifiedFields(crowded);assert.deepEqual(overflow.overflow,[1]);
 assert.ok(overflow.beds.every(x=>x.kind==="wheat"));
 assert.equal(jobs[1].item,"tomato");
});

import {fieldCareHint} from "../../../app/professions/farmer/unified-fields.mjs";
test("Field care shows resource shortages and never offers unsupported wheat fertilizer",()=>{
 const job={item:"tomato",ready:100,watered:false,fertilized:false};
 const bed={kind:"commercial",index:0,job};
 const session={snapshot:{claimed:true},profile:{inventory:{fertilizer:0},business:{cropJobs:[job],irrigation:{water:0}}}};
 assert.equal(fieldCareHint(session,bed,1000),"Refill water · Need fertilizer");
 assert.equal(fieldCommands(session,bed,0,1000).length,0);
 assert.equal(fieldCareHint(session,{kind:"wheat",index:0,job},1000),"Refill water");
 assert.equal(fieldCareHint(session,bed,100000),"");
});
test("Field animation waits for a wallet hash without altering the command or repeating writes",()=>{
 const code=readFileSync(new URL("../../../app/pages/game.mjs",import.meta.url),"utf8");
 const controller=readFileSync(new URL("../../../app/chain/world-farm.mjs",import.meta.url),"utf8");
 assert.match(code,/const routedWork=chainWork\?\.submitted\?chainWork:null/);
 assert.match(code,/onSubmitted:\(\)=>\{if\(chainWork===visual\)visual.submitted=true/);
 const actCommand=controller.slice(controller.indexOf("const actCommand="));const submitted=actCommand.indexOf("if(result?.hash)onSubmitted?.(result)"),checked=actCommand.indexOf("await checkSubmitted(result);");assert.ok(submitted>=0&&checked>submitted);
});

test("growing named crop offers independent watering and fertilizer commands using its native job ID",()=>{
 const job={item:"carrot",ready:100,watered:false,fertilized:false};
 const session={snapshot:{claimed:true},profile:{inventory:{fertilizer:2},business:{cropJobs:[{ready:0},job],irrigation:{water:2}}}};
 const bed={kind:"commercial",index:1,job};
 assert.deepEqual(fieldCommands(session,bed,5,1000).map(c=>[c.action,c.args]),[["WaterFarmerCrop",[1]],["FertilizeVegetables",[1]]]);
 job.watered=true;assert.deepEqual(fieldCommands(session,bed,5,1000).map(c=>c.action),["FertilizeVegetables"]);
 job.fertilized=true;assert.equal(fieldCommands(session,bed,5,1000).length,0);
 assert.deepEqual(fieldCommands(session,bed,5,100000).map(c=>c.action),["HarvestVegetables"]);
});

import {fieldRefillAvailable} from "../../../app/professions/farmer/unified-fields.mjs";
test("Dry growing field offers refill, never on empty, watered or mature fields",()=>{
 const s={snapshot:{claimed:true},profile:{business:{irrigation:{water:0,capacity:6}}}};
 const bed={kind:"wheat",index:2,job:{ready:100,watered:false}};
 assert.equal(fieldRefillAvailable(s,bed,1000),true);
 assert.equal(fieldRefillAvailable(s,{...bed,kind:"empty"},1000),false);
 assert.equal(fieldRefillAvailable(s,{...bed,job:{...bed.job,watered:true}},1000),false);
 assert.equal(fieldRefillAvailable(s,bed,100000),false);
 assert.equal(fieldRefillAvailable({...s,pending:{}},bed,1000),false);
 assert.equal(fieldRefillAvailable({...s,profile:{business:{irrigation:{water:6,capacity:6}}}},bed,1000),false);
});

test("Full workspaces do not mount crop-market stalls or their dead-end paths",()=>{
 assert.equal(workspaceLayerAllows("starter","crop-market"),false);
 assert.ok(!workspaceRoads("starter",ROADS).some(r=>r.id==="seed"||r.id==="produce"));
});

import {landOffer,LAND_MARKET_URL} from "../../../app/professions/farmer/land-market.mjs";
test("Land purchase quote uses chain-owned capacity and balance",()=>{
 const p={inventory:{claimed:true,coins:14},business:{land:Array(6).fill({}),rules:{maxLand:12,landCost:60}}};
 assert.deepEqual(landOffer(p),{owned:6,max:12,cost:60,coins:14,missing:46,enabled:false});
 assert.equal(landOffer({...p,inventory:{claimed:true,coins:60}}).enabled,true);
 assert.equal(landOffer({...p,business:{...p.business,land:Array(12).fill({})}}).enabled,false);
 assert.equal(landOffer(null),null);assert.match(LAND_MARKET_URL,/station=assets&view=land/);
});

test("Purchased land is automatically owned, and nearest physical field uses canonical slot",async()=>{
 const {landFieldAccess,nearestLandSlot}=await import("../../../app/professions/farmer/land-market.mjs");
 const {FULL_FIELD_SLOTS}=await import("../../../app/professions/farmer/build.mjs");
 const profile={inventory:{claimed:true,coins:10},business:{land:Array(7).fill({ready:0,watered:false}),rules:{maxLand:12,landCost:60}}};
 assert.equal(landFieldAccess(profile,6).isOwned,true);assert.equal(landFieldAccess(profile,7).isOwned,false);assert.equal(landFieldAccess(profile,7).latestExpansion,6);
 for(const i of [6,7]){const p=FULL_FIELD_SLOTS[i];assert.equal(nearestLandSlot(FULL_FIELD_SLOTS,profile,p.x,p.z).i,i);assert.equal(nearestLandSlot(FULL_FIELD_SLOTS,profile,p.x,p.z).owned,i===6);}
 assert.equal(landFieldAccess(profile,12),null);assert.equal(landFieldAccess(null,6),null);
 profile.business.land.push({ready:0,watered:false});assert.equal(landFieldAccess(profile,7).isOwned,true);
});

import {resolveWorkspaceEntry} from "../../../app/professions/farmer/farm-workspaces.mjs";
test("workspace entry preserves legacy behavior and explicit V012 gate destinations",()=>{const p={snapshot:{claimed:true},business:{primary:"Rancher",secondary:""}},farmer={snapshot:{claimed:true},business:{primary:"Farmer",secondary:""}};assert.deepEqual(resolveWorkspaceEntry(p,{scopeChanged:true}),{next:"starter",preview:false});assert.deepEqual(resolveWorkspaceEntry(p,{scopeChanged:true,v012:true}),{next:"rancher",preview:false});assert.deepEqual(resolveWorkspaceEntry(p,{scopeChanged:true,v012:true,saved:"starter"}),{next:"starter",preview:false});assert.deepEqual(resolveWorkspaceEntry(p,{requestedStarter:true,v012:true,saved:"rancher"}),{next:"starter",preview:false});assert.deepEqual(resolveWorkspaceEntry(farmer,{requestedRanch:true,v012:true}),{next:"rancher",preview:true});assert.deepEqual(resolveWorkspaceEntry(p,{current:"rancher",v012:true}),{next:"rancher",preview:false});});
