import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {buildFarmAvatarRig} from "../../../../app/player/farm-avatar-rig.mjs";
import {avatarStyle} from "../../../../app/player/player-avatar.mjs";
import {createSceneMeshes} from "../../../../app/world/scene-meshes.mjs";
import {buildFarmWorkProps} from "../../../../app/player/farm-work-props.mjs";
import {createCanGrip,createReach} from "../../../../app/player/work-contact.mjs";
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
