import test from "node:test";
import assert from "node:assert/strict";
import {ROADS,FENCES,HOUSES,MARKET} from "../../../../app/world/layout.mjs";
import {rect,blocked,moveWithCollision,roomWalls,doorColliders,canCrossRoom,PLAYER_RADIUS} from "../../../../app/world/rooms.mjs";
const fenceRects=FENCES.map(f=>rect(f.x,f.z,f.vertical?.24:f.length+.16,f.vertical?f.length+.16:.24));
const roadRects=ROADS.map(r=>rect(r.x,r.z,r.w,r.d));
const overlaps=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
test("no fence intersects any road; farm entrance is open",()=>{for(const f of fenceRects)for(const r of roadRects)assert.equal(overlaps(f,r),false);const p=moveWithCollision(2.35,1,0,-5,fenceRects,PLAYER_RADIUS);assert.ok(p.z<-3.5)});
test("both actual house entrances are reachable along unobstructed paths",()=>{for(const house of HOUSES){const h={...house,w:6.2,d:5.6,front:2.8,doorW:1.65,progress:1};const all=[...fenceRects,...roomWalls(h),...doorColliders(h)];const p=moveWithCollision(h.x,1,0,h.z+1-1,all,PLAYER_RADIUS);assert.ok(p.z<h.z+2);assert.equal(p.hitZ,false)}});
test("actual room walls stop player at all sides; only fully open door permits crossing",()=>{const h={...HOUSES[0],w:6.2,d:5.6,front:2.8,doorW:1.65,progress:0};const all=[...roomWalls(h),...doorColliders(h)];for(const [dx,dz] of [[10,0],[-10,0],[0,10],[0,-10]]){const p=moveWithCollision(h.x,h.z,dx,dz,all,PLAYER_RADIUS);assert.ok(Math.abs(p.x-h.x)<h.w/2-PLAYER_RADIUS);assert.ok(Math.abs(p.z-h.z)<h.d/2-PLAYER_RADIUS)}assert.equal(canCrossRoom(h,h.x,h.z+2.7,h.x,h.z+2.9),false);h.progress=1;assert.equal(canCrossRoom(h,h.x,h.z+2.7,h.x,h.z+2.9),true);assert.equal(canCrossRoom(h,h.x+3,h.z,h.x+3.2,h.z),false);assert.equal(canCrossRoom(h,h.x+1.5,h.z+2.7,h.x+1.5,h.z+2.9),false)});

import {farmHouses,farmRoads} from "../../../../app/world/layout.mjs";
import {farmFieldSlots,FIELD_SLOTS} from "../../../../app/professions/farmer/build.mjs";
import {pondColliders} from "../../../../app/world/pond.mjs";
import {boundaryRects,landscapeClear} from "../../../../app/world/nature.mjs";
test("Full farm house is at end of main path and keeps the original door geometry",()=>{
 const [house,storage]=farmHouses(true),roads=farmRoads(true);
 assert.equal(storage,HOUSES[1]);assert.ok(roads.some(r=>r.id==="warehouse"));assert.equal(farmHouses(false),HOUSES);
 const main=roads.find(r=>r.id==="main"),path=roads.find(r=>r.id==="farmhouse");
 assert.equal(path.x,house.x);assert.ok(house.x<main.x+main.w/2);assert.ok(path.z+path.d/2>=main.z-main.d/2);
 const h={...house,w:6.2,d:5.6,front:2.8,doorW:1.65,progress:1};
 const p=moveWithCollision(h.x,1,0,h.z,[...boundaryRects(),...roomWalls(h),...doorColliders(h)],PLAYER_RADIUS);
 assert.ok(p.z<h.z+2);assert.equal(p.hitZ,false);
});
test("Expansion land preserves six base IDs and provides six non-overlapping physical plots clear of pond, house and shared paths",()=>{
 const slots=farmFieldSlots(true);assert.equal(slots.length,12);assert.deepEqual(slots.slice(0,6),FIELD_SLOTS.slice(0,6));assert.equal(farmFieldSlots(false),FIELD_SLOTS);
 const boxes=slots.map(p=>rect(p.x,p.z,3.72,3.42));
 const shared=farmRoads(true).filter(r=>["main","farmhouse","warehouse","village-lane","pond"].includes(r.id)).map(r=>rect(r.x,r.z,r.w,r.d));
 const houses=farmHouses(true).map(h=>rect(h.x,h.z,7.4,6.8));
 for(let i=6;i<slots.length;i++){const box=boxes[i];for(let j=0;j<i;j++)assert.equal(overlaps(box,boxes[j]),false);for(const b of [...shared,...houses,...pondColliders()])assert.equal(overlaps(box,b),false);assert.equal(landscapeClear(slots[i].x,slots[i].z,.35,true),false);}
});

import {RESERVED_FIELD_SITES} from "../../../../app/professions/farmer/build.mjs";
import {workspaceRoads} from "../../../../app/professions/farmer/farm-workspaces.mjs";
test("Future fields fill vacant side blocks without changing owned slot IDs or blocking roads",()=>{
 const sites=RESERVED_FIELD_SITES,slots=farmFieldSlots(true);
 assert.equal(sites.length,19);assert.equal(slots.length,12);
 const existing=slots.map(p=>rect(p.x,p.z,3.72,3.42));
 const roads=workspaceRoads("starter",farmRoads(true));
 const lanes=roads.filter(r=>r.id.startsWith("reserve-lane-"));
 assert.equal(lanes.length,2);
 assert.equal(workspaceRoads("rancher",farmRoads(true)).filter(r=>r.id.startsWith("reserve-lane-")).length,0);
 const obstacles=[...existing,...roads.map(r=>rect(r.x,r.z,r.w,r.d)),...farmHouses(true).map(h=>rect(h.x,h.z,7.4,6.8)),...fenceRects,...pondColliders()];
 for(const site of sites){
  const box=rect(site.x,site.z,3.72,3.42);
  for(const obstacle of obstacles)assert.equal(overlaps(box,obstacle),false);
  assert.equal(landscapeClear(site.x,site.z,.35,true),false);
  assert.ok(Math.abs(site.x)+1.86<25&&Math.abs(site.z)+1.71<25);
 }
});

import {GATE_FIELD_SITES} from "../../../../app/professions/farmer/build.mjs";
import {GATE_FIELD_LANES,COOP} from "../../../../app/world/layout.mjs";
import {GRASS_PATCHES,TREES,BARN,grassPatchClear} from "../../../../app/world/nature.mjs";
test("Gate-side reserve adds seven fields without moving existing sites or blocking village travel",()=>{
 assert.equal(GATE_FIELD_SITES.length,7);
 assert.deepEqual(RESERVED_FIELD_SITES.slice(0,6),[-12.2,12.2].flatMap(x=>[-5.4,-10.2,-15].map(z=>({x,z}))));
 const roads=workspaceRoads("starter",farmRoads(true)),main=roads.find(r=>r.id==="village-lane");
 const mainBox=rect(main.x,main.z,main.w,main.d);
 const all=RESERVED_FIELD_SITES.map(p=>rect(p.x,p.z,3.72,3.42));
 const facilities=[rect(BARN.x,BARN.z,BARN.w,BARN.d),rect(COOP.x,COOP.z,COOP.w,COOP.d)];
 for(const [i,p] of GATE_FIELD_SITES.entries()){
  const b=rect(p.x,p.z,3.72,3.42);
  for(const other of all.filter((_,j)=>j!==i+6))assert.equal(overlaps(b,other),false);
  for(const other of facilities)assert.equal(overlaps(b,other),false);
  for(const grass of GRASS_PATCHES)assert.equal(overlaps(b,rect(grass.x,grass.z,1.6,1.6)),false);
  for(const tree of TREES)assert.equal(overlaps(b,rect(tree.x,tree.z,.8,.8)),false);
 }
 for(const lane of GATE_FIELD_LANES)assert.ok(overlaps(mainBox,rect(lane.x,lane.z,lane.w,lane.d)));
 assert.equal(workspaceRoads("rancher",farmRoads(true)).filter(r=>r.id.startsWith("gate-field-lane")).length,0);
});

import {EAST_MEADOW_FIELDS} from "../../../../app/professions/farmer/build.mjs";
import {EAST_MEADOW_LANES} from "../../../../app/world/layout.mjs";
import {workspaceLayerAllows} from "../../../../app/professions/farmer/farm-workspaces.mjs";
test("Eastern meadow fills the Starter-only lawn and preserves the previous 25 sites",()=>{
 assert.equal(EAST_MEADOW_FIELDS.length,6);
 assert.deepEqual(RESERVED_FIELD_SITES.slice(6,13),GATE_FIELD_SITES);
 assert.deepEqual(RESERVED_FIELD_SITES.slice(13),EAST_MEADOW_FIELDS);
 const earlier=[...farmFieldSlots(true),...RESERVED_FIELD_SITES.slice(0,13)];
 const roads=workspaceRoads("starter",farmRoads(true));
 const newRoads=EAST_MEADOW_LANES.map(r=>rect(r.x,r.z,r.w,r.d));
 const main=roads.find(r=>r.id==="main"),branch=roads.find(r=>r.id==="gate-field-lane-east");
 assert.ok(overlaps(newRoads[0],rect(main.x,main.z,main.w,main.d)));
 assert.ok(overlaps(newRoads[0],newRoads[1]));
 assert.ok(overlaps(newRoads[1],rect(branch.x,branch.z,branch.w,branch.d)));
 for(const [i,p] of EAST_MEADOW_FIELDS.entries()){
  const b=rect(p.x,p.z,3.72,3.42);
  for(const q of [...earlier,...EAST_MEADOW_FIELDS.filter((_,j)=>i!==j)])assert.equal(overlaps(b,rect(q.x,q.z,3.72,3.42)),false);
  for(const grass of GRASS_PATCHES)assert.equal(overlaps(b,rect(grass.x,grass.z,1.6,1.6)),false);
  for(const tree of TREES)assert.equal(overlaps(b,rect(tree.x,tree.z,.8,.8)),false);
 }
 assert.ok(workspaceLayerAllows("starter","starter"));
 assert.equal(workspaceLayerAllows("rancher","starter"),false);
 for(const role of ["rancher","chef","craftsman"])assert.ok(!workspaceRoads(role,farmRoads(true)).some(r=>r.id.startsWith("east-meadow")));
});

test("Relocated farmhouse excludes fixed grass patches without changing pasture IDs",()=>{assert.equal(grassPatchClear(GRASS_PATCHES[7],true),false);assert.equal(grassPatchClear(GRASS_PATCHES[7],false),true);assert.equal(grassPatchClear(GRASS_PATCHES[0],true),true);for(const h of farmHouses(true))assert.equal(grassPatchClear(h,true),false);});

test("an overlapping player can retreat from the open farmhouse door, but cannot push deeper",()=>{
 const h={x:0,z:0,w:6.2,d:5.6,front:2.8,doorW:1.65,progress:1};
 const all=[...roomWalls(h),...doorColliders(h)];
 const x=-.52,z=1.95;
 assert.equal(blocked(x,z,all,PLAYER_RADIUS),true);
 const deeper=moveWithCollision(x,z,-.1,0,all,PLAYER_RADIUS);assert.equal(deeper.x,x);assert.equal(deeper.hitX,true);
 const escaped=moveWithCollision(x,z,.8,0,all,PLAYER_RADIUS);assert.ok(escaped.x>.2);assert.equal(blocked(escaped.x,escaped.z,all,PLAYER_RADIUS),false);
 const exit=moveWithCollision(escaped.x,escaped.z,0,1.6,all,PLAYER_RADIUS);assert.ok(exit.z>3);assert.equal(canCrossRoom(h,escaped.x,escaped.z,exit.x,exit.z),true);
 const wall=moveWithCollision(0,0,4,0,all,PLAYER_RADIUS);assert.ok(wall.x<2.7);
});
test("overlap recovery never enters a second solid object or crosses a closed door",()=>{
 const a=rect(0,0,.2,2),b=rect(.65,0,.2,2);
 const p=moveWithCollision(.2,0,.6,0,[a,b],PLAYER_RADIUS);assert.equal(p.x,.2);
 const h={x:0,z:0,w:6.2,d:5.6,front:2.8,doorW:1.65,progress:0};
 assert.equal(canCrossRoom(h,0,2.7,0,2.9),false);
 const furniture=rect(2,0,1,1);const away=moveWithCollision(1.3,0,-.6,0,[furniture],PLAYER_RADIUS);assert.ok(away.x<1);assert.equal(blocked(away.x,away.z,[furniture],PLAYER_RADIUS),false);
});
