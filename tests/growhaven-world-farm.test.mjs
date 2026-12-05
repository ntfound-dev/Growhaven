import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {projectFarm,worldAction} from "../gno3d/chain/world-farm.mjs";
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
 const code=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");
 assert.match(code,/if\(networkMode\)return;try\{localStorage.setItem/);
 assert.match(code,/if\(networkMode\)\{const a=available\(\);if\(fullMode/);assert.match(code,/if\(a\)void chainWorld.act/);assert.match(code,/chainWorld.actCommand\(\{action:\{plant:"Plant",water:"Water",harvest:"Harvest"\}/);
 assert.equal((code.match(/localStorage.setItem/g)||[]).length,1);
});

test("Full expansion projection uses live land and never a local save",()=>{const plots=Array.from({length:6},()=>({ready:0,watered:false})),snapshot={claimed:true,coins:20,seeds:4,wheat:0,plots};const business={land:[...plots,{ready:0,watered:false}],irrigation:{water:0}};assert.equal(projectFarm(snapshot,business).plots.length,7);assert.equal(worldAction({snapshot,profile:{business}},{type:"plot",i:6},0),"plant");});

test("Full exploration stays responsive during sync but world writes remain blocked",()=>{const code=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.ok(code.includes("const walletBusy=!fullMode&&!!chainWorld?.state().busy"));assert.equal(worldAction({snapshot:s,busy:true},{type:"plot",i:0},1000),null);assert.equal(worldAction({snapshot:s,pending:{state:"hash"}},{type:"plot",i:0},1000),null);});

import {commercialBeds,commercialCare} from "../gno3d/chain/world-farm.mjs";
test("Commercial beds use real crop slots and authorize only valid crop care",()=>{const b={cropJobs:[{item:"tomato",ready:100,watered:false,fertilized:false},{item:"",ready:0}],irrigation:{water:1},stock:{tomatoSeed:1}},state={snapshot:{claimed:true},profile:{business:b,inventory:{cornSeeds:2,fertilizer:1}}};assert.equal(commercialBeds.length,6);assert.deepEqual(commercialCare(state,0,50000).map(x=>x.action),["WaterFarmerCrop","FertilizeVegetables"]);assert.equal(commercialCare(state,0,100000)[0].action,"HarvestVegetables");assert.deepEqual(commercialCare(state,1,50000,"tomato")[0].args,[1,"tomato"]);assert.equal(commercialCare({...state,pending:{}},0,50000).length,0);assert.equal(commercialCare(state,1,50000,"pesticide").length,0);});

import {professionWorkspaces,workspaceAccess,orderedWorkspaces} from "../gno3d/chain/world-farm.mjs";
test("Profession workspaces prioritize verified primary and secondary without inventing exclusive rights",()=>{const p={snapshot:{claimed:true},business:{primary:"Chef",secondary:"Rancher"}};assert.deepEqual(orderedWorkspaces(p).map(w=>w.id),["chef","rancher","starter","farmer","craftsman"]);assert.equal(workspaceAccess(p,"farmer"),"Basic");assert.equal(workspaceAccess(p,"chef"),"Primary");assert.equal(workspaceAccess({snapshot:{claimed:false}},"chef"),null);assert.equal(new Set(professionWorkspaces.map(w=>w.x+","+w.z)).size,5);});


test("Full direct crop actions animate without optimistic economy writes",()=>{const code=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.match(code,/startChainWork\(c.action,target\)/);assert.match(code,/startChainWork\(a,target\)/);const animation=code.split("}else if(chainWork){")[1].split("}else if(natureWork){")[0];assert.match(animation,/can.visible=w.action==="water"/);assert.match(animation,/sickle.visible=w.action==="harvest"/);assert.doesNotMatch(animation,/\b(?:apply|advanceWork|persist)\s*\(/);});
