import {createPresence} from "../village-presence.mjs";
import {presenceAppearance,appearancePalette,appearanceSlots,presenceAdornments,presenceActivity,presencePose} from "../presence-appearance.mjs";
import {estateWirePosition,estateGuestPosition} from "./estate-visit-scene.mjs";
import {attachCosmeticRig} from "./cosmetic-rig-v015.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {validAddress,GNO_CHAIN_ID} from "../chain/gno-rpc.mjs";
export function estatePresenceOwner(scope){
 return scope?.realm===WORLD_V015_REALM&&scope.chainId===GNO_CHAIN_ID&&validAddress(scope.account)?scope.account:null;
}
// The actual owner can join the same anonymous room as visitors. The room
// never assigns a host badge, authenticates identity or authorizes gameplay.
export function mountOwnerEstatePresence({T,scene,edge,position,yaw,parts,adornments,activity,scope,host,button,status,presenceFactory=createPresence}){
 const doc=host.ownerDocument;
 if(!button&&!status){
  const group=doc.createElement("div");group.className="estate-presence-menu";
  button=doc.createElement("button");button.type="button";
  status=doc.createElement("span");status.setAttribute("role","status");
  group.append(button,status);host.append(group);
 }else{
  if(!button){button=doc.createElement("button");button.type="button";host.append(button);}
  if(!status){status=doc.createElement("span");status.setAttribute("role","status");host.append(status);}
 }
 button.textContent="Join estate guests";button.disabled=true;button.setAttribute("aria-pressed","false");status.textContent="Solo";
 const peers=new Map();let account=null,client=null;
 const mesh=(p,g,c,x,y,z)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m;};
 const box=(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 function peer(target){
  const node=new T.Group(),body=new T.Group();node.add(body);scene.add(node);node.position.set(target.x,0,target.z);
  const parts={top:[box(body,0,.88,0,.55,.7,.36,0x798eae)],head:[mesh(body,new T.CylinderGeometry(.33,.39,.1,12),0xdbb46a,0,1.58,0)],bottom:[],feet:[]},legs=[],arms=[];
  mesh(body,new T.SphereGeometry(.3,10,8),0xe0a879,0,1.43,0);
  for(const x of [-.15,.15]){const leg=new T.Group();leg.position.set(x,.64,0);body.add(leg);legs.push(leg);parts.bottom.push(box(leg,0,-.20,0,.22,.4,.24,0x344a51));parts.feet.push(box(leg,0,-.49,.05,.25,.15,.32,0x604936));}
  for(const x of [-.39,.39]){const arm=new T.Group();arm.position.set(x,1.1,0);body.add(arm);arms.push(arm);box(arm,0,-.24,0,.18,.44,.21,0xe2a778);}
  return {node,body,parts,legs,arms,target,yaw:null};
 }
 function remove(id,p){p.rig?.destroy();scene.remove(p.node);p.node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});peers.delete(id);}
 function update(list){
  const ids=new Set(list.map(v=>v.id));for(const [id,p] of peers)if(!ids.has(id))remove(id,p);
  for(const v of list){const target=estateGuestPosition(v,edge);let p=peers.get(v.id);if(!p){p=peer(target);peers.set(v.id,p);}p.target=target;
   p.yaw=v.appearance?v.appearance[0]*Math.PI/4:null;p.activity=presenceActivity(v.appearance);
   const a=presenceAdornments(v.appearance);if(Object.keys(a).length||p.rig){p.rig??=attachCosmeticRig(T,{body:p.body,parts:{},box,mesh});p.rig.applyAdornments(a);}
   for(const [i,slot] of appearanceSlots.entries())for(const m of p.parts[slot]){m.userData.defaultColor??=m.material.color.getHex();m.material.color.setHex(v.appearance?appearancePalette[v.appearance[i+1]]:m.userData.defaultColor);}
  }
 }
 function stop(){client?.stop();client=null;account=null;update([]);button.textContent="Join estate guests";button.setAttribute("aria-pressed","false");status.textContent="Solo";}
 button.onclick=()=>{const current=estatePresenceOwner(scope());if(!current)return;if(client?.active()){stop();return;}stop();account=current;
  client=presenceFactory({world:"v015",estateOwner:account,onVisitors:update,onStatus:message=>{status.textContent=message;button.textContent=client?.active()?"Leave estate guests":"Join estate guests";button.setAttribute("aria-pressed",String(!!client?.active()));}});client.start();};
 const hide=()=>{if(doc.hidden)stop();};doc.addEventListener("visibilitychange",hide);globalThis.addEventListener("pagehide",stop);
 return {tick(now,dt){const current=estatePresenceOwner(scope());if(account&&account!==current)stop();button.disabled=!current;if(!client?.active())return;
  const wire=estateWirePosition(position(),edge);void client.tick(wire.x,wire.z,now,presenceAppearance(yaw(),parts,adornments?.(),activity?.()??"idle"));
  for(const p of peers.values()){const k=Math.min(1,Math.max(0,dt)*3),dx=(p.target.x-p.node.position.x)*k,dz=(p.target.z-p.node.position.z)*k;p.node.position.x+=dx;p.node.position.z+=dz;const walking=Math.hypot(dx,dz)>.005;if(walking)p.node.rotation.y=Math.atan2(dx,dz);else if(p.yaw!==null)p.node.rotation.y=p.yaw;const pose=presencePose(p.activity??"idle",now,walking);p.body.rotation.x=pose.tilt;for(let i=0;i<2;i++){p.legs[i].rotation.x=pose.legs[i];p.arms[i].rotation.x=pose.arms[i];}}
 },destroy(){stop();button.onclick=null;button.disabled=true;doc.removeEventListener("visibilitychange",hide);globalThis.removeEventListener("pagehide",stop);}};
}
