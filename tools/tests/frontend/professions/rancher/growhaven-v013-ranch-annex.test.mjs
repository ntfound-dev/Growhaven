import test from "node:test";
import assert from "node:assert/strict";
import {RANCH_ANNEXES,ranchAnnexPlan,annexColliders,annexInteraction,annexRows} from "../../../../../app/professions/rancher/ranch-annex-layout.mjs";
import {RANCH_DISTRICTS} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {rect,WORLD_LIMIT,blocked} from "../../../../../app/world/rooms.mjs";
const estate=(cow,hen,honey)=>({capacity:[{kind:"barnExpansion",capacity:cow},{kind:"coopExpansion",capacity:hen},{kind:"apiaryLand",capacity:honey}]});
const owned=(cow,hen)=>({claimed:true,assets:[...Array.from({length:cow},(_,i)=>({collection:"GH_ASSET",kind:"cow",id:i+1})),...Array.from({length:hen},(_,i)=>({collection:"GH_ASSET",kind:"hen",id:i+101}))]});
test("annex uses effective capacity and never invents an owned NFT",()=>{
 assert.deepEqual(ranchAnnexPlan(estate(3,3,3),owned(3,3),null),[]);
 const p=ranchAnnexPlan(estate(24,24,24),owned(7,4),{slots:Array.from({length:8},(_,i)=>({hive:i+201}))});
 assert.deepEqual(p.map(s=>s.slots.length),[18,21,18]);
 assert.deepEqual(p.map(s=>s.slots.filter(a=>a.id).map(a=>a.id)),[[7],[104],[207,208]]);
 assert.equal(annexColliders(p).length,3);
 for(const s of p){const point=annexInteraction(p,s.px,s.pz);assert.equal(point.from,s.base);assert.equal(point.to,24);assert.equal(point.zone,"annex");assert.equal(blocked(s.px,s.pz,annexColliders(p),.44),false);}
 assert.equal(ranchAnnexPlan(null,owned(24,24),null).length,0);
 assert.equal(ranchAnnexPlan(estate(6,6,6),owned(6,6),null).length,1);
});
test("all annex footprints stay within world boundary and off existing districts",()=>{
 const intersects=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
 const originals=RANCH_DISTRICTS.map(s=>rect(s.x,s.z,s.w,s.d));
 for(const s of RANCH_ANNEXES){const a=rect(s.x,s.z,s.w,s.d);assert.ok(a.minX>=-WORLD_LIMIT&&a.maxX<=WORLD_LIMIT&&a.minZ>=-WORLD_LIMIT&&a.maxZ<=WORLD_LIMIT);assert.ok(!originals.some(b=>intersects(a,b)));}
 const rows=Array.from({length:24},(_,i)=>i+1);assert.deepEqual(annexRows(rows,{zone:"annex",from:6,to:12}),[7,8,9,10,11,12]);
});
