import test from "node:test";
import assert from "node:assert/strict";
import {ranchMapFeatures,ranchGuideDestinations} from "../../../../../app/professions/rancher/ranch-map.mjs";
import {RANCH_PROCESS_STATIONS,RANCH_GATES,COW_STALLS,BEE_HIVES} from "../../../../../app/professions/rancher/ranch-layout.mjs";
import {RANCH_ANNEXES} from "../../../../../app/professions/rancher/ranch-annex-layout.mjs";
test("ranch map uses physical station footprints and shared gate state",()=>{
 const m=ranchMapFeatures({productionStations:true,gateProgress:{front:1,rear:0,chicken:0.5,apiary:1}});
 for(const s of RANCH_PROCESS_STATIONS){const p=m.places.find(p=>p.id===s.zone);assert.deepEqual([p.x,p.z,p.w,p.d],[s.fixtureX,s.fixtureZ,s.w,s.d]);}
 assert.deepEqual(m.gates.map(g=>[g.id,g.x,g.z]),RANCH_GATES.map(g=>[g.id,g.x,g.z]));assert.deepEqual(m.gates.map(g=>g.open),[true,false,false,true]);
 assert.equal(m.fittings.filter(p=>p.kind==="stall").length,COW_STALLS.length);
 assert.equal(m.fittings.filter(p=>p.kind==="hive").length,BEE_HIVES.length);
 assert.ok(!ranchMapFeatures().places.some(p=>p.kind==="production"));
});
test("only visible annexes appear, at exact world positions",()=>{
 const annexes=[RANCH_ANNEXES[1]],m=ranchMapFeatures({annexes});
 assert.deepEqual(m.places.filter(p=>p.kind==="annex").map(p=>[p.id,p.x,p.z]),[["annex-hen",annexes[0].x,annexes[0].z]]);
 assert.equal(ranchMapFeatures().places.filter(p=>p.kind==="annex").length,0);
});

test("ranch guide targets service approaches rather than solid buildings",()=>{
 const annex={kind:"hen",label:"Coop annex",x:-11,z:20.4,px:-5.5,pz:20.4};
 const destinations=ranchGuideDestinations({productionStations:true,annexes:[annex],portal:{x:0,z:23}});
 for(const station of RANCH_PROCESS_STATIONS){const p=destinations.find(x=>x.id===station.zone);assert.deepEqual([p.x,p.z],[station.x,station.z]);}
 assert.deepEqual(destinations.find(x=>x.id==="annex-hen"),{id:"annex-hen",name:"Coop annex",x:-5.5,z:20.4});
 assert.equal(ranchGuideDestinations().some(x=>x.id==="feedMill"),false);
});
