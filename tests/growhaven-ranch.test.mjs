import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {blocked,rect,WORLD_LIMIT} from "../gno3d/rooms.mjs";
import {farmHouses,farmRoads} from "../gno3d/layout.mjs";
import {RANCH_SPAWN,CATTLE_BARN,COW_PENS,COW_STALLS,CHICKEN_RUN,APIARY,RANCH_DISTRICTS,RANCH_APPROACHES,RANCH_CARE_POINTS,ranchRoads,ranchColliders,ranchLandscapeClear,ranchAnimalCounts,ranchInteraction} from "../gno3d/ranch-layout.mjs";
import {workspaceRoads,ownedWorkspaces} from "../gno3d/farm-workspaces.mjs";
test("Ranch has a long communal cattle barn with three aligned stalls and linked animal districts",()=>{
 const bounds=ranchColliders(),roads=ranchRoads(farmRoads(true));
 assert.equal(COW_PENS.length,1);assert.ok(CATTLE_BARN.w>CATTLE_BARN.d);assert.equal(COW_STALLS.length,3);assert.ok(COW_STALLS.every(s=>s.z===COW_STALLS[0].z));
 for(const p of RANCH_DISTRICTS){assert.ok(Math.abs(p.x)+p.w/2<WORLD_LIMIT&&Math.abs(p.z)+p.d/2<WORLD_LIMIT);assert.equal(ranchLandscapeClear(p.x,p.z,farmRoads(true),farmHouses(true)),false);}
 for(const p of [RANCH_SPAWN,...RANCH_APPROACHES]){assert.equal(blocked(p.x,p.z,bounds,.38),false);assert.ok(blocked(p.x,p.z,roads.map(r=>rect(r.x,r.z,r.w,r.d)),.3));}
 for(const r of roads)assert.equal(ranchLandscapeClear(r.x,r.z,farmRoads(true),farmHouses(true)),false);
 assert.equal(workspaceRoads("starter",farmRoads(true)).some(r=>r.id.startsWith("ranch-")),false);
 assert.deepEqual(workspaceRoads("rancher",farmRoads(true)),roads);
});
test("Only canonical animal ownership appears outside the explicit read-only preview",()=>{
 assert.deepEqual(ranchAnimalCounts(null),{cow:0,hen:0});assert.deepEqual(ranchAnimalCounts(null,true),{cow:3,hen:3});
 assert.deepEqual(ranchAnimalCounts({claimed:true,assets:[{collection:"GH_ASSET",kind:"cow"},{collection:"GH_ASSET",kind:"hen"},{collection:"GH_PROPERTY",kind:"cow"}]}),{cow:1,hen:1});
 const farmer={snapshot:{claimed:true},business:{primary:"Farmer",secondary:""}};
 assert.equal(ownedWorkspaces(farmer).some(w=>w.id==="rancher"),false);
 const game=readFileSync(new URL("../gno3d/game.mjs",import.meta.url),"utf8");assert.match(game,/if\(ranchPreview\|\|current.scope/);assert.match(game,/honey production requires the next contract release/);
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
