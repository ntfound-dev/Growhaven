import {mountStellarChatReports} from '../ui/stellar-chat-reports.mjs';
import {createStellarPresence} from '../chain/stellar-presence.mjs';
import {createEstatePeers} from './estate-presence-peers.mjs';
import * as T from 'three';
import {createSceneMeshes,createGableRoof} from './scene-meshes.mjs';
import {attachCosmeticRig} from '../player/cosmetic-rig-v015.mjs';
import {buildFarmAvatarRig} from '../player/farm-avatar-rig.mjs';
import {avatarStyle} from '../player/player-avatar.mjs';
import {mountAnalog,worldInput} from '../ui/controls.mjs';
import {farmCameraOrbit,clampCameraPitch} from '../ui/camera-gestures.mjs';
import {followWorldCameraPosition,aimWorldCamera} from './farm-camera.mjs';
import {groupsFor} from '../chain/stellar-actions.mjs';
import {projectStellarEstate,cropStage,estateStations,canonicalStellarEstate,stellarVillageStations,nearestEstateFacility,stellarWorkMotion} from '../chain/stellar-estate-view.mjs';
import {buildStellarCottage} from './stellar-cottage.mjs';
import {createFarmFoodModels} from './farm-food-models.mjs';
import {buildMarketHall} from './market-hall.mjs';
import {buildQuestBoard} from '../village/quest-boards.mjs';
import {buildPortalSign,buildRoadLantern,mountNightLighting} from './night-lighting.mjs';
import {treeKind,buildTreeTrunk,buildCanopy} from './vegetation.mjs';
import {makeAtmosphere} from './sky-panorama.mjs';
import {createWorldVisuals,createWorldGround,createWorldRoads} from './world-visuals.mjs';
import {landscapeProfile} from './landscape-profile.mjs';
import {mountEstatePaths} from './estate-paths.mjs';
import {createCropMeshes} from '../professions/farmer/crop-meshes.mjs';
import {updateFarmWalk} from '../player/farm-walk-motion.mjs';
import {buildStellarWorkMotion} from '../player/stellar-work-motion.mjs';
import {rect,moveWithCollision,PLAYER_RADIUS} from './rooms.mjs';
import {buildStellarInterior,buildStellarBarn,buildStellarApiary} from './stellar-facility-models.mjs';
import {mountStellarEstateHud} from '../ui/stellar-estate-hud.mjs';
// Small real-time Stellar estate. It shares Growhaven's avatar and mesh builders,
// but never initializes Gno's game loop, presence or wallet.
export function mountStellarEstate(root,{role,gender,player,cosmetics=null,area='estate',onFacility,verifyChat,onLost=()=>{}}){
 const mobile=matchMedia('(pointer: coarse)').matches;
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(1);
 const scene=new T.Scene();
 const {camera,hemisphere,sun,resizeCamera}=createWorldVisuals(T,scene,renderer,{mobile});
 // Preserve the existing low-cost mobile render budget until device benchmarks pass.
 if(mobile)sun.shadow.mapSize.set(512,512);
 const {box,ball,mesh,mat}=createSceneMeshes(T),roof=createGableRoof(T,mesh);
 const group=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;};
 const village=area==='village';root.dataset.area=area;
 const ground=createWorldGround(T,scene,renderer);
 ground.material.color.setHex(landscapeProfile(village?'village':role.toLowerCase()).grass);
 const canonical=village?null:canonicalStellarEstate(groupsFor(role));
 const stations=village?stellarVillageStations(groupsFor(role,'village')):estateStations(groupsFor(role)),obstacles=[],cropNodes=[],boards=[],interiors=new Map();let barn=null,apiary=null;
 // Same continuous, textured road renderer as Gno. Existing layout and collision
 // remain unchanged while the per-profession layout migration is tested.
 if(canonical)mountEstatePaths(T,scene,renderer,canonical.roads);else createWorldRoads(T,scene,renderer,[{x:0,z:0,w:4,d:68},...stations.filter(s=>Math.abs(s.x)>0).map(s=>({x:s.x/2,z:s.approachZ,w:Math.abs(s.x)+.1,d:2}))]);
 const food=createFarmFoodModels({T,box,ball,mesh});
 const dummy=new T.Object3D(),cropMeshes=createCropMeshes(T,(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});
 for(const s of stations){
  let building=group(s.x,s.z);
  // Reuse the same actual landmark meshes as Onyx. Interaction remains at the entrance.
  if(s.id==='return-estate'||s.id==='visit-village'){
   // Explicit portal interaction; no wallet action or automatic scene transition.
   for(const side of [-1,1]){box(building,side*1.75,1.55,0,.42,3.1,.65,0x917253);box(building,side*1.75,3.18,0,.6,.22,.8,0xc5a675);}
   box(building,0,3.25,0,4,.28,.7,0xc5a675);box(building,0,.06,0,4,.12,1,0x78968b);
  }else if(s.id==='home'||s.id==='warehouse'){scene.remove(building);const room=buildStellarCottage({T,group,box,ball,mesh,scene,...food},s,role);building=room.g;interiors.set(s.id,room);}
  else if(s.id==='market')buildMarketHall({T,station:s,scale:1,g:building,box,mesh,roof,obstacles:[],makeSign:(g,label,opts)=>buildPortalSign(T,g,label,opts)});
  else if(s.id==='quests'){const board=buildQuestBoard(T,building,{box,mesh,rankings:false,reduced:true});boards.push(board);}
  else if(s.id==='field'){
   box(building,0,.12,0,s.w,.24,s.d,0x866344);
   for(let i=0;i<4;i++)box(building,-2.1+i*1.4,.26,0,1.1,.12,4.4,0x634c35);
   const wheat=new T.Group();building.add(wheat);const crops=cropMeshes.vegetableMeshes(building);
   for(let i=0;i<12;i++){const stalk=new T.Group();stalk.position.set(-2.1+(i%4)*1.4,.32,-1.4+Math.floor(i/4)*1.4);wheat.add(stalk);mesh(stalk,new T.CylinderGeometry(.028,.035,.72,5),0x72964b,0,.36,0);ball(stalk,0,.77,0,.10,0xd9b65e).scale.set(.8,1.8,.8);}
   cropNodes.push({wheat,crops});
  }else if(s.id==='cafe'||s.id==='workshop'){
   interiors.set(s.id,buildStellarInterior(T,building,s,{box,mesh,roof}));
  }else{
   // Distinct open-front work sheds; not a second economy or a duplicate Gno scene.
   const palette={barn:0xa36a46,apiary:0xd4a34c,feed:0x9b8159,prep:0xbd8467,stove:0x9f7358,oven:0x9d6346,drinks:0x73969b,cafe:0xb76f53,workshop:0x677d80,equipment:0x786d5f,orders:0x9c805e,assets:0x827b9b};
   const color=palette[s.id]??0x987958;
   box(building,0,.12,0,s.w,.24,s.d,0xb9a17c);
   box(building,0,1.25,-s.d/2,s.w,2.5,.2,0xe2c59c);
   for(const side of [-1,1]){box(building,side*(s.w/2-.15),1.25,0,.25,2.5,s.d,0xa27b55);box(building,side*(s.w/2-.15),1.35,s.d/2-.2,.32,2.7,.32,0x745035);}
   roof(building,s.w+.5,s.d+.6,2.6,color);
   if(s.id==='barn'){
    barn=buildStellarBarn(T,building,{box});
   }else if(s.id==='apiary'){apiary=buildStellarApiary(T,building,{box});}
   else{box(building,0,.7,0,s.w-1,.8,.9,0x97714a);box(building,0,1.16,0,s.w-.8,.12,1.05,0xc6a57a);if(s.id==='oven'||s.id==='stove')box(building,.8,1.5,0,1,.75,.8,0x62656a);}
  }
  const room=interiors.get(s.id);if(room)obstacles.push(...room.colliders);else obstacles.push(rect(s.x,s.z,s.w+.4,s.d+.3));
  buildPortalSign(T,building,s.label,{width:Math.min(4.6,s.w),height:.48,y:s.id==='quests'?2.8:3.6,depth:s.d/2+.12});
 }
 for(const [i,z] of [-28,-14,0,14,28].entries())for(const side of [-1,1]){const tree=group(side*21,z),kind=treeKind(i);buildTreeTrunk(T,tree,mesh,kind,i);const crown=new T.Group();crown.position.y=kind.height*.78;tree.add(crown);buildCanopy(T,crown,mesh,kind,{mobile:true,variant:i});}
 for(const z of [-25,-10,5,20])buildRoadLantern(T,group(-2.6,z),mesh,box);
 const lighting=mountNightLighting(T,scene,{mobile:true}),atmosphere=makeAtmosphere(T,scene,{mobile:true,role:village?'village':role.toLowerCase(),sun,hemisphere});
 const hud=mountStellarEstateHud(root,stations,obstacles,canonical?.roads);
 let view=null,lastCropKey='',lastCropStage=-1,receiptUntil=0,work=null;
 function confirmAction(operation,args=[]){root.dataset.confirmedOperation=operation;receiptUntil=performance.now()+1800;work=stellarWorkMotion(operation,args);root.dataset.workMotion=work?.kind??'';if(work?.care)barn?.cue(work.care);}
 function setPlayer(p){view=projectStellarEstate(p);hud.setView(view);barn?.setView(view);apiary?.setView(view);for(const model of interiors.values())model.setView?.(view);if(!view)return;root.dataset.coin=String(view.coin);root.dataset.crop=view.crop?.item??'';root.dataset.animals=String(view.animals.length);root.dataset.models=[...interiors.keys(),...(barn?['barn']:[]),...(apiary?['apiary']:[])].join(',');root.dataset.warehouseUsed=String(view.warehouse.used);root.dataset.warehouseReserved=String(view.warehouse.reserved);root.dataset.hives=String(view.apiary.hives.length);root.dataset.colonies=String(view.apiary.colonies.length);}
 setPlayer(player);
 function updateCrops(now){
  const crop=view?.crop,key=crop?.item??'',stage=Math.floor(cropStage(crop,now)*10);
  if(key===lastCropKey&&stage===lastCropStage)return;lastCropKey=key;lastCropStage=stage;
  for(const {wheat,crops} of cropNodes){wheat.visible=key==='wheat';wheat.scale.y=Math.max(.12,stage/10);for(const m of Object.values(crops))m.count=0;
   if(key&&key!=='wheat')for(let i=0;i<12;i++)cropMeshes.vegetablePlant(crops,key==='bellPepper'?'pepper':key,-2.1+i%4*1.4,-1.4+Math.floor(i/4)*1.4,stage/10,i);
   for(const m of Object.values(crops)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  }
 }
 const avatar=new T.Group();scene.add(avatar);avatar.position.set(canonical?.spawn.x??0,0,canonical?.spawn.z??-20);const rig=buildFarmAvatarRig({T,player:avatar,avatar:avatarStyle(gender),box,ball,mesh,mat});
 // The cosmetic renderer disposes its own adornments. Use private geometry
 // for those boxes, not the shared primitive cache used by buildings.
 const outfit=attachCosmeticRig(T,{body:rig.body,parts:rig.cosmeticParts,box:(p,x,y,z,w,h,d,c)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z),mesh});
 function setCosmetics(portfolio){outfit.apply(portfolio??{created:false,items:[]});root.dataset.cosmetics=portfolio?portfolio.items.filter(i=>i.equipped).map(i=>i.kind).join(','):'unavailable';}
 setCosmetics(cosmetics);
 // Anonymous visual peers are not collision obstacles or transaction actors.
 const peers=createEstatePeers(T,scene,31);
 const social=root.parentElement.querySelector('[data-game-pane=social]')??root;
 const join=social.querySelector('[data-stellar-presence]'),presenceStatus=social.querySelector('[data-presence-status]');
 const chat=social.querySelector('[data-stellar-chat]'),verify=chat.querySelector('[data-chat-verify]'),input=chat.querySelector('input[type=text]'),send=chat.querySelector('[data-chat-send]'),chatStatus=chat.querySelector('[data-chat-status]'),mute=chat.querySelector('[data-chat-mute]');
 let muted=false;
 const reports=mountStellarChatReports(chat.querySelector('[data-chat-reports]'),{report:(...args)=>presence.report(...args)});
 const presence=createStellarPresence({role:village?'Village':role,onChatState:state=>{
  chat.hidden=!presence.active()||!state.enabled;verify.disabled=!state.enabled||state.busy;input.disabled=!state.verified||state.busy;send.disabled=input.disabled;chatStatus.textContent=state.busy?'Waiting for wallet…':state.verified?'Chat enabled · 15 minutes':'Enable chat to send messages.';
 },onVisitors:list=>{reports.update(list);peers.update(muted?list.map(({id,x,z})=>({id,x,z})):list);root.dataset.peers=String(list.length);},onStatus:message=>{presenceStatus.textContent=message;join.textContent=presence.active()?'Leave shared room':'Join shared room';join.setAttribute('aria-pressed',String(presence.active()));}});
 social.querySelector('[data-presence-description]').textContent=village?'Share approximate position with anonymous visitors of all professions.':'Share approximate position with anonymous visitors of your profession.';
 root.dataset.peers='0';join.textContent='Join shared room';join.setAttribute('aria-pressed','false');presenceStatus.textContent='Playing solo';
 chat.hidden=true;verify.disabled=true;input.disabled=true;send.disabled=true;mute.checked=false;
 verify.onclick=async()=>{if(!verifyChat)return;try{await verifyChat(presence);}catch{chatStatus.textContent='Verification was cancelled or unavailable.';}};
 send.onclick=()=>{if(presence.say(input.value)){input.value='';chatStatus.textContent='Message queued for next room update.';}};
 mute.onchange=()=>{muted=mute.checked;peers.mute(muted);};
 join.onclick=()=>presence.active()?presence.stop():presence.start();
 const hidePresence=()=>{if(document.hidden)presence.stop();};document.addEventListener('visibilitychange',hidePresence);
 const workMotion=buildStellarWorkMotion({T,rig:{...rig,facing:avatar},box,ball,mesh});
 const stage=root.querySelector('.stellar-scene-stage');
 renderer.domElement.tabIndex=0;stage.prepend(renderer.domElement);
 const joystick=root.querySelector('[data-stick]'),knob=joystick.querySelector('#knob')??joystick.querySelector('span'),interact=root.querySelector('[data-interact]'),hint=root.querySelector('[data-near]');
 let frame=0,last=performance.now(),near=null,closed=false,elapsed=0,lastDraw=0,yaw=0,pitch=0,zoom=1;const keys=new Set();
 const inputEnabled=()=>!root.hidden&&!root.closest('[hidden]')&&!document.hidden&&root.dataset.menuOpen!=='true'&&!document.querySelector('dialog[open]');
 const analog=mountAnalog(joystick,knob,{enabled:inputEnabled});
 const canvas=renderer.domElement,desired=new T.Vector3(),focus=new T.Vector3(avatar.position.x,1,avatar.position.z-1);
 const initialOrbit=farmCameraOrbit({portrait:camera.aspect<.8});
 camera.position.set(avatar.position.x,initialOrbit.height,avatar.position.z+initialOrbit.distance);
 let drag=null,dragX=0,dragY=0;
 const stopDrag=()=>{const id=drag;drag=null;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);};
 const cameraDown=e=>{if(drag!==null||e.button!==0||!inputEnabled())return;drag=e.pointerId;dragX=e.clientX;dragY=e.clientY;canvas.setPointerCapture(drag);};
 const cameraMove=e=>{if(e.pointerId!==drag)return;if(!inputEnabled()){stopDrag();return;}yaw-=(e.clientX-dragX)*.007;pitch=clampCameraPitch(pitch+(e.clientY-dragY)*.005);dragX=e.clientX;dragY=e.clientY;};
 const cameraEnd=e=>{if(e.pointerId===drag)stopDrag();};
 const cameraWheel=e=>{if(!inputEnabled())return;e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.60,1.5);};
 canvas.addEventListener('pointerdown',cameraDown);canvas.addEventListener('pointermove',cameraMove);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,cameraEnd);
 canvas.addEventListener('wheel',cameraWheel,{passive:false});
 const keyDown=e=>{if(root.hidden||root.closest('[hidden]')||root.dataset.menuOpen==='true'||document.querySelector('dialog[open]')||!root.contains(document.activeElement)||/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)){keys.add(e.key);e.preventDefault();}};
 const keyUp=e=>keys.delete(e.key);const blur=()=>{keys.clear();analog.reset();stopDrag();};window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',blur);
 interact.onclick=()=>{if(near)onFacility(near.facility??near.id,near.fixture);};
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w)return;const scale=Math.min(1,960/w);renderer.setSize(Math.max(1,Math.floor(w*scale)),Math.floor(h*scale),false);resizeCamera(w,h);}
 const ro=new ResizeObserver(resize);ro.observe(stage);resize();
 function tick(now){if(closed)return;frame=requestAnimationFrame(tick);if(root.hidden||root.closest('[hidden]')||document.hidden){last=now;blur();workMotion.hide();if(presence.active())presence.stop();return;}if(now-lastDraw<1000/30)return;const dt=Math.min(.1,(now-last)/1000);last=now;lastDraw=now;
  if(!inputEnabled())blur();
  const a=analog.value(),input=worldInput(a.x+Number(keys.has('d')||keys.has('ArrowRight'))-Number(keys.has('a')||keys.has('ArrowLeft')),a.y+Number(keys.has('s')||keys.has('ArrowDown'))-Number(keys.has('w')||keys.has('ArrowUp')),yaw);
  const oldX=avatar.position.x,oldZ=avatar.position.z;
  for(const model of interiors.values())model.updateDoor(oldX,oldZ,dt);
  const colliders=[...obstacles,...[...interiors.values()].flatMap(model=>model.doorCollision())];
  const next=moveWithCollision(oldX,oldZ,input.x*5*dt,input.z*5*dt,colliders,PLAYER_RADIUS,{x:19,z:31});avatar.position.x=next.x;avatar.position.z=next.z;
  const speed=Math.hypot(avatar.position.x-oldX,avatar.position.z-oldZ)/Math.max(.001,dt);
  elapsed=updateFarmWalk({...rig,facing:avatar,speed,next:avatar.position,oldX,oldZ,elapsed,dt});rig.expression(now/1000);
  const indoor=[...interiors.entries()].find(([,model])=>model.inside(avatar.position.x,avatar.position.z));
  const fixture=[...interiors.values()].map(model=>model.nearest(avatar.position.x,avatar.position.z)).find(Boolean);
  const lot=nearestEstateFacility(stations,avatar.position.x,avatar.position.z);
  near=fixture??(!indoor&&!interiors.has(lot?.id)?lot:null);hint.textContent=near?near.label:indoor?'Walk to an interaction point':interiors.has(lot?.id)?'Walk through the door':'Walk to a facility';interact.disabled=!near;
  root.dataset.room=indoor?.[0]??'';root.dataset.fixture=fixture?.fixture??'';
  root.dataset.positionX=avatar.position.x.toFixed(2);root.dataset.positionZ=avatar.position.z.toFixed(2);root.dataset.near=near?.id??'';
  hud.update(avatar.position,near?.facility??near?.id,indoor?.[0]);const active=now<receiptUntil?work:null;root.dataset.receipt=now<receiptUntil?'confirmed':'';
  const workTime=active?Math.max(0,1.8-(receiptUntil-now)/1000):0;
  // Animate the avatar only if it is actually standing at the appropriate facility.
  root.dataset.workProp=workMotion.update(active,workTime,near,speed,view);
  for(const [id,model] of interiors)model.effects(active?.prop===id?active:null,workTime);barn?.update(now/1000);apiary?.update(now/1000,active,workTime/1.8);
  if(presence.active()){void presence.tick(avatar.position,now);peers.tick(now,dt);}
  const orbit=farmCameraOrbit({portrait:camera.aspect<.8,indoors:!!indoor,zoom,pitch}),viewX=avatar.position.x,viewZ=avatar.position.z;desired.set(viewX+Math.sin(yaw)*orbit.distance,orbit.height,viewZ+Math.cos(yaw)*orbit.distance);followWorldCameraPosition(camera,desired,dt);aimWorldCamera(camera,focus,{viewX,viewZ,angle:yaw,dist:orbit.distance,pitch,indoors:!!indoor,dt});const sky=atmosphere.update(camera,now/1000,{dt,player:avatar.position});lighting.update(sky,avatar.position,now);updateCrops(Date.now()/1000);for(const board of boards)board.animate(now/1000,'clear');
  renderer.render(scene,camera);root.dataset.scene='ready';
 }
 const contextLost=e=>{e.preventDefault();onLost();};renderer.domElement.addEventListener('webglcontextlost',contextLost);frame=requestAnimationFrame(tick);
 return {setPlayer,setCosmetics,confirmAction,dispose(){if(closed)return;closed=true;blur();analog.dispose();canvas.removeEventListener('pointerdown',cameraDown);canvas.removeEventListener('pointermove',cameraMove);for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.removeEventListener(event,cameraEnd);canvas.removeEventListener('wheel',cameraWheel);presence.stop();reports.destroy();join.onclick=null;verify.onclick=null;send.onclick=null;mute.onchange=null;document.removeEventListener('visibilitychange',hidePresence);peers.clear();hud.dispose();outfit.destroy();renderer.domElement.removeEventListener('webglcontextlost',contextLost);cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const g of geometries)g.dispose();const textures=new Set();for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}for(const t of textures)t.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();root.dataset.scene='closed';}};
}
