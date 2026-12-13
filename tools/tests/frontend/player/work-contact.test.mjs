import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {buildFarmAvatarRig} from "../../../../app/player/farm-avatar-rig.mjs";
import {avatarStyle} from "../../../../app/player/player-avatar.mjs";
import {createSceneMeshes} from "../../../../app/world/scene-meshes.mjs";
import {buildFarmWorkProps} from "../../../../app/player/farm-work-props.mjs";
import {createCanGrip,createScatterGrip,scatterMarker,createHarvestTransfer,createReach} from "../../../../app/player/work-contact.mjs";
import {updateFarmWalk} from "../../../../app/player/farm-walk-motion.mjs";

function actor(gender){
 const player=new T.Group();
 player.position.set(-3,.1,6);
 player.rotation.y=1.3;
 return buildFarmAvatarRig({T,player,avatar:avatarStyle(gender),...createSceneMeshes(T)});
}
for(const gender of ["female","male"])test(gender+" grip respects turned parent, lean and maximum reach",()=>{
 const rig=actor(gender),reach=createReach(T,rig);
 rig.body.rotation.x=.45;
 for(const i of [0,1]){
  const target=rig.body.localToWorld(new T.Vector3(i?.19:-.19,.87,.29));
  reach(i,target);
  const at=()=>rig.hands[i].getWorldPosition(new T.Vector3());
  assert.ok(at().distanceTo(target)<1e-6);
  reach(i,target.set(15,4,-12));
  assert.ok(Math.abs(rig.arms[i].getWorldPosition(new T.Vector3()).distanceTo(at())-.5)<.001);
 }
});
test("same displacement gives the same gait phase at 30, 60 and 120 Hz",()=>{
 const phases=[30,60,120].map(fps=>{
  const rig=actor("male");let elapsed=0;
  for(let n=0;n<fps;n++)elapsed=updateFarmWalk({...rig,elapsed,dt:1/fps,speed:4,oldX:4*n/fps,oldZ:0,next:{x:4*(n+1)/fps,z:0}});
  return elapsed;
 });
 assert.ok(phases[0]>0&&Math.max(...phases)-Math.min(...phases)<1e-6);
});
test("Watering grips stay attached and the spout points down the row in both directions",()=>{
 const rig=actor("female"),{body,hands}=rig;
 const props=buildFarmWorkProps({T,...createSceneMeshes(T),...rig});
 const {can,canGrip,supportGrip,spout}=props;
 const controller=createCanGrip(T,{...rig,...props,reach:createReach(T,rig)});
 const at=node=>node.getWorldPosition(new T.Vector3());
 const rest=can.position.clone();
 for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  body.rotation.set(.16,angle,0);
  for(let i=0;i<60;i++){
   controller.pour(i/30,1);
   assert.ok(at(canGrip).distanceTo(at(hands[1]))<1e-6);
   assert.ok(at(supportGrip).distanceTo(at(hands[0]))<.015);
   const stream=at(spout).sub(at(can));
   assert.ok(stream.y<0);
   assert.ok(stream.x*Math.sin(angle)+stream.z*Math.cos(angle)>.4);
  }
 }
 controller.reset();
 assert.deepEqual(can.position,rest);
 assert.equal(can.quaternion.angleTo(new T.Quaternion()),0);
});

test("Moving palm and basket remain harvest endpoints across frame rates",()=>{
 const {body,hands}=actor("male"),basket=new T.Group();
 body.add(basket);basket.position.set(0,.79,-.37);
 const transfer=createHarvestTransfer(T,hands[0],basket);
 const p=new T.Vector3(),origin=new T.Vector3(0,.42,.3),target=new T.Vector3();
 for(const fps of [30,60,120]){
  for(let i=0;i<=fps;i++){
   const t=i/fps;
   body.rotation.set(.3*t,Math.PI*t,0);
   transfer(p,origin,t);
   if(!i)assert.ok(p.equals(origin));
   if(t>=.35&&t<=.62)assert.ok(p.distanceTo(hands[0].getWorldPosition(target))<1e-6);
   if(i===fps)assert.ok(p.distanceTo(basket.localToWorld(target.set(0,.32,0)))<1e-6);
  }
 }
});

for(const gender of ["female","male"])test(gender+" scatters only on outward swings",()=>{
 const rig=actor(gender),props=buildFarmWorkProps({T,...createSceneMeshes(T),...rig});
 const grip=createScatterGrip(T,{...rig,reach:createReach(T,rig)});
 for(const fps of [30,60,120])for(const pouch of [props.seedPouch,props.fertilizerPouch]){
  let last=-1,count=0;
  for(let i=0;i<fps;i++){
   const t=i/fps;
   grip(pouch,t,1);
   if(scatterMarker(t)<=last)continue;
   last=scatterMarker(t);count++;
   const wrist=rig.hands[1].getWorldPosition(new T.Vector3());
   assert.ok(rig.body.worldToLocal(wrist).x>.23);
  }
  assert.equal(count,2);
 }
});
