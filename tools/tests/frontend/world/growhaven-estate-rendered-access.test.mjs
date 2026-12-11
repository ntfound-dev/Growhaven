import test from "node:test";
import assert from "node:assert/strict";
import {buildEstateDecor} from "../../../../app/world/estate-decor.mjs";
import {visitLayout} from "../../../../app/world/estate-visit-layout.mjs";
import {rect,blocked} from "../../../../app/world/rooms.mjs";
import {usableOutdoorPoints,outdoorApproachClear} from "../../../../app/world/estate-landscape.mjs";
test("real outdoor builder colliders leave all work stations accessible with full courtyard paving",()=>{
 for(const role of ["Chef","Craftsman"]){
  const layout=visitLayout(role),f=layout.fountain,obstacles=[...layout.buildings.map(b=>rect(b.x,b.z,b.w,b.d)),rect(f.x,f.z,f.r*2,f.r*2)];
  const noop=()=>({rotation:{}}),solid=(x,z,w,d)=>obstacles.push(rect(x,z,w,d));
  const placed=buildEstateDecor({estate:layout.estate,paved:[...layout.paved],obstacles,rect,group:noop,box:noop,cyl:noop,roof:noop,plane:noop,sign:noop,flowers:(x,z,rot=0,len=1.65)=>solid(x,z,(len+.05)*Math.abs(Math.cos(rot))+.7*Math.abs(Math.sin(rot)),(len+.05)*Math.abs(Math.sin(rot))+.7*Math.abs(Math.cos(rot))),bench:(x,z)=>solid(x,z,1.75,.65),lamp:(x,z)=>solid(x,z,.42,.42),crate:(x,z,k=1)=>solid(x,z,.76*k,.76*k),barrel:(x,z)=>solid(x,z,.7,.7),fenceLine:(ax,az,bx,bz)=>solid((ax+bx)/2,(az+bz)/2,Math.abs(bx-ax)+.18,Math.abs(bz-az)+.18),pathMat:0});
  const {points}=usableOutdoorPoints(role,placed,obstacles);
  const expected=role==="Chef"?["estate-water","estate-drinks","estate-pantry"]:["estate-timber","workshop-saw","workshop-forge","workshop-storage","workshop-pickup"];
  for(const id of expected)assert.ok(points.some(p=>p.id===id),role+" missing "+id);
  // Flood fill the real outdoor colliders from the spawn, at half-unit resolution.
  const q=[layout.spawn],seen=new Set([layout.spawn.x+","+layout.spawn.z]);
  for(let i=0;i<q.length;i++)for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const x=q[i].x+dx,z=q[i].z+dz,k=x+","+z;if(Math.abs(x)>24.5||Math.abs(z)>24.5||seen.has(k)||blocked(x,z,obstacles,.44))continue;seen.add(k);q.push({x,z});
  }
  for(const point of points){assert.ok(q.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<.65),role+" unreachable "+point.id);assert.equal(outdoorApproachClear(point.x,point.z,.5,points),false);}
 }
});
