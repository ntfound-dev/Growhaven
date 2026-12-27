import {mountFarmMeadow} from "./farm-meadow.mjs";
import {farmerRoads} from "../professions/farmer/farm-workspaces.mjs";
import {createChatBubble} from "../village/chat-bubble.mjs";
import {mountLocalChat} from "../village/local-chat.mjs";
import {landscapeProfile,landscapeTreeVariant} from "./landscape-profile.mjs";
import {buildFarmCottage} from "./farm-cottage.mjs";
import {buildEstateHome} from "./estate-home.mjs";
import {createFarmFoodModels} from "./farm-food-models.mjs";
import {createGableRoof} from "./scene-meshes.mjs";
import {makeAtmosphere,distantWoodland,seeded} from "./environment.mjs";
import {treeKind,buildCanopy,buildTreeTrunk,groundCoverSites,buildGroundCover} from "./vegetation.mjs";
import {mountNightLighting,buildPlotLantern,roadsideLampSites,buildRoadLantern} from "./night-lighting.mjs";
import {createPresence} from "../village/village-presence.mjs";
import {presenceAppearance} from "../player/presence-appearance.mjs";
import {estateWirePosition,estateGuestPosition,createEstatePeers} from "./estate-presence-peers.mjs";
export {estateWirePosition,estateGuestPosition};
import {WORLD_V015_REALM} from "../chain/onboarding-v015.mjs";
import {validAddress} from "../chain/gno-rpc.mjs";
import {validStellarAccount} from "../chain/estate-visit-stellar.mjs";
import {createFieldVisuals} from "../professions/farmer/field-visuals.mjs";
import {fieldVisualCrop} from "../professions/farmer/unified-fields.mjs";
import {growth} from "../professions/farmer/farm.mjs";
import {createWorldGround,createWorldRoads,createWorldVisuals} from "./world-visuals.mjs";
import {landscapeClear} from "./nature.mjs";
import {blocked,rect} from "./rooms.mjs";
import {worldInput,stick} from "../ui/controls.mjs";
import {visitLayout,visitPositions,visitObstacles,visitCollision} from "./estate-visit-layout.mjs";
import {mountEstatePaths} from "./estate-paths.mjs";
import {mountVisitEstateDecor} from "./estate-visit-decor.mjs";

const fields={Farmer:"plots",Rancher:"animals",Chef:"jobs",Craftsman:"jobs"};
export function validVisitScene(view,account,owner){
 const gno=validAddress(account)&&validAddress(owner)&&view?.realm===WORLD_V015_REALM;
 const stellar=validStellarAccount(account)&&validStellarAccount(owner)&&view?.realm==="stellar";
 return !!((gno||stellar)&&view&&account!==owner&&view.visitor===account&&view.owner===owner&&view.access==="visitor"&&view.canProduce===false&&Object.hasOwn(fields,view.role)&&Number.isSafeInteger(view.height)&&view.height>0&&Array.isArray(view.visual?.[fields[view.role]]));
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
export async function mountVisitScene(dialog,view,{isCurrent,onInvalid,gender=null,presenceFactory=createPresence}){
 const T=await import("three");
 if(!isCurrent())return null;
 const host=dialog.querySelector(".visit-canvas"),pad=dialog.querySelector(".visit-pad");
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
 const scene=new T.Scene();
 const {camera,hemisphere,sun:light,resizeCamera}=createWorldVisuals(T,scene,renderer,{mobile:true});
 const layout=visitLayout(view.role),edge=layout.edge,obstacles=visitObstacles(layout);
 const landscape=landscapeProfile(view.role);renderer.domElement.dataset.landscape=landscape.id;
 const atmosphere=makeAtmosphere(T,scene,{role:landscape.id,mobile:true,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,sun:light,hemisphere});
 function mesh(geo,color,x,y,z,parent=scene){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 const box=(w,h,d,c,x,y,z,parent)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,parent);
 const ball=(r,c,x,y,z,parent)=>mesh(new T.SphereGeometry(r,10,8),c,x,y,z,parent);
 const ground=createWorldGround(T,scene,renderer);
 ground.material.color.setHex(landscape.grass);
 if(view.role==="Rancher")createWorldRoads(T,scene,renderer,layout.roads);
 const meadow=view.role==="Farmer"?mountFarmMeadow({
  T,scene,renderer,rand:seeded(121),mobileRender:true,fullMode:true,reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches
 }):null;
 const homeGroup=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;};
 const homeMesh=(p,geo,c,x,y,z)=>mesh(geo,c,x,y,z,p),homeBox=(p,x,y,z,w,h,d,c)=>box(w,h,d,c,x,y,z,p),homeBall=(p,x,y,z,r,c)=>ball(r,c,x,y,z,p);
 const food=createFarmFoodModels({T,box:homeBox,mesh:homeMesh,ball:homeBall}),roof=createGableRoof(T,homeMesh);
 for(const b of layout.buildings){
  if(b.kind==="home"||b.kind==="warehouse"){
   if(layout.estate)buildEstateHome({T,room:b,g:homeGroup(b.x,b.z),box:homeBox,roof,rect:(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}),obstacles:[],chef:view.role==="Chef"});
   else{const room=buildFarmCottage({T,group:homeGroup,box:homeBox,mesh:homeMesh,ball:homeBall,scene,...food,v012Mode:false},b.x,b.z,b.name,b.kind==="warehouse");for(const entries of Object.values(room.stored??{}))for(const item of entries)item.visible=false;}
   continue;
  }
  // Read-only workplaces keep their simplified public snapshot shell;
  // no private interior state or production controls are instantiated.
  box(b.w,.18,b.d,0xb99b73,b.x,.09,b.z);
  box(b.w,1.8,.2,0xd8bc93,b.x,.9,b.z-b.d/2);
  for(const side of [-1,1])box(.2,1.8,b.d,0xd8bc93,b.x+side*b.w/2,.9,b.z);
 }
 for(const d of layout.districts){box(d.w,.06,d.d,0xb6c38a,d.x,.03,d.z);const root=homeGroup(d.x,d.z);buildPlotLantern(T,root,homeMesh,homeBox,d.w/2-.45,-d.d/2+.45,"rancher:"+d.id);}
 if(layout.estate)for(const b of layout.buildings.filter(b=>b.kind!=="home"))for(const side of [-1,1]){const root=homeGroup(b.x+side*(b.w/2-.24),b.z-b.d/2+.22);buildPlotLantern(T,root,homeMesh,homeBox,0,0,view.role.toLowerCase()+":work:"+side);}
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
 if(layout.estate){
  const paths=[];
  mountVisitEstateDecor(T,scene,layout,obstacles,paths);
  mountEstatePaths(T,scene,renderer,layout.estate.roads.concat(paths));
 }
 if(!layout.estate){
  const clear=(x,z,r)=>landscapeClear(x,z,r,true)&&!blocked(x,z,obstacles,r)&&Math.hypot(x-layout.spawn.x,z-layout.spawn.z)>1.4;
  for(const {x,z} of roadsideLampSites(layout.roads,clear)){
   buildRoadLantern(T,homeGroup(x,z),homeMesh,homeBox);
   obstacles.push(rect(x,z,.56,.56));
  }
  buildGroundCover(T,scene,groundCoverSites({edge,count:64,clear,flowerRate:landscape.flowerRate}));
 }
 const plantMesh=(p,geo,c,x,y,z)=>mesh(geo,c,x,y,z,p);
 for(let i=0;i<16;i++){const a=i*Math.PI/8,r=edge+1.6,root=new T.Group(),kind=treeKind(landscapeTreeVariant(landscape,i));root.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(root);buildTreeTrunk(T,root,plantMesh,kind,i);const crown=new T.Group();root.add(crown);crown.position.y=kind.height*.72;buildCanopy(T,crown,plantMesh,kind,{mobile:true,variant:i});}
 distantWoodland(T,scene,edge,landscape.id);const nightLighting=mountNightLighting(T,scene,{mobile:true});
 // Confirmed snapshot markers on shared map coordinates, not live host activity.
 let snapshotGroup=null,snapshotHeight=0,snapshotKey=null;
 let updateGrowth=null,nextGrowthCheck=0;
 function disposeGroup(group){group?.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});group?.removeFromParent();}
 function drawSnapshot(next){
  const cells=visitCells(next),group=new T.Group(),plants=[];
  const drawBox=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,group),drawBall=(r,c,x,y,z)=>ball(r,c,x,y,z,group),drawMesh=(g,c,x,y,z)=>mesh(g,c,x,y,z,group);
  const jobRole=next.role==="Chef"||next.role==="Craftsman";
  const fields=next.role==="Farmer"&&cells.length?createFieldVisuals({
   T,renderer,mat:color=>new T.MeshStandardMaterial({color}),box:homeBox,mesh:homeMesh,rand:seeded(5317)
  }):null;
  try{
   if(next.role==="Farmer")createWorldRoads(T,group,renderer,farmerRoads(layout.roads,cells));
   for(const {entry,x,z} of cells){
    if(fields){
     const root=new T.Group();root.position.set(x,0,z);group.add(root);
     const bed=fields.bed(root);
     if(entry.watered)for(const part of [bed.soil,...bed.rows])part.material=fields.wetSoil;
     buildPlotLantern(T,root,homeMesh,homeBox,1.70,-1.56,"farmer:plot:"+entry.slot);
     if(entry.item){
      const crop=fieldVisualCrop(entry.item);
      const plant={crop,planted:entry.started?entry.started*1000:undefined,ready:entry.ready*1000,watered:entry.watered};
      const indices=bed.crops.map((_,i)=>i);
      let previous=-1;
      plants.push(now=>{
       const stage=growth(plant,now);
       if(stage!==previous)fields.render(bed,crop,stage,indices);
       previous=stage;
      });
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
   const update=now=>{for(const draw of plants)draw(now);};
   update(Date.now());
   updateGrowth=plants.length?update:null;
  }catch(e){disposeGroup(group);throw e;}
  return group;
 }
 function refresh(next){
  if(!validVisitScene(next,view.visitor,view.owner)||next.role!==view.role||next.height<snapshotHeight)throw Error("Invalid estate snapshot update");
  const key=JSON.stringify(next.visual);
  if(key!==snapshotKey){const group=drawSnapshot(next);scene.add(group);disposeGroup(snapshotGroup);snapshotGroup=group;snapshotKey=key;nightLighting.invalidate();}
  snapshotHeight=next.height;return snapshotHeight;
 }
 refresh(view);
 const peers=createEstatePeers(T,scene,edge-.5),local=peers.createLocal(gender),player=local.node;
 const join=dialog.querySelector(".visit-presence-toggle"),presenceNote=dialog.querySelector(".visit-presence-status");
 const bubble=createChatBubble(T,player);
 let verifiedChat=false;
 const stellarVisit=view.realm==="stellar";
 if(stellarVisit){join.hidden=true;presenceNote.hidden=true;}
 const composer=stellarVisit?{sync(){},destroy(){}}:mountLocalChat(join.parentElement,{client:()=>presence,onIdentity:value=>{verifiedChat=value;},onMute:value=>peers.mute(value)});
 const presence=stellarVisit?{start(){},stop(){},tick(){},active:()=>false}:presenceFactory({world:"v015",estateOwner:view.owner,identityWallet:()=>verifiedChat?view.visitor:null,onVisitors:peers.update,onChat:message=>{if(message)bubble.update(message);else bubble.clear();},onStatus:message=>{composer.sync();
  presenceNote.textContent=message;join.textContent=presence.active()?"Leave shared guests":"Join shared guests";join.setAttribute("aria-pressed",String(presence.active()));
 }});
 join.onclick=()=>{if(isCurrent()&&!stellarVisit)presence.active()?presence.stop():presence.start();};
 join.disabled=stellarVisit;
 const leavePresence=()=>{if(presence.active())presence.stop();};
 const hide=()=>{clear();if(document.hidden)leavePresence();};
 player.position.set(layout.spawn.x,0,layout.spawn.z);
 const keys=new Set();let analog={x:0,y:0},pointer=null,frame=0,last=performance.now(),disposed=false;
 const keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 const key=(e,down)=>{if(["INPUT","TEXTAREA","BUTTON"].includes(e.target?.tagName))return;const k=keyMap[e.key];if(!k)return;e.preventDefault();e.stopPropagation();down?keys.add(k):keys.delete(k);};
 const down=e=>key(e,true),up=e=>key(e,false),clear=()=>{keys.clear();analog={x:0,y:0};pointer=null;};
 const pointerMove=e=>{if(e.pointerId!==pointer)return;const r=pad.getBoundingClientRect();analog=stick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width/2);};
 const pointerDown=e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);pointerMove(e);};
 const pointerUp=e=>{if(e.pointerId===pointer)clear();};
 function resize(){const r=host.getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);resizeCamera(r.width,r.height);}
 function loop(now){
  if(disposed)return;
  if(!isCurrent()){onInvalid();return;}
  const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden){frame=requestAnimationFrame(loop);return;}
  const input={x:Number(keys.has("right"))-Number(keys.has("left"))+analog.x,y:Number(keys.has("down"))-Number(keys.has("up"))+analog.y};
  const next=visitCollision(player.position,visitMove(player.position,input,dt,edge-.5),obstacles),moving=Math.hypot(next.x-player.position.x,next.z-player.position.z)>.0001;
  player.position.x=next.x;player.position.z=next.z;
  if(moving)player.rotation.y=Math.atan2(input.x,input.y);
  peers.pose(local,now,moving);
  const wire=estateWirePosition(player.position,edge-.5);
  void presence.tick(wire.x,wire.z,now,()=>presenceAppearance(player.rotation.y,local.parts));
  peers.tick(now,dt);bubble.tick(now);
  camera.position.set(next.x,5.7,next.z+6.8);camera.lookAt(next.x,.62,next.z-1.6);
  if(updateGrowth&&now>=nextGrowthCheck){
   updateGrowth(Date.now());
   nextGrowthCheck=now+500;
  }
  meadow?.meadowWind(now/1000);
  const sky=atmosphere.update(camera,now/1000,{dt,player:player.position});nightLighting.update(sky,player.position,now);renderer.render(scene,camera);frame=requestAnimationFrame(loop);
 }
 host.append(renderer.domElement);renderer.domElement.setAttribute("aria-label","Read-only estate snapshot in 3D");
 dialog.addEventListener("keydown",down);dialog.addEventListener("keyup",up);
 window.addEventListener("blur",clear);document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",leavePresence);
 pad.addEventListener("pointerdown",pointerDown);pad.addEventListener("pointermove",pointerMove);pad.addEventListener("pointerup",pointerUp);pad.addEventListener("pointercancel",pointerUp);pad.addEventListener("lostpointercapture",pointerUp);
 const observer=new ResizeObserver(resize);observer.observe(host);resize();frame=requestAnimationFrame(loop);
 return {refresh,destroy(){if(disposed)return;disposed=true;leavePresence();composer.destroy();bubble.clear();peers.clear();join.onclick=null;join.disabled=true;cancelAnimationFrame(frame);observer.disconnect();dialog.removeEventListener("keydown",down);dialog.removeEventListener("keyup",up);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",leavePresence);pad.removeEventListener("pointerdown",pointerDown);pad.removeEventListener("pointermove",pointerMove);pad.removeEventListener("pointerup",pointerUp);pad.removeEventListener("pointercancel",pointerUp);pad.removeEventListener("lostpointercapture",pointerUp);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});for(const g of geometries)g.dispose();for(const m of materials){m.map?.dispose();m.dispose();}light.shadow.dispose();renderer.dispose();renderer.domElement.remove();}};
}
