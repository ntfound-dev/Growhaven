// Decorative menu scene. No gameplay loop, wallet, contract, input or presence.
import * as T from "three";
import {createSceneMeshes,createGableRoof} from "./scene-meshes.mjs";
import {treeKind,buildTreeTrunk,buildCanopy} from "./vegetation.mjs";
import {makeAtmosphere} from "./sky-panorama.mjs";
import {professionScene,ESTATE_SCALE} from "./profession-estates.mjs?rev=general-market-v2";
import {buildMarketHall} from "./market-hall.mjs?rev=arcade-market";
import {buildCivicHall} from "./civic-hall.mjs";
import {buildLivestockExchange} from "./livestock-exchange.mjs?rev=general-market-v2";
import {buildVillageFountain} from "../village/village-fountain.mjs";
import {buildQuestBoard} from "../village/quest-boards.mjs?rev=timber-notice";
import {createVillagePaving,alignPavingUV,roundedStreetGeometry} from "../village/village-paving.mjs";
import {buildPortalLanterns,buildPortalSign,buildRoadLantern,mountNightLighting} from "./night-lighting.mjs";
import {turfTexture,meadowColors} from "./environment.mjs";
import {buildFarmAvatarRig} from "../player/farm-avatar-rig.mjs";
import {avatarStyle} from "../player/player-avatar.mjs";
import {captureDiscoverArtwork} from "./discover-artwork.mjs";
export function mountMenuLandscape(root,{reduced=false}={}){
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:"low-power"});}catch{root.dataset.scene="fallback";return null;}
 renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 root.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x65758d);scene.fog=new T.FogExp2(0x9b9ba0,.012);
 const camera=new T.PerspectiveCamera(47,1,.1,150),sun=new T.DirectionalLight(0xffd7a3,2.3),hemisphere=new T.HemisphereLight(0xffe3bf,0x7b8073,1.4);
 scene.add(sun,hemisphere);const {box,mesh,mat}=createSceneMeshes(T),roof=createGableRoof(T,mesh);
 // Use the same public village layout and landmark builders, without any gameplay or network controller.
 const layout=professionScene(true,true,null),obstacles=[],crowns=[],animations=[],clockUpdates=[],groundMat=new T.MeshStandardMaterial({map:turfTexture(T,renderer),color:0x91a968,vertexColors:true,roughness:1});
 const ground=new T.Mesh(meadowColors(T,new T.PlaneGeometry(180,180,32,32)),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.06;scene.add(ground);
 const paving=createVillagePaving(T,renderer);
 function pave(geometry,x,z,y=.02,angle=0){const m=new T.Mesh(geometry,paving);m.rotation.x=-Math.PI/2;m.rotation.z=angle;m.position.set(x,y,z);scene.add(m);alignPavingUV(T,m);}
 pave(new T.CircleGeometry(9.3,48),0,0);
 for(const r of layout.roads){const dx=r.bx-r.ax,dz=r.bz-r.az;pave(roundedStreetGeometry(T,r.w,Math.hypot(dx,dz)+r.w*.4),(r.ax+r.bx)/2,(r.az+r.bz)/2,.015,Math.atan2(dx,dz));}
 function group(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;}
 const makeSign=(root,label,options)=>buildPortalSign(T,root,label,options);
 for(const station of layout.stations){
  const g=group(station.x*ESTATE_SCALE,station.z*ESTATE_SCALE),args={T,station,scale:ESTATE_SCALE,g,box,mesh,roof,obstacles};
  if(station.marketHall)buildMarketHall({...args,makeSign});
  else if(station.id==="ranks"){const hall=buildCivicHall({...args,makeSign:facade=>{const mount=new T.Group();mount.position.z=2.4;facade.add(mount);makeSign(mount,"Civic Hall",{width:2.25,height:.44,y:3.15,depth:.18});}});clockUpdates.push(hall.updateClock);}
  else if(station.livestockYard)buildLivestockExchange({...args,makeSign:root=>makeSign(root,"Livestock Exchange",{width:4.1,height:.47,y:3.54,depth:2.88}),makeCounterSign:(root,label)=>makeSign(root,label,{width:2.23,height:.36,y:2.94,depth:2.66})});
  else if(station.id==="quests"){const board=buildQuestBoard(T,g,{box,mesh,rankings:false,reduced:true});animations.push(t=>board.animate(t,"clear"));}
  else if(station.portal||station.id==="farm"){g.rotation.y=station.yaw??0;for(const x of [-1.65,1.65]){box(g,x,1.4,0,.68,2.8,.72,0x795438);box(g,x,.25,0,.85,.5,.85,0xb5a38a);}box(g,0,3.1,0,4,.4,.85,0x996941);roof(g,4.4,1.5,3.3,0x996941);buildPortalLanterns(g,box,1.65,2.5);makeSign(g,station.id==="farm"?"Village Gate":station.name,{width:3.5,height:.5,y:3.1,depth:.46});}
 }
 const f=layout.fountain,fountain=buildVillageFountain(T,group(f.x,f.z),{mobile:true,reduced:false,radius:f.r});animations.push(fountain.update);
 for(const x of [-7,7])for(const z of [-5,5])buildRoadLantern(T,group(x,z),mesh,box);
 for(const [i,[x,z,s]] of [[-23,17,1.8],[23,8,1.6],[-22,-22,1.4],[15,-26,1.7],[-9,-27,1.5],[26,-20,1.3],[-30,-10,1.6],[29,24,2]].entries()){
  const g=group(x,z),crown=new T.Group(),kind=treeKind(i);g.scale.setScalar(s);buildTreeTrunk(T,g,mesh,kind,i);crown.position.y=kind.height*.78;g.add(crown);buildCanopy(T,crown,mesh,kind,{mobile:true,variant:i});crowns.push(crown);
 }
 const villagers=[[-4,3,"male"],[5,-5,"female"]].map(([x,z,gender])=>{const player=group(x,z);const rig=buildFarmAvatarRig({T,player,avatar:avatarStyle(gender),...createSceneMeshes(T)});player.rotation.y=.4;return rig;});
 const lighting=mountNightLighting(T,scene,{mobile:true});
 root.dataset.landmarks="market,civic,livestock,quest-board,fountain";
 const atmosphere=makeAtmosphere(T,scene,{mobile:true,reduced:false,sun,hemisphere,role:"village"});
 let visible=true,still=reduced,disposed=false,lost=false,frame=0,last=0,elapsed=0,artworkCaptured=false;
 function draw(dt=0){if(disposed||lost)return;elapsed+=dt;const phase=still?0:elapsed*.075,portrait=root.clientHeight>root.clientWidth;
  camera.position.set((portrait?11:19)+Math.sin(phase)*3.0,portrait?17:18,(portrait?28:34)+Math.cos(phase)*2.6);camera.lookAt(portrait?0:1,2.0,-8);
  for(const [i,crown] of crowns.entries())crown.rotation.z=still?0:Math.sin(elapsed*.8+i)*.014;
  const sky=atmosphere.update(camera,still?0:elapsed,{dt,player:null});lighting.update(sky,{x:0,z:0},elapsed*1000);for(const animate of animations)animate(still?0:elapsed);for(const update of clockUpdates)update();for(const [i,rig] of villagers.entries())rig.body.position.y=still?0:Math.sin(elapsed*1.4+i)*.013;renderer.render(scene,camera);root.dataset.scene="ready";
  if(!artworkCaptured&&root.ownerDocument.body.classList.contains("menu-active")){artworkCaptured=true;captureDiscoverArtwork({T,renderer,village:scene,doc:root.ownerDocument});renderer.render(scene,camera);}
 }
 function resize(){if(disposed||lost)return;const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight),scale=Math.min(1,1280/w,900/h);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(Math.max(1,Math.floor(w*scale)),Math.max(1,Math.floor(h*scale)),false);if(visible&&!document.hidden)draw();}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function loop(now){frame=0;if(disposed||lost||!visible||document.hidden||still)return;if(!last||now-last>=1000/24){const dt=last?Math.min(.1,(now-last)/1000):0;last=now;draw(dt);}frame=requestAnimationFrame(loop);}
 function update(){stop();if(disposed||lost||!visible||document.hidden)return;draw();if(!still)frame=requestAnimationFrame(loop);}
 const observer=new ResizeObserver(resize);observer.observe(root);document.addEventListener("visibilitychange",update);
 function onLost(event){event.preventDefault();if(disposed)return;lost=true;stop();root.dataset.scene="fallback";}
 function onRestored(){if(disposed)return;lost=false;resize();update();}
 renderer.domElement.addEventListener("webglcontextlost",onLost);renderer.domElement.addEventListener("webglcontextrestored",onRestored);
 resize();update();
 return {setVisible(value){visible=value;update();},setReduced(value){still=value;update();},dispose(){if(disposed)return;disposed=true;stop();observer.disconnect();document.removeEventListener("visibilitychange",update);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});geometries.forEach(g=>g.dispose());const textures=new Set();materials.forEach(m=>{for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();});textures.forEach(t=>t.dispose());renderer.domElement.removeEventListener("webglcontextlost",onLost);renderer.domElement.removeEventListener("webglcontextrestored",onRestored);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();root.dataset.scene="fallback";}};
}
