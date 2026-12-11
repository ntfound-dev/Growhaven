import test from "node:test";
import assert from "node:assert/strict";
import {makeWorkRoute,routePoint,routeClear,cropOrder,workedCount,carriedWheat} from "../../../../../app/professions/farmer/workpath.mjs";
import {FIELD_SLOTS,FENCE_SLOTS,fenceBounds} from "../../../../../app/professions/farmer/build.mjs";
import {rect,moveWithCollision,PLAYER_RADIUS} from "../../../../../app/world/rooms.mjs";
test("work route visits both aisles, with no teleport or stationary work",()=>{const p=FIELD_SLOTS[1],r=makeWorkRoute(p,p.x,p.z+2);assert.ok(r.duration>4);const begin=routePoint(r,0,0);assert.ok(Math.abs(begin.x-p.x)<1e-9);const x=routePoint(r,r.approachDuration,0),mid=routePoint(r,r.approachDuration,r.duration/2),end=routePoint(r,r.approachDuration,r.duration);assert.ok(Math.hypot(x.x-mid.x,x.z-mid.z)>1);assert.ok(Math.abs(end.x-x.x)>1);assert.ok(routeClear(r,[]));assert.equal(routeClear(r,[rect(p.x,p.z+1.7,3,.2)]),false)});
test("all work lanes are reachable within each field with fences intact",()=>{const all=FENCE_SLOTS.map((_,i)=>fenceBounds(i));for(const p of FIELD_SLOTS){const r=makeWorkRoute(p,p.x,p.z);assert.equal(routeClear(r,all),true)}});
test("harvest visits each crop exactly once, basket fills then retains inventory",()=>{for(const reverse of [false,true])assert.equal(new Set(cropOrder(reverse)).size,16);const r=makeWorkRoute({x:0,z:0},0,2),w={route:r,approachElapsed:r.approachDuration,elapsed:0,action:"harvest"};assert.equal(workedCount(w),0);assert.ok(workedCount({...w,elapsed:r.duration/2})>=8);assert.equal(workedCount({...w,elapsed:r.duration}),16);assert.equal(carriedWheat(4,{...w,elapsed:r.duration}),6);assert.equal(carriedWheat(6,null),6);assert.equal(carriedWheat(0,null),0)});
test("entrance aligns with clear central farm aisle instead of a bed",()=>{const all=FENCE_SLOTS.map((_,i)=>fenceBounds(i));const p=moveWithCollision(2.35,1,0,-11.8,all,PLAYER_RADIUS);assert.ok(p.z<-10.7);for(const f of FIELD_SLOTS.slice(0,6))assert.ok(Math.abs(2.35-f.x)>1.86+PLAYER_RADIUS);});

import {chainVisualDelta} from "../../../../../app/professions/farmer/workpath.mjs";
test("submitted work completes at low frame rates without large frame jumps",()=>{
 const route=makeWorkRoute({x:0,z:0},0,2);
 let elapsed=0,approachElapsed=0,frames=0,last=routePoint(route,0,0);
 while(elapsed<route.duration-.00001&&frames<60){
  const dt=chainVisualDelta(.2),a=Math.min(dt,Math.max(0,route.approachDuration-approachElapsed));
  approachElapsed+=a;elapsed=Math.min(route.duration,elapsed+dt-a);
  const next=routePoint(route,approachElapsed,elapsed);
  assert.ok(Math.hypot(next.x-last.x,next.z-last.z)<=2.35*dt+1e-8);
  last=next;frames++;
 }
 assert.ok(elapsed>=route.duration-.00001);assert.ok(frames*.2<10);
 assert.equal(chainVisualDelta(30),.25);assert.equal(chainVisualDelta(NaN),0);assert.equal(chainVisualDelta(-1),0);
});


import {farmWorkPose,fieldWorkTargets} from "../../../../../app/professions/farmer/workpath.mjs";
test("Each crop action has a distinct articulated pose and a neutral turning pose",()=>{
 const actions=["plant","water","harvest","fertilize"];
 const poses=actions.map(a=>farmWorkPose(a,.3));
 assert.equal(new Set(poses.map(p=>JSON.stringify(p))).size,4);
 assert.ok(poses.every(p=>Object.values(p).every(Number.isFinite)));
 assert.ok(poses[0].lean>poses[1].lean&&poses[2].knee>poses[1].knee);
 assert.ok(poses[1].canX>1&&poses[1].rightElbow<0);
 assert.ok(Object.values(farmWorkPose("idle",.3)).every(v=>v===0));
});
test("Crop effects target all sixteen plants in both route directions and skip the turn",()=>{
 const plot={x:5,z:8,crops:Array.from({length:16},(_,i)=>({x:-1.2+i%4*.8,z:-1.16+Math.floor(i/4)*.77}))};
 for(const reverse of [false,true]){
  const route=makeWorkRoute(plot,5,10,reverse),indices=[];
  for(const d of [0,.753333,1.506667,2.259999,3.86,4.613333,5.366667,6.12]){
   const targets=fieldWorkTargets(plot,route,d/1.15);
   for(const p of targets){assert.equal(p.x,plot.x+plot.crops[p.index].x);assert.equal(p.z,plot.z+plot.crops[p.index].z);indices.push(p.index);}
  }
  assert.equal(new Set(indices).size,16);
  assert.deepEqual(fieldWorkTargets(plot,route,3/1.15),[]);
 }
});
