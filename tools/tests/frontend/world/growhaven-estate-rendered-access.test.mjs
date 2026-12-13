import test from "node:test";
import assert from "node:assert/strict";
import {buildEstateDecor} from "../../../../app/world/estate-decor.mjs";
import {visitLayout} from "../../../../app/world/estate-visit-layout.mjs";
import {rect,blocked} from "../../../../app/world/rooms.mjs";
import {usableOutdoorPoints,outdoorApproachClear,estateFixturePathConflicts,estateAccessFixture} from "../../../../app/world/estate-landscape.mjs";
test("real outdoor builder colliders leave all work stations accessible with full courtyard paving",()=>{
 for(const role of ["Chef","Craftsman"]){
  const layout=visitLayout(role),obstacles=layout.buildings.map(b=>rect(b.x,b.z,b.w,b.d));
  assert.equal(layout.fountain,null);
  const noop=()=>({rotation:{}}),solid=(x,z,w,d)=>obstacles.push(rect(x,z,w,d));
  const accessPaths=[],paved=[...layout.paved];
  const placed=buildEstateDecor({accessPaths,estate:layout.estate,paved,obstacles,rect,group:noop,box:noop,cyl:noop,roof:noop,plane:noop,sign:noop,flowers:(x,z,rot=0,len=1.65)=>solid(x,z,(len+.05)*Math.abs(Math.cos(rot))+.7*Math.abs(Math.sin(rot)),(len+.05)*Math.abs(Math.sin(rot))+.7*Math.abs(Math.cos(rot))),bench:(x,z)=>solid(x,z,1.75,.65),lamp:(x,z)=>solid(x,z,.42,.42),crate:(x,z,k=1)=>solid(x,z,.76*k,.76*k),barrel:(x,z)=>solid(x,z,.7,.7),fenceLine:(ax,az,bx,bz)=>solid((ax+bx)/2,(az+bz)/2,Math.abs(bx-ax)+.18,Math.abs(bz-az)+.18),pathMat:0});
  assert.deepEqual(estateFixturePathConflicts(placed,paved),[],role+" unrelated path conflicts");
  assert.ok(accessPaths.some(p=>p.accessFor.length>0));
  assert.ok(placed.some(estateAccessFixture));
  const {points}=usableOutdoorPoints(role,placed,obstacles);
  const expected=role==="Chef"?["estate-water","estate-drinks","estate-pantry"]:["estate-timber","workshop-saw","workshop-forge","workshop-storage","workshop-pickup"];
  for(const id of expected)assert.ok(points.some(p=>p.id===id),role+" missing "+id);
  // Walk along the actual paving from spawn without cutting across lawns.
  const lanes=[...layout.estate.roads,...accessPaths];
  const walk=[layout.spawn],visited=new Set();
  for(const p of walk)for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const x=p.x+dx,z=p.z+dz,key=x+","+z;
   if(visited.has(key)||blocked(x,z,obstacles,.44))continue;
   visited.add(key);
   if(lanes.some(r=>Math.abs(x-(r.ax+r.bx)/2)<=(Math.abs(r.bx-r.ax)+r.w)/2&&Math.abs(z-(r.az+r.bz)/2)<=(Math.abs(r.bz-r.az)+r.w)/2))walk.push({x,z});
  }
  for(const point of points.filter(p=>expected.includes(p.id))){
   assert.ok(walk.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<.55),"Disconnected "+point.id);
  }
  // Flood fill the real outdoor colliders from the spawn, at half-unit resolution.
  const q=[layout.spawn],seen=new Set([layout.spawn.x+","+layout.spawn.z]);
  for(let i=0;i<q.length;i++)for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const x=q[i].x+dx,z=q[i].z+dz,k=x+","+z;if(Math.abs(x)>24.5||Math.abs(z)>24.5||seen.has(k)||blocked(x,z,obstacles,.44))continue;seen.add(k);q.push({x,z});
  }
  for(const point of points){assert.ok(q.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<.65),role+" unreachable "+point.id);assert.equal(outdoorApproachClear(point.x,point.z,.5,points),false);}
 }
});

test("only the named landmark can touch its own access path",()=>{
 const landmark={kind:"teaShelter",x:4,z:8,r:2},flower={kind:"flowers",x:4,z:8,r:.5};
 const access={ax:0,az:8,bx:4,bz:8,w:2.6,accessFor:["teaShelter:4:8"]};
 assert.deepEqual(estateFixturePathConflicts([landmark,flower],[access]),[flower]);
 assert.deepEqual(estateFixturePathConflicts([landmark],[{...access,accessFor:[]}]),[landmark]);
});
