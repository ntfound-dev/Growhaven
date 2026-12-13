import {buildFarmWorkProps} from "../../../../../app/player/farm-work-props.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {buildFarmAvatarRig} from "../../../../../app/player/farm-avatar-rig.mjs";
import {avatarStyle} from "../../../../../app/player/player-avatar.mjs";
import {createSceneMeshes} from "../../../../../app/world/scene-meshes.mjs";
import {createReach,workEnvelope} from "../../../../../app/player/work-contact.mjs";
import {createRanchGrips} from "../../../../../app/professions/rancher/ranch-grips.mjs";
import {createRanchProps} from "../../../../../app/professions/rancher/ranch-props.mjs";
import {buildApiary} from "../../../../../app/professions/rancher/ranch-apiary.mjs";
import {EGG_OFFSETS,EGG_SCALE} from "../../../../../app/professions/rancher/ranch-hen-nest.mjs";
import {ranchWorkPose} from "../../../../../app/professions/rancher/ranch-player.mjs";
const world=node=>node.getWorldPosition(new T.Vector3());
function setup(gender){
 const player=new T.Group(),rig=buildFarmAvatarRig({T,player,avatar:avatarStyle(gender),...createSceneMeshes(T)});
 const props=createRanchProps(T,rig.elbows[0],rig.hands[1]),sounds=[];
 const grips=createRanchGrips(T,{...rig,reach:createReach(T,rig),cue:k=>sounds.push(k)});
 return {...rig,player,props,grips,sounds};
}
for(const gender of ["male","female"]){
test(gender+" Hive contacts use the current lid transform, and abort restores the cover",()=>{
 const {player,props,grips,hands,body}=setup(gender);
 const apiary=buildApiary(T,new T.Group(),()=>{}),cap=apiary.caps[0],frame=props.show("honey");
 const rest=cap.position.clone();
 player.position.copy(rest);player.position.y=0;player.position.z+=1.45;
 const start=player.position.clone();
 let gap=0;
 for(let n=14;n<81;n++){
  const u=n/100;
  apiary.setWork(0,workEnvelope(u-.14,.72,.12));
  grips.hive(cap,frame,u);
  const handle=world(cap.userData.grips[0]);
  gap=Math.max(gap,handle.distanceTo(world(hands[0])));
  if(u<=.24||u>=.76)gap=Math.max(gap,world(cap.userData.grips[1]).distanceTo(world(hands[1])));
  if(n===50){
   assert.ok(frame.visible);
   const local=body.worldToLocal(world(frame));
   assert.ok(local.x>.36,"comb should clear the face");
  }
 }
 assert.ok(gap<.025,"lid gap "+gap);
 grips.clear();apiary.setWork(-1);props.hide();
 assert.deepEqual(cap.position,rest);
 assert.equal(frame.visible,false);
 assert.equal(body.position.z,0);
 assert.deepEqual(player.position,start);
});
for(const hz of [30,60,120])test(gender+" Sequential nest transfer and cleanup at "+hz+" Hz",()=>{
 const {player,body,props,grips,sounds}=setup(gender);
 const tray=props.show("eggs"),nest=new T.Group();
 nest.position.set(0,.565,1.2);
 for(const [x,z] of EGG_OFFSETS){const egg=new T.Group();nest.add(egg);egg.position.set(x,EGG_SCALE[0],z);}
 const homes=nest.children.map(e=>e.position.clone());
 for(let n=0;n<=hz*2.2;n++){
  const u=n/(hz*2.2),pose=ranchWorkPose("eggs",u*2.2);
  body.rotation.x=pose.lean;body.position.y=pose.lower;
  grips.collect(nest,tray,u);
  if(u<.25)assert.deepEqual(nest.children[1].position,homes[1]);
 }
 const slots=nest.children.map(e=>tray.worldToLocal(world(e)));
 assert.equal(sounds.length,4);
 for(const [i,p] of slots.entries()){
  assert.ok(Math.abs(p.x)<.11&&Math.abs(p.z)<.11&&p.y>0);
  for(const other of slots.slice(i+1))assert.ok(p.distanceTo(other)>.144);
 }
 grips.clear();assert.deepEqual(nest.children.map(e=>e.position),homes);
 assert.equal(body.position.x,0);assert.equal(player.position.z,0);
});
test(gender+" Both hands follow a rotating feed container at the trough",()=>{
 const {body,props,grips,hands}=setup(gender);
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  body.rotation.set(.28,yaw,0,"YXZ");
  for(const kind of ["hen","cow"]){
   const bundle=props.show("feed",true,kind,0);
   grips.feed(bundle,.5);
   for(let i=0;i<2;i++){
    const grip=bundle.localToWorld(new T.Vector3(i?.13:-.13,0,0));
    assert.ok(world(hands[i]).distanceTo(grip)<.02);
   }
  }
 }
});
test(gender+" Cancel while an egg is in flight returns every egg to its nest",()=>{
 const {body,props,grips}=setup(gender),tray=props.show("eggs");
 const nest=new T.Group();nest.position.set(0,.565,1.2);
 for(const [x,z] of EGG_OFFSETS){const egg=new T.Group();nest.add(egg);egg.position.set(x,EGG_SCALE[0],z);}
 const homes=nest.children.map(e=>e.position.clone());
 body.rotation.x=.55;
 grips.collect(nest,tray,.23);
 assert.notDeepEqual(nest.children[0].position,homes[0]);
 grips.clear();props.hide();
 assert.equal(tray.visible,false);
 assert.deepEqual(nest.children.map(e=>e.position),homes);
});

for(const hz of [30,60,120])test(gender+" Milk grip, pail base and release at "+hz+" Hz",()=>{
 const rig=setup(gender),{player,body,grips,hands,sounds}=rig;
 const {milkPail}=buildFarmWorkProps({T,...createSceneMeshes(T),...rig});
 player.position.set(1.75,0,-15.65);
 const start=player.position.clone(),service={x:2.07,y:.44,z:-13.76};
 const shoulders=rig.arms.map(a=>a.position.clone());
 const sides=new Set();
 for(let n=0;n<=3.4*hz;n++){
  const t=n/hz,pose=ranchWorkPose("milk",t);
  body.rotation.x=pose.lean;body.position.y=pose.lower;
  const side=grips.milk(service,milkPail,t,3.4);
  if(side<0)continue;
  sides.add(side);
  const left=world(rig.knees[0]),right=world(rig.knees[1]);
  assert.ok(right.x-left.x>.60,"knees must clear the apron");
  for(const boot of rig.cosmeticParts.feet){
   boot.updateWorldMatrix(true,false);
   const bounds=new T.Box3().setFromObject(boot);
   assert.ok(Math.abs(bounds.min.y)<1e-6);
   assert.ok(Math.abs(bounds.max.y-.14)<1e-6);
  }
  const base=milkPail.localToWorld(new T.Vector3(0,-.215,.04));
  assert.ok(base.distanceTo(new T.Vector3(1.47,0,-13.73))<1e-6);
  const palm=world(hands[side]);
  assert.ok(Math.abs(palm.x-(1.365+(side?.105:-.105)))<.025);
  assert.ok(Math.abs(palm.z+13.635)<.055);
 }
 assert.equal(sides.size,2);
 assert.equal(sounds.length,8);
 grips.milk(service,milkPail,1.5,3.4);
 grips.clear();
 rig.arms.forEach((arm,i)=>assert.ok(arm.position.equals(shoulders[i])));
 assert.equal(body.position.y,0);
 for(const leg of rig.legs){
  assert.equal(leg.rotation.order,"XYZ");
  assert.equal(leg.rotation.y,0);
 }
 assert.ok(player.position.equals(start));
 assert.equal(body.position.z,0);
});
}
