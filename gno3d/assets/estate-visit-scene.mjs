import {createPresence} from "../village-presence.mjs";
import {appearancePalette,presenceAppearance,presenceActivity,presencePose} from "../presence-appearance.mjs";
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {validAddress} from "../chain/gno-rpc.mjs";
import {CROPS} from "../crops.mjs";
import {worldInput,stick} from "../controls.mjs";
import {visitLayout,visitPositions,visitObstacles,visitCollision} from "./estate-visit-layout.mjs";

const fields={Farmer:"plots",Rancher:"animals",Chef:"jobs",Craftsman:"jobs"};
export function validVisitScene(view,account,owner){
 return !!(view&&validAddress(account)&&validAddress(owner)&&account!==owner&&view.realm===WORLD_V015_REALM&&view.visitor===account&&view.owner===owner&&view.access==="visitor"&&view.canProduce===false&&Object.hasOwn(fields,view.role)&&Number.isSafeInteger(view.height)&&view.height>0&&Array.isArray(view.visual?.[fields[view.role]]));
}
// Stable grid of public snapshot markers; no production or wallet actions.
export function visitCells(view){
 return visitPositions(view);
}
export function visitMove(position,input,dt,edge){
 const {x,z}=worldInput(input.x,input.y,0),step=Math.min(.05,Math.max(0,dt))*4;
 return {x:Math.max(-edge,Math.min(edge,position.x+x*step)),z:Math.max(-edge,Math.min(edge,position.z+z*step))};
}
// Same bounded normalized coordinates on both ends; the guest room cannot
// publish a wallet address or change the visited estate's state.
export function estateWirePosition(position,edge){
 if(!Number.isFinite(edge)||edge<=0||![position?.x,position?.z].every(Number.isFinite))throw Error("Invalid guest position");
 const bound=n=>Math.max(-11,Math.min(11,n));
 return {x:bound(position.x/edge*11),z:bound(position.z/edge*11)};
}
export function estateGuestPosition(position,edge){
 if(!Number.isFinite(edge)||edge<=0||![position?.x,position?.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=11))throw Error("Invalid guest position");
 return {x:position.x*edge/11,z:position.z*edge/11};
}
export async function mountVisitScene(dialog,view,{isCurrent,onInvalid,presenceFactory=createPresence}){
 const T=await import("three");
 if(!isCurrent())return null;
 const host=dialog.querySelector(".visit-canvas"),pad=dialog.querySelector(".visit-pad");
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
 const scene=new T.Scene();scene.background=new T.Color(0xdce7ca);
 const camera=new T.PerspectiveCamera(46,1,.1,100);
 scene.add(new T.HemisphereLight(0xfff1d8,0x657b55,2.2));
 const light=new T.DirectionalLight(0xffefd4,2);light.position.set(8,16,12);scene.add(light);
 const layout=visitLayout(view.role),edge=layout.edge,obstacles=visitObstacles(layout);
 function mesh(geo,color,x,y,z,parent=scene){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);parent.add(m);return m;
 }
 const box=(w,h,d,c,x,y,z,parent)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,parent);
 const ball=(r,c,x,y,z,parent)=>mesh(new T.SphereGeometry(r,10,8),c,x,y,z,parent);
 box(edge*2+1,.2,edge*2+1,0x8da96c,0,-.12,0);
 for(const r of layout.roads){const road=box(r.w,.035,r.d,0xd4bc8d,r.x,.015,r.z);road.rotation.y=r.yaw??0;}
 for(const b of layout.buildings){
  const work=b.kind==="chef"||b.kind==="craftsman";
  box(b.w,.18,b.d,0xb99b73,b.x,.09,b.z);
  if(work){
   box(b.w,1.8,.2,0xd8bc93,b.x,.9,b.z-b.d/2);
   for(const side of [-1,1])box(.2,1.8,b.d,0xd8bc93,b.x+side*b.w/2,.9,b.z);
  }else{
   box(b.w,2.6,b.d,0xe7d3af,b.x,1.3,b.z);
   const roof=mesh(new T.CylinderGeometry(0,1,1,4),b.kind==="warehouse"?0x657b79:0xa56b4a,b.x,3.1,b.z);
   roof.rotation.y=Math.PI/4;roof.scale.set(b.w/Math.SQRT2+.4,1.4,b.d/Math.SQRT2+.4);
   box(1.1,1.8,.12,0x805a3a,b.x,.9,b.z+b.d/2+.07);
  }
 }
 for(const d of layout.districts)box(d.w,.06,d.d,0xb6c38a,d.x,.03,d.z);
 for(const f of layout.fences??[]){
  box(f.w,.14,f.d,0x9a704a,f.x,.35,f.z);
  box(f.w,.14,f.d,0x9a704a,f.x,.86,f.z);
  const length=Math.max(f.w,f.d),steps=Math.max(1,Math.ceil(length/2.2));
  for(let i=0;i<=steps;i++){const offset=length*(i/steps-.5);box(.20,1.05,.20,0x79563b,f.x+(f.w>f.d?offset:0),.52,f.z+(f.d>f.w?offset:0));}
 }
 for(const f of layout.fixtures??[]){
  if(f.kind==="henHouse"){box(f.w,1.4,f.d,0xe5c89c,f.x,.7,f.z);box(f.w+.4,.22,f.d+.4,0x956342,f.x,1.5,f.z);}
  else{box(f.w,.45,f.d,0x88613f,f.x,.225,f.z);box(f.w*.85,.035,f.d*.74,f.kind==="water"?0x83c8e4:0xd7ad58,f.x,.46,f.z);}
 }
 // Confirmed snapshot markers on shared map coordinates, not live host activity.
 let snapshotGroup=null,snapshotHeight=0,snapshotKey=null;
 function disposeGroup(group){group?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});group?.removeFromParent();}
 function drawSnapshot(next){
  const cells=visitCells(next),group=new T.Group();
  const drawBox=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,group),drawBall=(r,c,x,y,z)=>ball(r,c,x,y,z,group),drawMesh=(g,c,x,y,z)=>mesh(g,c,x,y,z,group);
  const jobRole=next.role==="Chef"||next.role==="Craftsman";
  try{for(const {entry,x,z} of cells){
  if(next.role==="Farmer"){
   drawBox(2.25,.18,2.25,entry.watered?0x765133:0x9d7046,x,.09,z);
   if(entry.item){const color=CROPS[String(entry.item).toLowerCase()]?.color??0x79a75d;
    for(const dx of [-.62,0,.62])for(const dz of [-.62,.62]){
     drawBox(.08,.45,.08,0x54813e,x+dx,.38,z+dz);
     drawBall(.20,color,x+dx,.64,z+dz);
    }
   }
  }else if(next.role==="Rancher"){
   drawBox(2.3,.12,2.3,0xaac17e,x,.06,z);
   const kind=String(entry.kind??"").toLowerCase(),hen=/hen|chicken/.test(kind),bee=/bee|hive|colony/.test(kind);
   if(bee){for(let i=0;i<3;i++)drawBox(.84,.24,.65,0xd2a651,x,.2+i*.24,z);}
   else if(hen){drawBall(.31,0xf4e8c9,x,.34,z);drawBall(.17,0xeed8a0,x,.64,z-.17);drawBall(.08,0xb64a3e,x,.79,z-.17);}
   else{drawBox(1.05,.58,.61,0xe9dcc3,x,.58,z);drawBox(.4,.43,.44,0xb58b64,x+.66,.72,z);for(const dx of [-.35,.35])for(const dz of [-.21,.21])drawBox(.13,.37,.13,0x795740,x+dx,.2,z+dz);}
  }else if(jobRole){
   drawBox(2,.15,1.6,0xdec39c,x,.07,z);drawBox(1.55,.15,.75,0x88613f,x,.88,z);
   for(const dx of [-.6,.6])drawBox(.15,.8,.56,0x765237,x+dx,.42,z);
   if(next.role==="Chef"){drawMesh(new T.CylinderGeometry(.35,.25,.26,12),0x737b75,x,1.08,z);drawBall(.15,0xd8aa63,x,1.23,z);}
   else{drawBox(.65,.24,.35,0x65727a,x,1.08,z);drawBox(.14,.16,.65,0xa47645,x+.45,1.05,z);}
  }
 }
  }catch(e){disposeGroup(group);throw e;}
  return group;
 }
 function refresh(next){
  if(!validVisitScene(next,view.visitor,view.owner)||next.role!==view.role||next.height<snapshotHeight)throw Error("Invalid estate snapshot update");
  const key=JSON.stringify(next.visual);
  if(key!==snapshotKey){const group=drawSnapshot(next);scene.add(group);disposeGroup(snapshotGroup);snapshotGroup=group;snapshotKey=key;}
  snapshotHeight=next.height;return snapshotHeight;
 }
 refresh(view);
 function guestRig(shirt){
  const node=new T.Group();scene.add(node);
  const top=box(.46,.63,.32,shirt,0,.77,0,node);ball(.27,0xe1b28a,0,1.34,0,node);
  const head=mesh(new T.CylinderGeometry(.29,.35,.10,12),0xdbb46a,0,1.56,0,node);
  const bottom=[],feet=[],arms=[],legs=[];
  for(const x of [-.14,.14]){
   const leg=new T.Group();leg.position.set(x,.46,0);node.add(leg);legs.push(leg);
   bottom.push(box(.19,.36,.23,0x344a51,0,-.16,0,leg));feet.push(box(.21,.14,.29,0x604936,0,-.39,.04,leg));
  }
  for(const x of [-.32,.32]){const arm=new T.Group();arm.position.set(x,1.02,0);node.add(arm);arms.push(arm);box(.17,.36,.19,0xe1b28a,0,-.19,0,arm);}
  return {node,legs,arms,parts:{top:[top],head:[head],bottom,feet}};
 }
 function pose(rig,now,moving){
  const p=presencePose(rig.activity??"idle",now,moving);rig.node.rotation.x=p.tilt;rig.legs.forEach((leg,i)=>{leg.rotation.x=p.legs[i];rig.arms[i].rotation.x=p.arms[i];});
 }
 const local=guestRig(0x376c70),player=local.node;
 const guests=new Map(),join=dialog.querySelector(".visit-presence-toggle"),presenceNote=dialog.querySelector(".visit-presence-status");
 function removeGuest(id,guest){scene.remove(guest.node);guest.node.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});guests.delete(id);}
 function updateGuests(list){
  const ids=new Set(list.map(v=>v.id));for(const [id,g] of guests)if(!ids.has(id))removeGuest(id,g);
  for(const v of list){
   const target=estateGuestPosition(v,edge-.5);let g=guests.get(v.id);
   if(!g){g=guestRig(0x798eae);g.node.position.set(target.x,0,target.z);guests.set(v.id,g);}
   g.target=target;g.yaw=v.appearance?v.appearance[0]*Math.PI/4:null;g.activity=presenceActivity(v.appearance);
   if(v.appearance)for(const [i,slot] of ["top","bottom","head","feet"].entries())for(const m of g.parts[slot])m.material.color.setHex(appearancePalette[v.appearance[i+1]]);
  }
 }
 const presence=presenceFactory({world:"v015",estateOwner:view.owner,onVisitors:updateGuests,onStatus:message=>{
  presenceNote.textContent=message;join.textContent=presence.active()?"Leave shared guests":"Join shared guests";join.setAttribute("aria-pressed",String(presence.active()));
 }});
 join.onclick=()=>{if(isCurrent())presence.active()?presence.stop():presence.start();};
 join.disabled=false;
 const leavePresence=()=>{if(presence.active())presence.stop();};
 const hide=()=>{clear();if(document.hidden)leavePresence();};
 player.position.set(layout.spawn.x,0,layout.spawn.z);
 const keys=new Set();let analog={x:0,y:0},pointer=null,frame=0,last=performance.now(),disposed=false;
 const keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 const key=(e,down)=>{const k=keyMap[e.key];if(!k)return;e.preventDefault();e.stopPropagation();down?keys.add(k):keys.delete(k);};
 const down=e=>key(e,true),up=e=>key(e,false),clear=()=>{keys.clear();analog={x:0,y:0};pointer=null;};
 const pointerMove=e=>{if(e.pointerId!==pointer)return;const r=pad.getBoundingClientRect();analog=stick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width/2);};
 const pointerDown=e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);pointerMove(e);};
 const pointerUp=e=>{if(e.pointerId===pointer)clear();};
 function resize(){const r=host.getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
 function loop(now){
  if(disposed)return;
  if(!isCurrent()){onInvalid();return;}
  const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden){frame=requestAnimationFrame(loop);return;}
  const input={x:Number(keys.has("right"))-Number(keys.has("left"))+analog.x,y:Number(keys.has("down"))-Number(keys.has("up"))+analog.y};
  const next=visitCollision(player.position,visitMove(player.position,input,dt,edge-.5),obstacles),moving=Math.hypot(next.x-player.position.x,next.z-player.position.z)>.0001;
  player.position.x=next.x;player.position.z=next.z;
  if(moving)player.rotation.y=Math.atan2(input.x,input.y);
  pose(local,now,moving);
  const wire=estateWirePosition(player.position,edge-.5);
  void presence.tick(wire.x,wire.z,now,presenceAppearance(player.rotation.y,local.parts));
  for(const g of guests.values()){
   const k=Math.min(1,dt*3),dx=(g.target.x-g.node.position.x)*k,dz=(g.target.z-g.node.position.z)*k;
   g.node.position.x+=dx;g.node.position.z+=dz;
   const moving=Math.hypot(dx,dz)>.005;if(moving)g.node.rotation.y=Math.atan2(dx,dz);else if(g.yaw!==null)g.node.rotation.y=g.yaw;
   pose(g,now,moving);
  }
  camera.position.set(next.x,8,next.z+10);camera.lookAt(next.x,0,next.z);
  renderer.render(scene,camera);frame=requestAnimationFrame(loop);
 }
 host.append(renderer.domElement);renderer.domElement.setAttribute("aria-label","Read-only estate snapshot in 3D");
 dialog.addEventListener("keydown",down);dialog.addEventListener("keyup",up);
 window.addEventListener("blur",clear);document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",leavePresence);
 pad.addEventListener("pointerdown",pointerDown);pad.addEventListener("pointermove",pointerMove);pad.addEventListener("pointerup",pointerUp);pad.addEventListener("pointercancel",pointerUp);pad.addEventListener("lostpointercapture",pointerUp);
 const observer=new ResizeObserver(resize);observer.observe(host);resize();frame=requestAnimationFrame(loop);
 return {refresh,destroy(){if(disposed)return;disposed=true;leavePresence();join.onclick=null;join.disabled=true;cancelAnimationFrame(frame);observer.disconnect();dialog.removeEventListener("keydown",down);dialog.removeEventListener("keyup",up);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",leavePresence);pad.removeEventListener("pointerdown",pointerDown);pad.removeEventListener("pointermove",pointerMove);pad.removeEventListener("pointerup",pointerUp);pad.removeEventListener("pointercancel",pointerUp);pad.removeEventListener("lostpointercapture",pointerUp);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();}};
}
