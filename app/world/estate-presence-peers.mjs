import {createChatBubble} from "../village/chat-bubble.mjs";
import {avatarStyle} from "../player/player-avatar.mjs";
import {buildFarmAvatarRig} from "../player/farm-avatar-rig.mjs";
import {appearancePalette,appearanceSlots,presenceAdornments,presenceActivity,presencePose} from "../player/presence-appearance.mjs";
import {attachCosmeticRig} from "../player/cosmetic-rig-v015.mjs";
export function estateWirePosition(position,edge){
 if(!Number.isFinite(edge)||edge<=0||![position?.x,position?.z].every(Number.isFinite))throw Error("Invalid guest position");
 const bound=n=>Math.max(-11,Math.min(11,n));
 return {x:bound(position.x/edge*11),z:bound(position.z/edge*11)};
}
export function estateGuestPosition(position,edge){
 if(!Number.isFinite(edge)||edge<=0||![position?.x,position?.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=11))throw Error("Invalid guest position");
 return {x:position.x*edge/11,z:position.z*edge/11};
}

// Shared disposable rig and peer registry for both owner and visitor scenes.
export function createEstatePeers(T,scene,edge){
 const peers=new Map();let muted=false;
 const mesh=(p,g,c,x,y,z)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m;};
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 function peer(target,shirt=0x798eae){
  const node=new T.Group();scene.add(node);node.position.set(target.x,0,target.z);
  const rig=buildFarmAvatarRig({T,player:node,avatar:{...avatarStyle("male"),shirt},box,mesh,
   ball:(p,x,y,z,r,c)=>mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)});
  return {...rig,node,parts:rig.cosmeticParts,target,yaw:null,phase:0};
 }
 function remove(id,p){p.chat?.clear();p.rig?.destroy();scene.remove(p.node);p.node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});peers.delete(id);}
 function update(list){
  const ids=new Set(list.map(v=>v.id));for(const [id,p] of peers)if(!ids.has(id))remove(id,p);
  for(const v of list){const target=estateGuestPosition(v,edge);let p=peers.get(v.id);if(!p){p=peer(target);peers.set(v.id,p);}p.target=target;if(v.chatBlocked)p.chat?.clear();if(v.chat&&!muted){p.chat??=createChatBubble(T,p.node,{height:2.65});p.chat.update(v.chat);}
   p.yaw=v.appearance?v.appearance[0]*Math.PI/4:null;p.activity=presenceActivity(v.appearance);
   const a=presenceAdornments(v.appearance);if(Object.keys(a).length||p.rig){p.rig??=attachCosmeticRig(T,{body:p.body,parts:{},box,mesh,ownFactoryMaterials:true});p.rig.applyAdornments(a);}
   for(const [i,slot] of appearanceSlots.entries())for(const m of p.parts[slot]){m.userData.defaultColor??=m.material.color.getHex();m.material.color.setHex(v.appearance?appearancePalette[v.appearance[i+1]]:m.userData.defaultColor);}
  }
 }

 function pose(p,now,walking){const motion=presencePose(p.activity??"idle",now,walking);p.body.rotation.x=motion.tilt;for(let i=0;i<2;i++){p.legs[i].rotation.x=motion.legs[i];p.arms[i].rotation.x=motion.arms[i];}}
 function tick(now,dt){
  for(const p of peers.values()){p.chat?.tick(now);const k=1-Math.exp(-Math.max(0,dt)*4),dx=(p.target.x-p.node.position.x)*k,dz=(p.target.z-p.node.position.z)*k;p.node.position.x+=dx;p.node.position.z+=dz;const distance=Math.hypot(dx,dz),walking=distance>.08*dt;
   const yaw=walking?Math.atan2(dx,dz):p.yaw;
   if(yaw!==null){const delta=yaw-p.node.rotation.y;p.node.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12));}
   p.expression(now/1000);pose(p,now,walking);
   if(walking){p.phase+=distance*3.65;for(let i=0;i<2;i++)p.legs[i].rotation.x=(i?1:-1)*Math.sin(p.phase)*.58*Math.min(1,distance/(dt*3));}}
 }
 return {createLocal:gender=>{const node=new T.Group();scene.add(node);node.visible=gender==="female"||gender==="male";const rig=buildFarmAvatarRig({T,player:node,avatar:avatarStyle(gender),box,mesh,ball:(p,x,y,z,r,c)=>mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)});return {...rig,node,parts:rig.cosmeticParts};},pose,update,tick,mute(value){muted=value;if(value)for(const p of peers.values())p.chat?.clear();},clear:()=>update([])};
}
