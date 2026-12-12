import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {buildFarmAvatarRig} from "../../../../app/player/farm-avatar-rig.mjs";
import {avatarStyle} from "../../../../app/player/player-avatar.mjs";
import {createSceneMeshes} from "../../../../app/world/scene-meshes.mjs";
import {createReach} from "../../../../app/player/work-contact.mjs";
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
