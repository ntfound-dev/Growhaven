import {visualActivity} from "../player/presence-appearance.mjs";
import {mountOwnerEstatePresence} from "../world/owner-estate-presence.mjs";
import {readRanchAssets,unassignedColonies,readRanchEstate} from "../chain/ranch-estate-v013.mjs";
import {annexClearance} from "../professions/rancher/ranch-annex-layout.mjs";
import {releaseHome,releaseVillage,releaseRealm} from "../chain/release-route.mjs";
import {HOME_SEAT,SEAT_RIG,seatPose,advanceSeat} from "../player/home-pose.mjs";
import {mountFarmMap} from "../professions/farmer/farm-map.mjs";
import {createGameNotice} from "../ui/game-notice.mjs";
import {mountFarmerCare,starterLandTitle,parseFarmEquipment} from "../professions/farmer/farmer-care.mjs";
import {createProfessionEquipmentReader} from "../chain/profession-equipment.mjs";
import {buildProfessionToolRack,usableEquipment} from "../world/profession-tool-scene.mjs";
import {mountFarmWeather} from "../professions/farmer/farm-weather.mjs";
import {buildFarmerToolRack,createFarmerRackReader,carriedFarmerTool} from "../professions/farmer/farmer-warehouse-scene.mjs";
import {farmHudInventory,installFarmShortcuts,installCollapsibleHud,updateFarmResourceHud} from "../ui/world-hud.mjs?v=resource26";
import {mountGameViewport} from "../ui/visible-viewport.mjs?v=ranch18";
import {projectUnifiedFields,fieldCropName,fieldVisualCrop,fieldSeedCount,fieldCommands,fieldCareHint,fieldRefillAvailable,unifiedFieldBatch,extraLandCrops} from "../professions/farmer/unified-fields.mjs";
import * as T from "three";
import {readAvatar,avatarStyle} from "../player/player-avatar.mjs";
import {bindSceneCosmetics} from "../player/scene-cosmetics-v015.mjs";
import {meadowColors,makeAtmosphere,windGrass,tuftGeometry,turfTexture} from "../world/environment.mjs";
import {CROPS,CROP_IDS,VEGETABLES,STORAGE_ITEMS,isSeed,plotCrop,totalSeeds,cropCount,labelItem} from "../professions/farmer/crops.mjs";
import {itemArt,seedCards,chooseSeed,seedCountLabel,marketCard} from "../professions/farmer/crop-ui.mjs";
import {marketArt as fieldItemArt} from "../market/market-art.mjs";
import {fresh,apply,load,growth,FIELD_COST,MAX_FIELDS,beginWork,advanceWork,transfer,withBasket,basketVisible} from "../professions/farmer/farm.mjs";
import {landOffer,landFieldAccess,nearestLandSlot,farmlandVisible,farmlandPlotCount,singleStarterPlot} from "../professions/farmer/land-market.mjs?v=land27";
import {farmFieldSlots,RESERVED_FIELD_SITES,FENCE_SLOTS,V012_FENCE_SLOTS,fenceBounds,canRestoreFence,segmentDistance} from "../professions/farmer/build.mjs";
import {farmerFenceState,farmerFenceDecision} from "../chain/farmer-fences.mjs";
import {stick,approach,angleDelta,worldInput,createRenderBudget} from "../ui/controls.mjs";
import {mountGraphics} from "../ui/graphics.mjs";
import {readNftPortfolio} from "../chain/nft-portfolio.mjs";
import {readLiveRanch,renderLiveRanch} from "../professions/rancher/live-ranch.mjs";
import {readRanchProduction} from "../chain/ranch-production-v013.mjs";
import {readColonySplit} from "../chain/colony-split-v013.mjs";
import {renderCanonicalBarn} from "../professions/rancher/animal-workspace.mjs?v=ranch18";
import {RANCH_APPROACHES,ranchColliders,ranchLandscapeRects,ranchInteraction,ranchTrough,cowWorkTarget,henWorkTarget,beeWorkTarget} from "../professions/rancher/ranch-layout.mjs?v=ranch18";
import {buildRanchScene} from "../professions/rancher/ranch-scene.mjs?v=ranch18";
import {RANCH_ACTIONS,ranchWorkPose,ranchCommandAction,ranchCollectionSteps} from "../professions/rancher/ranch-player.mjs?v=ranch18";
import {createRanchProps} from "../professions/rancher/ranch-props.mjs?v=ranch18";
import {rect,blocked,moveWithCollision,insideRoom,doorCanClose,doorStep,doorPassable,cameraHit,roomWalls,doorColliders,canCrossRoom,PLAYER_RADIUS,WORLD_LIMIT} from "../world/rooms.mjs";
import {farmRoads,FENCES,farmHouses,farmShops,COOP} from "../world/layout.mjs";
import {CHICKEN_FEED,NEST,EGG_DELAY,EGG_YIELD,MEALS,eggReady,canFeedHens,poultryAction,coopColliders,inCoop,henPose,mealSpeed} from "../professions/rancher/poultry.mjs";
import {roadMeshData} from "../world/roads.mjs";
import {shopBounds,shopFront,nearShop,maxTrade,trade,offer,SEED_PRICE,WHEAT_PRICE} from "../market/trade.mjs";
import {STALLS,gateState,toggleGate,updateGate,gateBlocks,gateClear,cowPose,inPen,milkReady,nearMilking,nearFeed,MILK_DELAY,MILK_PRICE} from "../professions/rancher/cattle.mjs";
import {GRASS_PATCHES,TREES,BARN,GATE,TROUGH,FEED_MS,grassGrowth,treeGrowth,canFeed,natureAction,barnColliders,gateCollider,landscapeClear,grassPatchClear,activeFieldCount,inBorderBand,boundaryRects,BOUNDARY_CENTER,borderTrees,treeOccludes} from "../world/nature.mjs";
import {makeWorkRoute,chainWorkRoute,chainVisualDelta,farmWorkPose,fieldWorkTargets,routePoint,routeClear,cropOrder,workedCount,carriedWheat} from "../professions/farmer/workpath.mjs?v=work28";
import {GEAR,hasGear,buyGear,waterCapacity,basketCapacity,feedCapacity,freeCarry,produceCount,workRate,natureDuration} from "../professions/farmer/gear.mjs";
import {POND,REFILL,pondPoint,pondColliders,canRefillAt,fishPose} from "../world/pond.mjs";
import {createWorldFarm,projectFarm,worldAction,professionWorkspaces,ownedWorkspaces,workspaceLayerAllows,workspaceShopLayer,workspaceRoads,retainWorkspace} from "../chain/world-farm.mjs?v=ranch18";
import {resolveWorkspaceEntry} from "../professions/farmer/farm-workspaces.mjs";
import {mountWorldPanel} from "../player/world-profile-panel.mjs?v=journal17";
import {entrySession} from "../chain/entry-session.mjs";
import {villagePortal,nearPortal} from "../village/village-layout.mjs";
const $=id=>document.getElementById(id);
const playMode=new URLSearchParams(location.search).get("mode");
const v015Mode=playMode==="world-v015",v013Mode=playMode==="world-v013"||v015Mode,v012Mode=playMode==="world-v012"||v013Mode;
const release=v015Mode?"v015":v013Mode?"v013":"v012";
const fullMode=playMode==="world-full"||v012Mode;
 let requestedRanch=new URLSearchParams(location.search).get("workspace")==="rancher",requestedStarter=new URLSearchParams(location.search).get("workspace")==="starter";
const SHOPS=farmShops(fullMode),ROADS=farmRoads(fullMode),HOUSES=farmHouses(fullMode),FIELD_SLOTS=farmFieldSlots(fullMode,v012Mode),VILLAGE_PORTAL=villagePortal(fullMode);
const worldMode=playMode==="world"||fullMode;
const worldLabel=fullMode?"My homestead":"Onyx World";
if(fullMode){document.body.classList.add("full-world");document.querySelector(".valley-hud").append($("notice"));$("notice").classList.remove("visible");}
const networkMode=playMode==="gno"||worldMode;
let state;if(networkMode){state=projectFarm(entrySession()?.state().snapshot,entrySession()?.state().profile?.business);document.body.classList.add("onyx-world")}else{try{state=load(localStorage)}catch{state=fresh()}}
let chainWorld=null,worldPanel=null,farmMap=null;
let fieldView=projectUnifiedFields(entrySession()?.state().profile?.business),fieldPlacement={},fieldScope=null;
function syncUnifiedFields(profile,scope){
 if(!profile?.business||!scope)return;
 const key=JSON.stringify(["growhaven-field-placement-v1",scope.chainId,scope.realm,scope.account]);
 if(key!==fieldScope){fieldScope=key;try{fieldPlacement=JSON.parse(sessionStorage.getItem(key))||{};}catch{fieldPlacement={};}}
 fieldView=projectUnifiedFields(profile.business,fieldPlacement);
 Object.assign(fieldPlacement,fieldView.placement);
 try{sessionStorage.setItem(key,JSON.stringify(fieldPlacement));}catch{/* Presentation only. */}
}
const scene=new T.Scene();scene.background=new T.Color(0xdce7ca);scene.fog=new T.Fog(0xdce7ca,32,96);
let renderer;try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){$("failure").hidden=false;throw e;}
const mobileRender=matchMedia("(pointer: coarse)").matches,renderBudget=createRenderBudget(renderer,{mobile:mobileRender,dpr:devicePixelRatio});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;$("world").append(renderer.domElement);
const camera=new T.PerspectiveCamera(54,1,.1,145);
const reducedMotion=matchMedia("(prefers-reduced-motion:reduce)").matches,atmosphere=makeAtmosphere(T,scene,{mobile:mobileRender,reduced:reducedMotion});
const hemisphere=new T.HemisphereLight(0xfff4dd,0x647e52,1.85);scene.add(hemisphere);
const sun=new T.DirectionalLight(0xffe9c5,2.65);sun.position.set(-13,25,12);sun.castShadow=true;sun.shadow.mapSize.set(mobileRender?1024:1536,mobileRender?1024:1536);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:65});sun.shadow.bias=-.0005;scene.add(sun);mountGraphics(renderBudget,renderer,sun,{mobile:mobileRender,host:document.querySelector(".camera-tools")});
const farmWeather=v012Mode?mountFarmWeather({doc:document,T,scene,sun,hemisphere,mobile:mobileRender,reduced:reducedMotion,realm:releaseRealm(release)}):null;
const mats=new Map();
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.88}));return mats.get(c)}
function mesh(parent,g,c,x,y,z){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,x,y,z,w,h,d,c){return mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function cone(p,x,y,z,r,h,c,n=7){return mesh(p,new T.ConeGeometry(r,h,n),c,x,y,z)}
function ball(p,x,y,z,r,c){return mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z)}
let buildArea="shared",activeWorkspace="starter",workspaceRoleKey=null,workspaceScopeKey=null,ranchPreview=false,ranchRead=0;
const workspaceStorageKey=scope=>scope?JSON.stringify(["growhaven-workspace-v1",scope.chainId,scope.realm,scope.account]):null;
function savedWorkspace(key){try{return key?sessionStorage.getItem(key):null}catch{return null}}
function saveWorkspace(key,id){try{if(key)sessionStorage.setItem(key,id)}catch{/* View preference only. */}}
const layerRoots=new Map();
const activeLayer=layer=>!fullMode||workspaceLayerAllows(activeWorkspace,layer);
function group(x,z){const g=new T.Group();g.position.set(x,0,z);g.userData.workspaceLayer=buildArea;scene.add(g);return g}
// Painted terrain: low-frequency meadow color and fine ground cover in a single texture.
// Explicit RGB bytes avoid browser canvas paint recoloring of grass and roads.
function surfaceTexture(kind){
 const size=256,pixels=new Uint8Array(size*size*4);
 const base=kind==="grass"?[133,180,84]:kind==="soil"?[210,176,151]:[203,178,138];
 let seed=kind==="grass"?621:914;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,variation=Math.sin(x/size*Math.PI*4)*Math.cos(y/size*Math.PI*6)*9+(r()-.5)*17;for(let k=0;k<3;k++)pixels[i+k]=Math.max(0,Math.min(255,base[k]+variation));pixels[i+3]=255;}
 const tex=new T.DataTexture(pixels,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;return tex;
}
const groundTex=turfTexture(T,renderer);
const terrain=new T.Mesh(meadowColors(T,new T.PlaneGeometry(180,180,90,90)),new T.MeshStandardMaterial({map:groundTex,roughness:1,vertexColors:true}));terrain.rotation.x=-Math.PI/2;terrain.receiveShadow=true;scene.add(terrain);
const dirt=surfaceTexture("dirt");
// A single road surface with continuous texture coordinates across every junction.
function makeRoadGeometry(roads){const data=roadMeshData(roads),geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(data.positions,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(data.uvs,2));geometry.setIndex(data.indices);geometry.computeVertexNormals();return geometry;}
const roadGeo=makeRoadGeometry(ROADS);
const roadSurface=new T.Mesh(roadGeo,new T.MeshStandardMaterial({map:dirt,roughness:1}));roadSurface.receiveShadow=true;scene.add(roadSurface);
let roadSignature="";
function currentFarmPlots(profile){return v012Mode&&singleStarterPlot(profile)?FIELD_SLOTS.filter((_,i)=>farmlandVisible(profile,i,fieldView.beds[i])):null;}
function currentWorkspaceRoads(profile){return workspaceRoads(activeWorkspace,ROADS,currentFarmPlots(profile));}
function syncRoadGeometry(profile){
 const roads=currentWorkspaceRoads(profile),signature=JSON.stringify(roads);
 if(signature===roadSignature)return;
 roadSignature=signature;const previous=roadSurface.geometry;
 roadSurface.geometry=makeRoadGeometry(roads);previous.dispose();
}


let rng=121;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
// Natural pond: a single shared organic outline defines the water and its collision.
// Layered banks, shallow gradient, transparent surface and animated ripples.
buildArea="irrigation";
const pond=group(POND.x,POND.z);
function pondDisk(scale,y,colors,opacity=1){
 const v=[0,y,0],c=[],ix=[],center=new T.Color(colors[0]),edge=new T.Color(colors[1]);
 c.push(center.r,center.g,center.b);
 const count=64;
 for(let j=0;j<count;j++){const q=pondPoint(j*Math.PI*2/count,scale);v.push(q.x,y,q.z);c.push(edge.r,edge.g,edge.b)}
 for(let j=0;j<count;j++)ix.push(0,(j+1)%count+1,j+1);
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("color",new T.Float32BufferAttribute(c,3));geo.setIndex(ix);geo.computeVertexNormals();
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide}));m.receiveShadow=true;pond.add(m);return m
}
pondDisk(1.18,.035,[0x9a9b59,0x9aaa63]);
pondDisk(1.105,.048,[0x9c8155,0xc0a276]);
pondDisk(1.00,.058,[0x215e68,0x80b9a1]);
const water=pondDisk(1,.145,[0x367f93,0x86c9bb],.42);water.material.roughness=.23;water.renderOrder=2;
const ripples=[];
for(let j=0;j<7;j++){
 const r=new T.Mesh(new T.RingGeometry(.22,.248,40,1),new T.MeshBasicMaterial({color:0xd4f8eb,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(Math.cos(j*2.4)*2.2,.157,Math.sin(j*2.4)*1.3);r.renderOrder=3;pond.add(r);ripples.push(r)
}
const reeds=[],lilies=[],fish=[];
for(let i=0;i<29;i++){
 const t=i*2.39996,q=pondPoint(t,1.10+rand()*.055);
 if(Math.abs(q.z)<.95&&q.x>0)continue; // keep the east-bank filling station clear
 const stone=ball(pond,q.x,.105,q.z,.12+rand()*.25,i%3===0?0x908e7c:0xb5ae95);stone.scale.set(1+rand()*.45,.5+rand()*.3,.85);stone.rotation.y=rand()*6.28
}
for(const t of [.65,1.25,2.1,2.95,3.9,4.7,5.35]){
 const q=pondPoint(t,1.035),clump=new T.Group();pond.add(clump);clump.position.set(q.x,.07,q.z);
 for(let j=0;j<6;j++){const x=(rand()-.5)*.42,z=(rand()-.5)*.40,h=.49+rand()*.55;const blade=mesh(clump,new T.ConeGeometry(.048,h,4),j%2?0x5e8942:0x87a95b,x,h/2,z);blade.rotation.z=(rand()-.5)*.4;
  if(j%3===0){const stalk=mesh(clump,new T.CylinderGeometry(.017,.024,h,5),0x6c8e48,x,h/2,z);mesh(clump,new T.CapsuleGeometry(.052,.16,2,6),0x8c653e,x,h+.07,z)}
 }reeds.push(clump)
}
for(const [x,z,r,rot] of [[-2.1,.7,.39,.8],[-2.55,.25,.30,2],[-1.65,1.24,.34,3],[1.75,-1.08,.35,1.6],[2.25,-.78,.28,0]]){
 const node=new T.Group();pond.add(node);node.position.set(x,.163,z);
 const pad=new T.Mesh(new T.CircleGeometry(r,24,0,Math.PI*1.84),mat(0x558c4d));pad.rotation.x=-Math.PI/2;pad.rotation.z=rot;node.add(pad);
 if(r>.32){for(let k=0;k<6;k++){const a=k*Math.PI/3;const petal=ball(node,Math.cos(a)*.085,.055,Math.sin(a)*.085,.075,0xf1c4c8);petal.scale.set(1,.44,1)}ball(node,0,.082,0,.045,0xe5bf63)}lilies.push(node)
}
for(let i=0;i<5;i++){
 const node=new T.Group();pond.add(node);
 const body=ball(node,0,0,0,.18,i%2?0xc87e3d:0xe6c16a);body.scale.set(.64,.22,1.55);body.castShadow=false;
 const tail=new T.Group();node.add(tail);tail.position.z=-.23;
 const fin=mesh(tail,new T.ConeGeometry(.12,.25,3),i%2?0x9c5d36:0xcb9650,0,0,-.08);fin.rotation.x=-Math.PI/2;fin.scale.set(1,1,.22);fin.castShadow=false;
 const eye=ball(node,.075,.018,.20,.025,0x34423f);eye.castShadow=false;const eye2=ball(node,-.075,.018,.20,.025,0x34423f);eye2.castShadow=false;
 fish.push({node,tail,i})
}
// Small timber standing platform at the reachable fill spot; it stays entirely on the bank.
const landing=group(REFILL.x,REFILL.z);
for(let i=0;i<5;i++)box(landing,0,.055,-.52+i*.26,1.00,.11,.24, i%2?0xb28b59:0xc29b67);
function updatePond(t){
 for(let i=0;i<ripples.length;i++){const r=ripples[i],f=(t*.26+i/7)%1;r.scale.setScalar(.65+f*3.4);r.material.opacity=.26*Math.sin(f*Math.PI)}
 for(let i=0;i<fish.length;i++){const f=fish[i],q=fishPose(i,t);f.node.position.set(q.x,q.y,q.z);f.node.rotation.y=q.yaw;f.tail.rotation.y=Math.sin(t*9+i)*.45}
 for(let i=0;i<reeds.length;i++)reeds[i].rotation.z=Math.sin(t*1.2+i)*.055;
 for(let i=0;i<lilies.length;i++)lilies[i].position.y=.163+Math.sin(t*1.5+i)*.004
}
buildArea="shared";
const forest=[];
function tree(x,z,variant=0){
 const g=group(x,z),trunk=new T.Group(),crown=new T.Group();g.add(trunk,crown);
 const height=2.1+(variant%3)*.25;
 const broad=variant%4!==0;const spread=broad?1.12: .77;
 mesh(trunk,new T.CylinderGeometry(.17,.32,height,9),0x765033,0,height/2,0);
 for(let k=0;k<3;k++){const a=k*2.094+variant;const root=mesh(trunk,new T.CylinderGeometry(.065,.15,.58,6),0x84603c,Math.cos(a)*.22,.19,Math.sin(a)*.22);root.rotation.z=Math.cos(a)*.88;root.rotation.x=-Math.sin(a)*.88}
 for(const s of [-1,1]){const branch=mesh(trunk,new T.CylinderGeometry(.09,.16,.94,6),0x846043,s*.31,height*.75,0);branch.rotation.z=-s*.63}
 crown.position.y=height*.72;
 const colors=variant%2?[0x4b8141,0x699d47,0x80a94e]:[0x3e7844,0x5d974d,0x77a957];
 for(const [xx,yy,zz,r,k] of [[0,1.02,0,1.12,0],[-.77,.62,.18,.87,1],[.75,.72,-.16,.94,1],[.05,1.65,.05,.79,2],[.1,.52,.76,.69,2],[-.27,.76,-.69,.76,0],[.53,1.17,.43,.68,2]]){
  const leaf=mesh(crown,new T.IcosahedronGeometry(r,2),colors[k],xx*spread,yy*(broad?1:1.22),zz*spread);leaf.rotation.set(variant*.13+k*.17,variant*.51+k,0);leaf.scale.set(spread,.79+variant%3*.08,.95)
 }
 const stump=mesh(g,new T.CylinderGeometry(.23,.31,.32,8),0x79553a,0,.16,0);stump.visible=false;
 const o={g,trunk,crown,stump,phase:x*.7+z};forest.push(o);return o
}
for(const t of borderTrees())tree(t.x,t.z,t.variant);
for(let i=0;i<38;i++){const x=-25+rand()*50,z=-25+rand()*50;if(!inBorderBand(x,z)||!landscapeClear(x,z,.8,fullMode))continue;ball(scene,x,.15,z,.12+rand()*.2,i%2?0x9db87c:0xe9d595)}
const houses=[],obstacles=boundaryRects();
const woodTrees=TREES.map((v,i)=>({...v,...tree(v.x,v.z,i+1)}));
// A low continuous timber boundary is aligned to the movement collider, not to the old invisible clamp.
const border=group(0,0),b=BOUNDARY_CENTER;
const railMat=mat(0x8b7951),postMat=mat(0x90704c);
const railGeometry=new T.BoxGeometry(1,1,1);
const borderRails=new T.InstancedMesh(railGeometry,railMat,fullMode?10:8),borderPosts=new T.InstancedMesh(railGeometry,postMat,fullMode?67:68);
const bd=new T.Object3D();let bi=0,bp=0;
function borderInstance(mesh,index,x,y,z,w,h,d){bd.position.set(x,y,z);bd.rotation.set(0,0,0);bd.scale.set(w,h,d);bd.updateMatrix();mesh.setMatrixAt(index,bd.matrix)}
for(let side=0;side<4;side++){const vertical=side<2,sign=side%2?1:-1;
 const gateSide=fullMode&&!vertical&&sign===1;
 for(const y of [.28,.72]){
  if(gateSide){const gap=1.35;for(const side of [-1,1])borderInstance(borderRails,bi++,side*(b+gap)/2,y,b,b-gap,.15,.24);}
  else borderInstance(borderRails,bi++,vertical?sign*b:0,y,vertical?0:sign*b,vertical?.24:b*2,.15,vertical?b*2:.24);
 }
 for(let i=0;i<17;i++){if(gateSide&&i===8)continue;const n=-b+i*b*2/16;borderInstance(borderPosts,bp++,vertical?sign*b:n,.50,vertical?n:sign*b,.27,1,.27)}
}
borderRails.castShadow=borderPosts.castShadow=true;borderRails.receiveShadow=borderPosts.receiveShadow=true;border.add(borderRails,borderPosts);
// Distant layered hills and dark forest floor make the outside of the map look continuous.
// Layered distant hills and clouds are supplied by the shared atmosphere.

// Instanced short grass: one mesh and one draw call instead of thousands of objects.
function bladeGeometry(){
 const v=[],indices=[],colors=[];
 for(let i=0;i<9;i++){const a=i*2.39996,r=.04+(i%3)*.08,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.48+(i%4)*.14,w=.065+(i%3)*.012;
  const px=-Math.sin(a),pz=Math.cos(a),dx=Math.cos(a),dz=Math.sin(a),k=v.length/3;
  v.push(x-px*w,0,z-pz*w,x+px*w,0,z+pz*w,x+dx*.14-px*w*.58,h*.57,z+dz*.14-pz*w*.58,x+dx*.14+px*w*.58,h*.57,z+dz*.14+pz*w*.58,x+dx*.30,h,z+dz*.30);
  indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  colors.push(.62,.72,.46,.62,.72,.46,.85,.93,.68,.85,.93,.68,1,1,.82);
 }
 const b=new T.BufferGeometry();b.setAttribute("position",new T.Float32BufferAttribute(v,3));b.setAttribute("color",new T.Float32BufferAttribute(colors,3));b.setIndex(indices);b.computeVertexNormals();return b
}
const blades=bladeGeometry(),grassMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide});
const grassDummy=new T.Object3D(),grassTint=new T.Color(),meadowWind=windGrass(grassMat,{reduced:reducedMotion});
function instanceAt(m,i,x,y,z,sx,sy,sz,angle,color){grassDummy.position.set(x,y,z);grassDummy.rotation.set(0,angle,0);grassDummy.scale.set(sx,sy,sz);grassDummy.updateMatrix();m.setMatrixAt(i,grassDummy.matrix);m.setColorAt(i,color)}
const meadow=new T.InstancedMesh(tuftGeometry(T),grassMat,7600);let grassN=0;
// Jittered grid fills the meadow evenly, with organic clusters. Never covers paths,
// building footprints, reserved fields, or the mowing patches.
const meadowStep=mobileRender?.49:.43,meadowGrid=Math.floor(53/meadowStep);
for(let iz=0;iz<meadowGrid;iz++)for(let ix=0;ix<meadowGrid;ix++){
 if(grassN>=7600)continue;const x=-26.5+(ix+rand())*meadowStep,z=-26.5+(iz+rand())*meadowStep;
 if(!inBorderBand(x,z)&&rand()<.35)continue;
 if(!landscapeClear(x,z,.38,fullMode)||TREES.some(t=>Math.hypot(x-t.x,z-t.z)<.52)||GRASS_PATCHES.some(t=>Math.hypot(x-t.x,z-t.z)<1.05))continue;
 const cluster=.5+.5*Math.sin(x*.89+Math.cos(z*.71)*2),size=.72+rand()*.45;
 grassTint.setHSL(.225+rand()*.05,.49+rand()*.1,.30+rand()*.12);
 instanceAt(meadow,grassN++,x,.017,z,size,inBorderBand(x,z)?.24+rand()*.24+cluster*.08:.16+rand()*.16,size,rand()*6.283,grassTint);
}
meadow.count=grassN;meadow.receiveShadow=true;if(fullMode)meadow.userData.workspaceLayer="starter";scene.add(meadow);renderer.domElement.dataset.meadowTufts=String(grassN);renderer.domElement.dataset.meadowTriangles=String(grassN*8);renderer.domElement.dataset.turfStyle="short-v2";
// Small wildflowers in two instanced meshes, decorative only.
const bloomGeo=new T.IcosahedronGeometry(.065,0),bloomMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.85});
const flowers=new T.InstancedMesh(bloomGeo,bloomMat,550),flowerStems=new T.InstancedMesh(new T.CylinderGeometry(.012,.018,.20,4),mat(0x5c873f),110);
let fn=0;
for(let i=0;i<350&&fn<110;i++){const x=(rand()-.5)*50,z=(rand()-.5)*50;if(!inBorderBand(x,z)&&rand()<.7)continue;if(!landscapeClear(x,z,.5,fullMode)||GRASS_PATCHES.some(p=>Math.hypot(x-p.x,z-p.z)<1.1)||TREES.some(p=>Math.hypot(x-p.x,z-p.z)<.65))continue;
 const y=.19+rand()*.12;instanceAt(flowerStems,fn,x,y/2,z,1,y/.20,1,0,grassTint.set(0x739d48));for(let j=0;j<5;j++){const ang=j*1.256;instanceAt(flowers,fn*5+j,x+Math.cos(ang)*.05,y,z+Math.sin(ang)*.05,1,.58,1,ang,grassTint.set(i%2?0xf3e8b0:0xf3c956))}fn++}
flowers.count=fn*5;flowerStems.count=fn;if(fullMode){flowers.userData.workspaceLayer="starter";flowerStems.userData.workspaceLayer="starter";}scene.add(flowers,flowerStems);
// Dedicated ranch meadow uses the ranch layout instead of crop-field exclusions.
if(fullMode){const ranchClearance=[...ranchLandscapeRects(ROADS,HOUSES),...(v013Mode?annexClearance():[])],ranchMeadow=new T.InstancedMesh(tuftGeometry(T),grassMat,7600);let n=0;let seed=93217;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let iz=0;iz<meadowGrid;iz++)for(let ix=0;ix<meadowGrid;ix++){if(n>=7600)continue;const x=-26.5+(ix+next())*meadowStep,z=-26.5+(iz+next())*meadowStep;if(next()<.35||blocked(x,z,ranchClearance,.48)||TREES.some(t=>Math.hypot(x-t.x,z-t.z)<.65))continue;const size=.72+next()*.45;grassTint.setHSL(.225+next()*.05,.49+next()*.1,.30+next()*.12);instanceAt(ranchMeadow,n++,x,.017,z,size,.16+next()*.16,size,next()*6.283,grassTint);}ranchMeadow.count=n;ranchMeadow.receiveShadow=true;ranchMeadow.userData.workspaceLayer="rancher";scene.add(ranchMeadow);}
const cuttableGrassMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide});
const tallGrass=GRASS_PATCHES.map((p,i)=>{const node=group(p.x,p.z),m=new T.InstancedMesh(blades,cuttableGrassMat,52);node.visible=grassPatchClear(p,fullMode);for(let j=0;j<52;j++){const angle=j*2.39996,r=.09+Math.sqrt(j/52)*.86;const size=.68+rand()*.34;grassTint.setHSL(.205+(j%5)*.017,.58,.43+(j%4)*.055);instanceAt(m,j,Math.cos(angle)*r,.02,Math.sin(angle)*r,size,.88+rand()*.54,size,angle,grassTint)}m.receiveShadow=true;m.castShadow=true;node.add(m);return {...p,node,i}});
buildArea=fullMode?"legacy-ranch":"rancher";
const barn=group(BARN.x,BARN.z);
const penTexture=dirt.clone();penTexture.repeat.set(2,2);penTexture.needsUpdate=true;
const penFloor=new T.Mesh(new T.PlaneGeometry(8.8,8.8),new T.MeshStandardMaterial({map:penTexture,roughness:1,color:0xe8ddba}));penFloor.rotation.x=-Math.PI/2;penFloor.position.y=.037;penFloor.receiveShadow=true;barn.add(penFloor);
const straw=new T.InstancedMesh(new T.BoxGeometry(.12,.014,.025),mat(0xd9b76c),150);
for(let i=0;i<150;i++){instanceAt(straw,i,(rand()-.5)*8.2,.049,(rand()-.5)*8.2,1+rand(),1,1,rand()*6.28,grassTint.set(0xffffff))}barn.add(straw);
function penRail(x,z,w,d){const vertical=d>w,L=Math.max(w,d),n=Math.ceil(L/2.0);for(let j=0;j<=n;j++){const k=-L/2+j*L/n;box(barn,x+(vertical?0:k),.59,z+(vertical?k:0),.19,1.18,.19,0x8f683f)}for(const y of [.40,.83])box(barn,x,y,z,w,.14,d,0xc9a36b)}
penRail(-4.5,0,.16,9);penRail(4.5,0,.16,9);penRail(0,4.5,9,.16);penRail(-3.05,-4.5,2.9,.16);penRail(3.05,-4.5,2.9,.16);
// Two inward-swinging leaves leave the center path clear when open.
const gateLeaves=[];
for(const s of [-1,1]){
 const leaf=new T.Group();barn.add(leaf);leaf.position.set(s*1.3,0,-4.5);const direction=-s;
 for(const y of [.29,.62,.95])box(leaf,direction*.65,y,0,1.3,.13,.15,0xa77d48);
 for(const x of [.07,1.23])box(leaf,direction*x,.57,0,.14,1.08,.15,0x795638);
 const brace=box(leaf,direction*.65,.59,0,1.27,.12,.17,0x84603c);brace.rotation.z=direction*.52;
 for(const y of [.28,.87])box(leaf,direction*.10,y,-.095,.21,.11,.04,0x53564c);
 box(leaf,direction*1.19,.68,-.10,.15,.12,.06,0x53564c);
 gateLeaves.push({leaf,s})
}
let cattleGate=gateState();
const shed=new T.Group();barn.add(shed);shed.position.set(0,0,2.1);
for(const x of [-3.25,3.25])for(const z of [-1.8,1.8])box(shed,x,1.32,z,.22,2.64,.22,0x805c39);
for(let j=0;j<7;j++){box(shed,0,.20+j*.32,1.86,6.5,.29,.14,0xb38555);for(const x of [-3.3,3.3])box(shed,x,.20+j*.32,.45,.14,.29,2.8,0xb38555)}
// Roof planes with individual overlapping clay shingles, batched by material.
const tileGeo=new T.BoxGeometry(.73,.105,.64),tiles=new T.InstancedMesh(tileGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.93}),70);
let tileIndex=0;
for(const s of [-1,1]){
 const roof=box(shed,s*1.72,3.02,0,3.85,.19,4.65,0x96543a);roof.rotation.z=-s*.32;
 for(let row=0;row<5;row++)for(let col=0;col<7;col++){
 const u=-1.46+row*.73;grassDummy.position.set(s*1.72+u*Math.cos(.32),3.02-s*u*Math.sin(.32)+.15,-2.02+col*.67+(row%2)*.045);grassDummy.rotation.set(0,0,-s*.32);grassDummy.scale.set(1,1,1.07);grassDummy.updateMatrix();tiles.setMatrixAt(tileIndex,grassDummy.matrix);grassTint.setHSL(.055+(col%3)*.008,.44+(row%3)*.05,.41+rand()*.075);tiles.setColorAt(tileIndex++,grassTint)
 }
}
tiles.castShadow=true;tiles.receiveShadow=true;shed.add(tiles);
for(const x of [-3.25,3.25]){const beam=box(shed,x*.86,2.02,-1.78,.14,.92,.20,0x745038);beam.rotation.z=x>0?-.68:.68}
for(const z of [-2.34,2.34]){for(const sign of [-1,1]){const edge=box(shed,sign*1.73,3.02,z,3.92,.19,.14,0x74482e);edge.rotation.z=-sign*.32}}
const gableShape=new T.Shape();gableShape.moveTo(-3.25,0);gableShape.lineTo(3.25,0);gableShape.lineTo(0,1.06);gableShape.closePath();
mesh(shed,new T.ExtrudeGeometry(gableShape,{depth:.12,bevelEnabled:false}),0x956840,0,2.58,-1.89);
const plaque=box(shed,0,2.75,-2.04,1.1,.70,.10,0xb88b56);
const signC=document.createElement("canvas");signC.width=160;signC.height=96;const sc=signC.getContext("2d");sc.fillStyle="#b88b56";sc.fillRect(0,0,160,96);sc.fillStyle="#f5e4b6";sc.font="bold 22px sans-serif";sc.textAlign="center";sc.fillText("CATTLE",80,40);sc.font="15px sans-serif";sc.fillText("SHED",80,65);const signTex=new T.CanvasTexture(signC);signTex.colorSpace=T.SRGBColorSpace;
const signPlane=new T.Mesh(new T.PlaneGeometry(1.05,.66),new T.MeshBasicMaterial({map:signTex}));signPlane.rotation.y=Math.PI;signPlane.position.set(0,2.75,-2.105);shed.add(signPlane);
const lantern=group(BARN.x,BARN.z+.35);box(lantern,0,2.10,0,.23,.32,.23,0x765335);const glow=new T.Mesh(new T.BoxGeometry(.15,.20,.15),new T.MeshStandardMaterial({color:0xffcf72,emissive:0xffaa44,emissiveIntensity:.65}));glow.position.y=2.1;lantern.add(glow);

box(shed,0,3.64,0,.18,.19,4.7,0x774c36);
box(shed,0,2.34,-1.86,6.6,.23,.22,0x805c39);
for(const x of [-3.25,3.25]){
 for(let row=0;row<(x<0?2:1);row++){box(shed,x,.32+row*.59,1.15,1.05,.56,1.15,0xd7ad51);for(const z of [.67,1.56]){box(shed,x,.32+row*.59,z,1.08,.57,.035,0xb48a3c)}for(let k=0;k<4;k++)box(shed,x-.36+k*.24,.61+row*.59,1.12,.025,.015,1.12,0xe9c56d)}
}
const bucket=mesh(shed,new T.CylinderGeometry(.24,.18,.34,12),0x82918d,2.65,.17,-1.42);const bucketRim=mesh(shed,new T.TorusGeometry(.24,.028,5,16),0xadb6aa,2.65,.34,-1.42);bucketRim.rotation.x=Math.PI/2;

const feedBins=[];
for(const s of STALLS){
 const trough=group(s.feedX,s.feedZ);box(trough,0,.29,0,1.85,.38,.55,0x8b6946);
 box(trough,0,.49,0,1.69,.08,.42,0x755b3e);
 for(const z of [-.25,.25])box(trough,0,.48,z,1.85,.23,.085,0xc09b67);
 for(const x of [-.88,.88])box(trough,x,.48,0,.09,.23,.55,0xa88457);
 const hay=box(trough,0,.54,0,1.56,.075,.34,0x90a64c);hay.visible=false;feedBins.push(hay);
 const post=group(s.postX,s.postZ);box(post,0,.61,0,.16,1.22,.16,0x82603d);
 const loop=mesh(post,new T.TorusGeometry(.10,.024,5,12),0x777c71,0,.85,-.10);loop.rotation.y=Math.PI/2;
}
for(const x of [12,18]){const r=group(x,15.45);for(const z of [-1.4,0,1.4])box(r,0,.60,z,.17,1.2,.17,0x805d3d);for(const y of [.39,.79])box(r,0,y,0,.13,.13,2.8,0xb48b56)}
const ranchObstacles=barnColliders();if(!fullMode)obstacles.push(...ranchObstacles);
const cows=[];
function cow(i){const stall=STALLS[i],node=group(stall.x,stall.z),body=new T.Group();node.add(body);node.rotation.y=Math.PI;
 const white=0xf4ecd6,dark=0x59473a;
 const torso=mesh(body,new T.IcosahedronGeometry(.72,2),white,0,.91,0);torso.scale.set(.83,.82,1.38);const neck=mesh(body,new T.IcosahedronGeometry(.39,2),white,0,1.08,.71);neck.scale.set(.88,1.05,1.12);
 for(const [x,y,z,sx,sy,sz] of [[.43,1.03,-.23,.16,.37,.49],[-.43,1.02,.29,.15,.35,.40],[.14,1.43,.22,.32,.12,.44]]){const m=ball(body,x,y,z,1,dark);m.scale.set(sx,sy,sz)}
 const head=new T.Group();body.add(head);head.position.set(0,1.14,.87);const skull=ball(head,0,0,0,.44,white);skull.scale.set(.92,.90,.85);
 const nose=mesh(head,new T.IcosahedronGeometry(.29,2),0xe6aa9d,0,-.14,.27);nose.scale.set(1.20,.70,.78);const forelock=ball(head,-.10,.22,.18,.19,dark);forelock.scale.set(1,.57,.60);const collar=mesh(body,new T.TorusGeometry(.32,.048,6,16),0x8b4b37,0,1.08,.72);collar.rotation.x=.08;const bell=mesh(body,new T.CylinderGeometry(.085,.13,.15,8),0xe3b955,0,.77,.88);
 const eyes=[],ears=[];for(const s of [-1,1]){ball(head,s*.16,-.12,.48,.034,0x76544c);eyes.push(ball(head,s*.27,.05,.20,.055,0x302d28));const ear=ball(head,s*.40,.08,-.03,.16,dark);ear.scale.set(1.3,.48,.58);ears.push(ear);const horn=cone(head,s*.22,.38,-.07,.085,.24,0xe3c9a1,6);horn.rotation.z=-s*.22}
 const legs=[];for(const x of [-.33,.33])for(const z of [-.55,.55]){const l=new T.Group();body.add(l);l.position.set(x,.66,z);box(l,0,-.23,0,.21,.47,.22,white);box(l,0,-.51,.03,.25,.16,.27,dark);legs.push(l)}
 const tail=new T.Group();body.add(tail);tail.position.set(0,1.03,-.88);box(tail,0,-.27,-.09,.075,.58,.08,dark);ball(tail,0,-.55,-.09,.095,dark);
 const jaw=ball(head,0,-.24,.25,.15,0xe6aa9d);jaw.scale.set(1.38,.45,.88);
 const tether=new T.Object3D();body.add(tether);tether.position.set(i?-.25:.25,1.04,.72);
 const rope=Array.from({length:5},()=>{const m=mesh(scene,new T.CylinderGeometry(.025,.025,1,6),0xb59a6f,0,0,0);m.castShadow=false;return m});
 cows.push({node,body,torso,head,eyes,ears,jaw,legs,tail,i,phase:i*2.7,tether,rope});
}
if(!networkMode){cow(0);cow(1);}
function updateNature(time,now,dt){
 for(const t of forest){t.crown.rotation.z=Math.sin(time*.9+t.phase)*.025;t.crown.rotation.x=Math.cos(time*.72+t.phase)*.018}
 for(let i=0;i<woodTrees.length;i++){const t=woodTrees[i],k=treeGrowth(state.nature.treeCut[i],now);t.trunk.visible=t.crown.visible=k>.12;t.stump.visible=k<.25;t.trunk.scale.setScalar(.22+.78*k);t.crown.scale.setScalar(.24+.76*k);t.crown.position.y=(2.1+((i+1)%3)*.25)*.72*(.22+.78*k)}
 for(const t of tallGrass){const k=grassGrowth(state.nature.grassCut[t.i],now);t.node.scale.y=.08+.92*k;t.node.rotation.z=Math.sin(time*1.7+t.i)*.035*k;t.node.rotation.x=Math.cos(time*1.35+t.i)*.024*k}
 for(const {leaf,s} of gateLeaves)leaf.rotation.y=s*cattleGate.progress*Math.PI/2;
 for(const c of cows){
  const pose=cowPose(c.i,time,state.nature.fedAt[c.i],now,state.nature.tied[c.i]),s=STALLS[c.i];
  c.node.position.set(pose.x,0,pose.z);c.node.rotation.y=pose.yaw;
  c.torso.scale.y=.82*pose.breath;c.head.rotation.x=approach(c.head.rotation.x,pose.head,6,dt);c.head.rotation.y=Math.sin(time*.85+c.phase)*.055;
  c.jaw.position.y=-.24-pose.chew*.035;for(const eye of c.eyes)eye.scale.y=pose.blink;
  for(let j=0;j<c.ears.length;j++)c.ears[j].rotation.z=(j?1:-1)*pose.ear;
  for(let j=0;j<4;j++)c.legs[j].rotation.x=Math.sin(time*1.2+c.phase+j)*(state.nature.tied[c.i]?.027:.11);
  c.tail.rotation.z=pose.tail;feedBins[c.i].visible=pose.eating;
  const from=new T.Vector3(s.postX,.85,s.postZ-.10),to=new T.Vector3();c.tether.getWorldPosition(to);
  const prev=new T.Vector3(),next=new T.Vector3(),direction=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(let j=0;j<c.rope.length;j++){const t0=j/c.rope.length,t1=(j+1)/c.rope.length;prev.lerpVectors(from,to,t0);next.lerpVectors(from,to,t1);prev.y-=Math.sin(t0*Math.PI)*.18;next.y-=Math.sin(t1*Math.PI)*.18;direction.subVectors(next,prev);const seg=c.rope[j];seg.visible=state.nature.tied[c.i];seg.position.copy(prev).add(next).multiplyScalar(.5);seg.scale.y=direction.length();seg.quaternion.setFromUnitVectors(up,direction.normalize())}
 }
}

buildArea="shared";
function cottage(x,z,name,variant){
 const g=group(x,z),shell=new T.Group(),roof=new T.Group(),furniture=new T.Group();
 g.add(shell,roof,furniture);
 const w=6.2,d=5.6,h=2.85,front=d/2,doorW=1.65,th=.22;
 const room={x,z,w,d,front,doorW,name,warehouse:variant,g,roof,shell,furniture,walls:[],colliders:[],open:false,progress:0};
 function wall(side,cx,cy,cz,ww,hh,dd){
 const m=box(shell,cx,cy,cz,ww,hh,dd,0xe5cf9b);
 room.walls.push({side,m});
 // A permanent solid lower wall remains visible even in camera cutaway.
 if(hh>1){box(g,cx,.29,cz,ww,.58,dd+.02,0xc9ac7d);box(g,cx,.59,cz,ww,.055,dd+.055,0xe9d2a5)}
 return m
}
 function solid(cx,cz,ww,dd){room.colliders.push(rect(x+cx,z+cz,ww,dd))}
 // Floor with wooden planks, threshold and foundation.
 box(g,0,.035,0,w,.08,d,0x9e7750);
 for(let i=0;i<10;i++)box(g,-w/2+.31+i*.62,.082,0,.607,.02,d-.2,i%3===0?0xc2a177:0xb79669);
 box(g,0,.045,front+.31,doorW+.6,.09,.65,0xb5a18a);
 // Four walls; front has a real doorway, not a painted-on door.
 wall("back",0,h/2,-d/2,w,h,th);
 for(const s of [-1,1]){
  const side=s<0?"left":"right";wall(side,s*w/2,h/2,0,th,h,d);
  const fw=(w-doorW)/2,cx=s*(doorW/2+fw/2);
  wall("front",cx,h/2,front,fw,h,th);
 }
 wall("front",0,2.58,front,doorW,.54,th);
 room.colliders.push(...roomWalls(room));
 const trim=new T.Group();g.add(trim);
 for(const s of [-1,1]){room.walls.push({side:"front",m:box(trim,s*(doorW/2+.05),1.18,front,.13,2.36,.32,0x77543c)});box(trim,s*(doorW/2+.05),.29,front,.13,.58,.32,0x77543c)}
 room.walls.push({side:"front",m:box(trim,0,2.36,front,doorW+.3,.16,.32,0x77543c)});
 const hinge=new T.Group();hinge.position.set(-doorW/2,0,front);g.add(hinge);room.hinge=hinge;
 box(hinge,doorW/2,1.15,0,doorW-.06,2.25,.13,0x8e5e3c);
 for(const yy of [.32,1.14,1.94])box(hinge,doorW/2,yy,.08,doorW-.15,.09,.035,0x6f462e);
 ball(hinge,doorW-.22,1.12,.12,.085,0xe5b956);ball(hinge,doorW-.22,1.12,-.12,.085,0xe5b956);
 // Gable roof: two slopes, ridge and chimney. Roof is removed in cutaway mode.
 const slope=Math.atan2(1.45,w/2+.32),length=Math.hypot(w/2+.32,1.45);
 for(const s of [-1,1]){const r=box(roof,s*(w/2+.32)/2,h+.64,0,length,.20,d+.65,variant?0x68847a:0xad6244);r.rotation.z=-s*slope}
 box(roof,0,h+1.41,0,.17,.19,d+.68,0x79523e);
 if(!variant)box(roof,1.45,h+.89,-.85,.55,1.55,.55,0x815a46);
 // Roof shingle detail is instanced: both slopes cost a single extra draw call.
 const shingles=new T.InstancedMesh(new T.BoxGeometry(.49,.055,.62),new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),154);
 const tile=new T.Object3D(),shade=new T.Color();let tileN=0;
 for(const side of [-1,1])for(let row=0;row<7;row++)for(let col=0;col<11;col++){
  const u=(row-3)*.48;tile.position.set(side*(w/2+.32)/2+u*Math.cos(slope),h+.64-side*u*Math.sin(slope)+.125,-(d+.65)/2+.30+col*.56);
  tile.rotation.set(0,0,-side*slope);tile.updateMatrix();shingles.setMatrixAt(tileN,tile.matrix);
  shade.setHex(variant?[0x68847a,0x78958a,0x607c73][(row+col)%3]:[0xad6244,0xbd7650,0xa45d41][(row+col)%3]);shingles.setColorAt(tileN++,shade);
 }
 shingles.count=tileN;shingles.castShadow=true;shingles.receiveShadow=true;roof.add(shingles);
 for(const side of [-1,1])for(const zEdge of [-d/2-.34,d/2+.34]){const fascia=box(roof,side*(w/2+.32)/2,h+.64,zEdge,length+.05,.18,.12,0x805a3f);fascia.rotation.z=-side*slope;}
 // Close the exposed gables with triangular wall panels.
 const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,1.38);shape.closePath();
 for(const side of [-1,1]){const panel=mesh(roof,new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),variant?0xb28b5e:0xe5cf9b,0,h,side*(d/2)-.06)}
 if(variant){
  box(g,0,2.60,front+.20,1.76,.30,.11,0x785438);
  const signCanvas=document.createElement("canvas");signCanvas.width=256;signCanvas.height=48;const sc=signCanvas.getContext("2d");sc.fillStyle="#785438";sc.fillRect(0,0,256,48);sc.fillStyle="#f5e6bb";sc.font="bold 28px sans-serif";sc.textAlign="center";sc.textBaseline="middle";sc.fillText("WAREHOUSE",128,24);
  const st=new T.CanvasTexture(signCanvas);st.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(1.68,.29),new T.MeshBasicMaterial({map:st}));sign.position.set(0,2.60,front+.27);g.add(sign);
 }
 for(const s of [-1,1]){const win=box(shell,s*1.86,1.65,front+.13,1.02,.86,.10,0x6a99a3);room.walls.push({side:"front",m:win});for(const yy of [-.44,.44])room.walls.push({side:"front",m:box(shell,s*1.86,1.65+yy,front+.19,1.16,.08,.10,0xf0d6a0)});room.walls.push({side:"front",m:box(shell,s*1.86,1.65,front+.19,.08,.86,.10,0xf0d6a0)})}
 // Window boxes, timber corners and lanterns stay within the facade/roof footprint
 // and participate in the same camera cutaway as the front wall.
 for(const side of [-1,1]){
  const xw=side*1.86;
  room.walls.push({side:"front",m:box(shell,xw,1.12,front+.18,1.24,.22,.24,0x936b45)});
  if(!variant)for(let i=0;i<5;i++){const x=xw-.46+i*.23;room.walls.push({side:"front",m:ball(shell,x,1.27,front+.22,.12,i%2?0x7e9d56:0xdcb36d)});}
  for(const y of [.74,2.44])room.walls.push({side:"front",m:box(shell,side*(w/2-.12),y,front+.11,.19,.26,.12,0x886443)});
  room.walls.push({side:"front",m:box(shell,side*(doorW/2+.37),2.0,front+.17,.16,.27,.20,0x72543d)});
  room.walls.push({side:"front",m:box(shell,side*(doorW/2+.37),2.0,front+.28,.10,.17,.06,0xe5b966)});
 }
 // Interior furniture sits on the same walkable world, with independent collision.
 if(!variant){
 box(furniture,-1.8,.34,-1.6,1.52,.51,1.8,0x805b41);box(furniture,-1.8,.67,-1.6,1.42,.22,1.72,0xf2e6ce);box(furniture,-1.8,.83,-1.97,1.28,.18,.58,0xe7eee4);box(furniture,-1.8,.81,-1.23,1.42,.13,1.04,variant?0x658c84:0xb96c55);box(furniture,-1.8,.85,-2.48,1.55,1.02,.16,0x6c4d38);solid(-2.04,-1.72,1.99,2.05);
 box(furniture,1.95,.53,-1.95,1.38,.96,.91,0x996c47);box(furniture,1.95,1.04,-1.95,1.51,.13,1.03,0xc79d62);solid(2.12,-2.06,1.76,1.36);
 for(let i=0;i<3;i++)box(furniture,1.95,.33+i*.29,-1.45,1.15,.23,.06,0xb38353);
 box(furniture,2.04,.69,.38,1.37,.13,1.06,0xc89b61);for(const xx of [1.5,2.58])for(const zz of [0,.76])box(furniture,xx,.36,zz,.12,.60,.12,0x845b41);solid(2.14,.38,1.72,1.16);
  // Small wooden stool beside the table, with a clear aisle to the door.
  box(furniture,HOME_SEAT.x,HOME_SEAT.top-.05,HOME_SEAT.z,.54,.10,.54,0xc89b61);for(const dx of [-.19,.19])for(const dz of [-.19,.19])box(furniture,HOME_SEAT.x+dx,.17,HOME_SEAT.z+dz,.075,.34,.075,0x845b41);solid(HOME_SEAT.x,HOME_SEAT.z,.54,.54);
 const vase=mesh(furniture,new T.CylinderGeometry(.12,.17,.25,9),0x6e9790,2.18,.9,.34);ball(furniture,2.18,1.12,.34,.20,0x71964a);
 box(furniture,0,.108,-.33,1.42,.015,1.62,0x69877a);for(const s of [-1,1])box(furniture,s*.63,.12,-.33,.08,.015,1.45,0xe3c58b);
 }else{
  // Walkable storage room: racks at the rear and sides, open central aisle.
  const stored=Object.fromEntries(STORAGE_ITEMS.map(k=>[k,[]]));room.stored=stored;
  for(const side of [-1,1]){
   const xx=side*2.17;
   for(const zz of [-2.24,-.75])for(const yy of [.10,1.12])box(furniture,xx,yy,zz,.98,.13,1.45,0xa77b4a);
   for(const dx of [-.48,.48])for(const zz of [-2.95,-1.52,-.03])box(furniture,xx+dx,.82,zz+.25,.11,1.63,.11,0x745337);
   solid(xx,-1.48,1.14,2.90);
  }
  const counter=group(x,z);g.remove(counter);scene.remove(counter);g.add(counter);counter.position.set(0,0,-2.06);
  box(counter,0,.43,0,1.30,.70,.84,0x92704a);box(counter,0,.84,0,1.48,.14,.96,0xd1ae76);solid(0,-2.06,1.48,.96);
  for(let i=0;i<6;i++){
   const sack=new T.Group();furniture.add(sack);sack.position.set(-2.17,.32+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   const bag=ball(sack,0,0,0,.25,0xd5b780);bag.scale.set(.9,1.17,.9);box(sack,0,.24,0,.15,.09,.15,0x987340);stored.wheat.push(sack);
   const crate=new T.Group();furniture.add(crate);crate.position.set(2.17,.34+Math.floor(i/3)*1.02,-2.20+(i%3)*.52);
   box(crate,0,0,0,.43,.40,.43,0xa97b49);for(const yy of [-.12,.12])box(crate,0,yy,.225,.43,.065,.03,0xe0b17a);stored.seeds.push(crate);
  }
  for(let i=0;i<3;i++){const bottle=new T.Group();counter.add(bottle);bottle.position.set(-.43+i*.42,.98,.03);milkJug(bottle);stored.milk.push(bottle)}
  for(let i=0;i<4;i++){const egg=eggModel(counter,-.45+i*.28,.93,.28);stored.eggs.push(egg)}
  for(let i=0;i<VEGETABLES.length;i++){
   const id=VEGETABLES[i],c=CROPS[id],side=i%2?1:-1,x=side*2.17,z=-.89+Math.floor(i/2)*.24,y=1.28;
   const display=new T.Group();furniture.add(display);display.position.set(x,y,z);
   for(let k=0;k<3;k++){const item=ball(display,(k-1)*.11,0,0,.085,c.color);item.scale.set(id==="carrot"?.55:1,id==="carrot"||id==="corn"?1.6:.85,1)}
   stored[id].push(display);
   const seedBag=ball(furniture,x,.28,z,.095,0xd9be8b);seedBag.scale.set(.85,1.2,.85);stored[c.seedKey].push(seedBag);
  }
  room.storagePoint={x,z:z-.77};
  if(v012Mode){room.farmerRack=buildFarmerToolRack({T,parent:furniture,box,mesh});room.ranchRack=buildProfessionToolRack({T,parent:furniture,box,mesh,role:"Rancher",positions:[[-2.17,.22,-2.05],[-2.17,1.2,-1.35],[2.17,.65,-1.95],[2.17,.2,-.75],[0,.93,-2.06]]});room.ranchRack.root.visible=false;}
 }
 const lamp=new T.PointLight(0xffd6a0,6,8,2);lamp.position.set(0,2.2,-.6);lamp.visible=false;g.add(lamp);room.lamp=lamp;
 houses.push(room);obstacles.push(...room.colliders);
}
for(const h of HOUSES)cottage(h.x,h.z,h.name,h.variant);
renderer.domElement.dataset.farmhouse=JSON.stringify(HOUSES.find(h=>!h.variant));
// Two purpose-built shops, facing the road. Model footprints and counter zones share layout data.
const merchants=[];
function shopSign(node,label,sub,color){
 const c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");
 ctx.fillStyle=color;ctx.fillRect(0,0,512,128);ctx.strokeStyle="#e9d7ac";ctx.lineWidth=5;ctx.strokeRect(9,9,494,110);
 ctx.textAlign="center";ctx.fillStyle="#fff4d9";ctx.font="bold 39px Georgia";ctx.shadowColor="#22180f66";ctx.shadowOffsetY=2;ctx.fillText(label,256,55,460);ctx.shadowOffsetY=0;ctx.font="600 19px Georgia";ctx.fillText(sub,256,91);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(3.65,.88),new T.MeshBasicMaterial({map:tex}));sign.rotation.y=Math.PI;sign.position.set(0,2.58,-1.58);node.add(sign);
}
function crate(node,x,y,z,kind){
 box(node,x,y+.14,z,.66,.28,.56,0x95683e);
 for(const s of [-1,1]){box(node,x+s*.31,y+.21,z,.055,.33,.57,0xc6a171);box(node,x,y+.21,z+s*.26,.66,.33,.055,0xc6a171)}
 if(kind==="wheat")for(let k=0;k<5;k++){const xx=x-.22+k*.11;const stem=box(node,xx,y+.42,z,.025,.30,.025,0xb29a47);stem.rotation.z=(k-2)*.12;mesh(node,new T.CapsuleGeometry(.045,.13,2,5),0xe2bc58,xx,y+.62,z)}
 else for(let k=0;k<5;k++){const b=ball(node,x-.20+k*.10,y+.35,z+(k%2)*.10,.085,kind==="seed"?0xcab182:0xb49d69);b.scale.set(.82,1.2,.85)}
}
function sack(node,x,y,z,shade){const b=ball(node,x,y+.24,z,.30,shade);b.scale.set(.83,1.05,.70);mesh(node,new T.CylinderGeometry(.095,.13,.12,7),shade,x,y+.51,z);box(node,x,y+.48,z,.24,.035,.23,0x8e6c41)}
function createShop(s){
 const n=group(s.x,s.z),seed=s.id==="seed",accent=seed?0x547b58:0xb76b42,trim=seed?0x819a65:0xd9a15f;
 box(n,0,.055,0,s.w,.11,s.d,0xab875b);
 for(let i=0;i<10;i++)box(n,-2.0+i*.44,.115,0,.43,.035,2.94,i%2?0xc9ac79:0xbfa06b);
 box(n,0,1.23,1.36,4.2,2.28,.19,0xdac296);
 for(let i=0;i<7;i++)box(n,0,.25+i*.31,1.23,4.0,.025,.025,0xb79a67);
 for(const x of [-2.04,2.04]){for(const z of [-1.36,1.36]){box(n,x,1.54,z,.19,3.02,.19,0x77563b);box(n,x,.25,z,.30,.40,.30,0x9e8056)}
  box(n,x,.77,.60,.16,1.35,1.55,0xb89a65);
  const brace=box(n,x,2.47,-1.05,.13,.65,.13,0x77563b);brace.rotation.x=.62;
 }
 box(n,0,2.96,0,4.48,.18,3.14,0x74513b);
 for(let i=0;i<8;i++){const tile=box(n,-2.0+i*.57,3.18,-.50,.56,.14,2.36,i%2?accent:0xe5d5ad);tile.rotation.x=.14;box(n,-2.0+i*.57,3.04,-1.66,.56,.26,.11,i%2?accent:0xe5d5ad)}
 for(const k of [-1,1]){const roof=box(n,k*1.17,3.22,.75,2.46,.16,1.66,accent);roof.rotation.z=-k*.18}
 box(n,0,3.47,.75,.15,.14,1.72,0x79543a);
 box(n,0,.63,-.97,3.76,1.04,.75,0x916944);
 for(let i=0;i<8;i++)box(n,-1.65+i*.47,.64,-1.36,.43,.83,.035,i%2?0xb68a55:0xae8050);
 box(n,0,1.18,-.97,3.92,.15,.89,0xd6b686);
 box(n,0,.37,-1.4,3.87,.10,.08,0x765236);
 shopSign(n,seed?"SEED & SUPPLY":"HARVEST EXCHANGE",networkMode?(seed?"WHEAT SEEDS":"WHEAT PRODUCE"):(seed?"8 SEED VARIETIES":"FRESH CROPS & MILK"),seed?"#426e50":"#914f32");
 for(const y of [.66,1.27,1.89])box(n,-1.28,y,1.01,1.28,.10,.58,0x9e7748);
 for(let i=0;i<3;i++){if(seed){sack(n,-1.68+i*.42,.72,1.01,0xcdb58a);crate(n,-1.28,1.33,1.01,"seed")}
 else {crate(n,-1.28,.72+i*.61,1.01,"wheat")}}
 crate(n,-1.39,1.26,-.98,seed?"seed":"wheat");crate(n,-.58,1.26,-.98,seed?"seed":"wheat");
 for(let j=0;j<3;j++){const v=ball(n,.12+j*.22,1.38,-1.04,.09,[0xd95b43,0x82ac5d,0xe89b42][j]);v.scale.set(.8,1,.8)}
 if(seed){sack(n,1.38,1.26,-.95,0xc7ad7f);sack(n,.83,1.26,-.95,0xd3be96)}
 else{crate(n,1.24,1.26,-.95,"wheat");sack(n,1.4,.13,.80,0xc6ae83)}
 // Merchant behind the counter, with a subtle idle animation.
 const npc=new T.Group();n.add(npc);npc.position.set(.55,0,.12);npc.rotation.y=Math.PI;
 box(npc,0,.90,0,.61,.72,.40,trim);ball(npc,0,1.46,0,.30,0xe0ae83);
 for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);
 for(const x of [-.40,.40])box(npc,x,.87,0,.19,.55,.21,0xd6a17a);
 for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);
 mesh(npc,new T.CylinderGeometry(.39,.39,.075,12),seed?0xbca46d:0x986b45,0,1.64,0);
 mesh(npc,new T.CylinderGeometry(.25,.31,.22,12),seed?0xd0b779:0xb58557,0,1.77,0);
 merchants.push(npc);
 const lantern=box(n,-1.93,2.04,-1.4,.20,.29,.20,0x6b5438);
 const glass=new T.Mesh(new T.BoxGeometry(.14,.19,.14),new T.MeshStandardMaterial({color:0xffcf78,emissive:0xffbb66,emissiveIntensity:.45}));glass.position.set(-1.93,2.04,-1.51);n.add(glass);
}
function createToolShed(s){
 const n=group(s.x,s.z);
 box(n,0,.06,0,4.4,.12,3,0xa78a63);
 for(let i=0;i<9;i++)box(n,-1.96+i*.49,.13,0,.48,.035,2.96,i%2?0xbda07a:0xc9aa7c);
 for(let i=0;i<9;i++)box(n,0,.29+i*.29,1.36,4.2,.28,.16,i%2?0xb48c60:0xc29b6c);
 for(const x of [-2.02,2.02]){for(const z of [-1.35,1.35])box(n,x,1.49,z,.22,2.98,.22,0x72533c);box(n,x,.78,.30,.17,1.25,2.05,0x98734e)}
 for(const sign of [-1,1]){
  const roof=box(n,sign*1.13,3.00,0,2.57,.19,3.40,0x596b68);roof.rotation.z=-sign*.29;
  for(let k=0;k<6;k++){const u=.18+k*.39,edge=box(n,sign*u,3.40-u*.29,0,.055,.06,3.42,0x83918b);edge.rotation.z=-sign*.29}
 }
 box(n,0,3.42,0,.17,.17,3.46,0x5c5041);
 box(n,0,2.47,-1.39,4.23,.22,.20,0x76543b);
 shopSign(n,fullMode?"CRAFTSMAN WORKSHOP":"THE TOOL SHED",fullMode?"TOOLS · FURNITURE":networkMode?"LOCAL FARM ONLY":"FARM GEAR  •  WORKSHOP","#555f50");
 box(n,0,.60,-.95,3.75,1.0,.72,0x966d46);box(n,0,1.15,-.95,3.94,.16,.86,0xcda875);
 for(let i=0;i<8;i++)box(n,-1.63+i*.46,.62,-1.33,.42,.86,.035,i%2?0xaa8156:0xb58d60);
 // Tool rack: actual hoe, axe, sickle silhouettes, a can and milk pail.
 box(n,-.83,1.78,1.18,2.18,.14,.13,0x75533a);
 for(let i=0;i<3;i++){
  const x=-1.64+i*.7;box(n,x,1.42,1.05,.075,1.22,.075,0x886443);
  if(i===0)box(n,x+.12,2.02,1.05,.39,.13,.10,0x9da7a2);
  if(i===1){const blade=box(n,x+.13,1.96,1.05,.32,.28,.10,0xaeb6b0);blade.rotation.z=-.18}
  if(i===2){const blade=mesh(n,new T.TorusGeometry(.22,.047,5,14,Math.PI*1.15),0xb7c1ba,x+.06,2.0,1.05);blade.rotation.z=.4}
 }
 const pail=mesh(n,new T.CylinderGeometry(.21,.16,.32,10),0x9caaa6,-1.30,1.38,-.95);const handle=mesh(n,new T.TorusGeometry(.19,.025,5,12,Math.PI),0x677775,-1.30,1.53,-.95);
 box(n,1.15,1.43,-.97,.49,.40,.36,0x709995);const spout=box(n,1.49,1.52,-.97,.43,.09,.09,0x709995);spout.rotation.z=.32;
 sack(n,1.55,.14,.92,0xcdb58a);crate(n,-1.52,.14,.82,"seed");
 const npc=new T.Group();n.add(npc);npc.position.set(.45,0,.1);npc.rotation.y=Math.PI;box(npc,0,.9,0,.61,.72,.4,0x697e70);box(npc,0,.86,.21,.43,.55,.045,0x9e7651);ball(npc,0,1.46,0,.30,0xe0ae83);for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);for(const x of [-.4,.4])box(npc,x,.87,0,.19,.55,.21,0xd6a17a);for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);mesh(npc,new T.CylinderGeometry(.30,.34,.14,12),0x765b43,0,1.68,0);merchants.push(npc);
}
function createVillageShop(s){
 const cafe=s.id==="cafe",node=group(s.x,s.z),accent=cafe?0x9b5543:0xc39452;
 box(node,0,.06,0,4.4,.12,3,0xb49a71);
 box(node,0,1.35,1.35,4.2,2.48,.2,cafe?0xedd8ae:0xc7a16b);
 for(const x of [-2.05,2.05]){for(const z of [-1.35,1.35])box(node,x,1.48,z,.20,2.96,.20,0x79573b);box(node,x,.7,.7,.16,1.2,1.4,0xb68f5f)}
 for(const side of [-1,1]){const roof=box(node,side*1.14,3.05,0,2.55,.19,3.35,accent);roof.rotation.z=-side*.30}
 box(node,0,3.45,0,.17,.16,3.4,0x74513b);
 for(let i=0;i<8;i++){const a=box(node,-1.96+i*.56,2.62,-1.53,.56,.10,.91,i%2?accent:0xead9b5);a.rotation.x=.20}
 shopSign(node,cafe?(fullMode?"CHEF KITCHEN":"THE FARM KITCHEN"):(fullMode?"RANCHER STATION":"EGG & POULTRY"),fullMode?(cafe?"MEALS · RECIPES":"ANIMAL PRODUCTION"):networkMode?"LOCAL FARM ONLY":cafe?"FRESH BREAD & STEW":"FRESH EGGS & FEED",cafe?"#8d4939":"#816239");
 box(node,0,.6,-.95,3.75,1,.72,0x986e45);box(node,0,1.15,-.95,3.94,.16,.86,0xd2b27e);
 for(let i=0;i<8;i++)box(node,-1.65+i*.47,.63,-1.33,.43,.83,.035,i%2?0xb58c5b:0xa77b4d);
 if(cafe){
  for(let i=0;i<4;i++){const loaf=ball(node,-1.45+i*.34,1.29,-.97,.20,0xd8a05a);loaf.scale.set(1.1,.58,.78);for(let k=0;k<2;k++)box(node,-1.50+i*.34+k*.10,1.40,-.97,.026,.018,.12,0xf1cc89)}
  const pot=mesh(node,new T.CylinderGeometry(.29,.24,.28,12),0x66716a,.95,1.39,-.97);mesh(node,new T.CylinderGeometry(.30,.30,.05,12),0x9da79b,.95,1.56,-.97);ball(node,.95,1.63,-.97,.065,0x64543e);
  box(node,1.35,1.8,1.18,1.12,.12,.42,0x9c734a);for(let i=0;i<3;i++){const bowl=mesh(node,new T.CylinderGeometry(.15,.08,.12,10),0xe2c59a,1.03+i*.32,1.91,1.16)}
 }else{
  for(let j=0;j<2;j++){box(node,-1.25+j*.80,1.26,-.97,.70,.12,.48,0x987343);for(let i=0;i<6;i++)eggModel(node,-1.47+j*.80+(i%3)*.20,1.42,-1.07+Math.floor(i/3)*.19)}
  sack(node,1.25,1.25,-.95,0xd7ba85);sack(node,1.52,.13,.85,0xc7a776);
 }
 const npc=new T.Group();node.add(npc);npc.position.set(.45,0,.12);npc.rotation.y=Math.PI;box(npc,0,.9,0,.61,.72,.4,cafe?0x9d5e4f:0x7f925f);box(npc,0,.86,.22,.42,.55,.045,0xe7d5b6);ball(npc,0,1.46,0,.30,0xdfae86);for(const x of [-.15,.15])box(npc,x,.34,0,.22,.54,.24,0x594c3d);for(const x of [-.4,.4])box(npc,x,.87,0,.19,.55,.21,0xd6a17a);for(const x of [-.11,.11])ball(npc,x,1.49,.265,.028,0x413b2f);mesh(npc,new T.CylinderGeometry(.34,.35,.13,12),cafe?0xf3e8d0:0xc4a16c,0,1.73,0);merchants.push(npc);
}
for(const s of SHOPS){buildArea=fullMode&&s.id==="poultry"?"legacy-ranch":workspaceShopLayer(s.id);if(s.id==="tools")createToolShed(s);else if(s.id==="poultry"||s.id==="cafe")createVillageShop(s);else createShop(s);}
buildArea=fullMode?"legacy-ranch":"rancher";
// Walk-in chicken run with a central opening, shelter, feeder and accessible nesting shelf.
const coop=group(COOP.x,COOP.z);
box(coop,0,.025,0,5.85,.05,4.85,0xb8a176);
function coopRail(x,z,w,d){const v=d>w,L=Math.max(w,d),N=Math.ceil(L/1.25);for(let j=0;j<=N;j++){const k=-L/2+j*L/N;box(coop,x+(v?0:k),.50,z+(v?k:0),.15,1,.15,0x8e6d43)}for(const y of [.27,.68])box(coop,x,y,z,w,.12,d,0xc4a273)}
coopRail(-3,0,.12,5);coopRail(3,0,.12,5);coopRail(0,2.5,6,.12);coopRail(-2,-2.5,2,.12);coopRail(2,-2.5,2,.12);
const coopHouse=group(-3.35,19.5);
box(coopHouse,0,.38,0,2.3,.18,1.3,0xb18b5d);
for(const x of [-1.04,1.04])for(const z of [-.53,.53])box(coopHouse,x,.19,z,.16,.38,.16,0x79583e);
for(let i=0;i<5;i++)box(coopHouse,0,.59+i*.25,.59,2.30,.24,.14,0xb78b56);
for(const x of [-1.08,1.08])box(coopHouse,x,1.10,0,.15,1.3,1.27,0xb78b56);
for(const side of [-1,1]){const roof=box(coopHouse,side*.61,1.96,0,1.38,.14,1.65,0xb56d45);roof.rotation.z=-side*.36}
box(coopHouse,0,2.21,0,.12,.13,1.69,0x78543c);
for(const x of [-.37,.37]){box(coopHouse,x,.59,-.38,.68,.12,.54,0xd4b16f);box(coopHouse,x,.87,-.10,.69,.46,.10,0x9d784b)}
const ramp=box(coopHouse,0,.22,-.92,.55,.10,.82,0xa47d50);ramp.rotation.x=-.35;
const nestEggs=[];for(let i=0;i<2;i++)nestEggs.push(eggModel(coopHouse,-.37+i*.74,.72,-.44));
const feeder=group(-6.7,17.8);mesh(feeder,new T.CylinderGeometry(.31,.27,.17,12),0xb96e49,0,.085,0);mesh(feeder,new T.CylinderGeometry(.15,.21,.42,12),0xd4c5a2,0,.30,0);const feedTop=cone(feeder,0,.57,0,.23,.18,0xa66547,12);
const hens=[];
for(let i=0;i<(networkMode?0:3);i++){const node=group(-5,18),b=new T.Group();node.add(b);const c=[0xf6e9d0,0xc88c53,0xe7c8a0][i];
 const torso=ball(b,0,.38,0,.29,c);torso.scale.set(.83,.90,1.16);
 const head=new T.Group();b.add(head);head.position.set(0,.58,.23);ball(head,0,.02,0,.16,c);
 const beak=cone(head,0,-.015,.17,.065,.14,0xe9ab43,5);beak.rotation.x=Math.PI/2;
 for(let j=0;j<3;j++){const comb=ball(head,0,.15+j*.012,-.06+j*.055,.049,0xc6533e);comb.scale.set(.65,1.3,.8)}
 for(const x of [-.11,.11])ball(head,x,.045,.11,.021,0x372c27);
 const wings=[];for(const s of [-1,1]){const w=ball(b,s*.20,.39,-.025,.18,c===0xf6e9d0?0xe7d4b4:0xb77c46);w.scale.set(.45,.70,1.1);wings.push(w)}
 for(let j=0;j<3;j++){const feather=ball(b,(j-1)*.075,.53,-.29,.13,c);feather.scale.set(.48,1.15,.65);feather.rotation.x=-.55}
 const legs=[];for(const x of [-.10,.10]){const leg=new T.Group();b.add(leg);leg.position.set(x,.23,0);box(leg,0,-.09,0,.035,.18,.035,0xd8a346);box(leg,0,-.19,.04,.09,.03,.12,0xd8a346);legs.push(leg)}
 hens.push({node,b,head,wings,legs,i});
}
const poultryObstacles=coopColliders();if(!fullMode)obstacles.push(...poultryObstacles);
function updateHens(t,now){
 const feeding=state.poultry.fedAt>0&&now-state.poultry.fedAt<7000;
 for(const hen of hens){const q=henPose(hen.i,t,feeding);hen.node.position.set(q.x,0,q.z);hen.node.rotation.y=q.yaw;hen.b.position.y=q.bob;hen.head.rotation.x=q.peck?.65+.13*Math.sin(t*13+hen.i):.06*Math.sin(t*4+hen.i);for(let j=0;j<2;j++){hen.legs[j].rotation.x=feeding?0:Math.sin(t*9+j*Math.PI+hen.i)*.30;hen.wings[j].rotation.z=Math.sin(t*2+hen.i+j)*.045}}
 for(const egg of nestEggs)egg.visible=!networkMode&&eggReady(state,now);
}


// The same slot data drives the render geometry, collision and save state.
buildArea="starter";
const fenceSlots=v012Mode?V012_FENCE_SLOTS:FENCE_SLOTS;
const fences=fenceSlots.map((f,i)=>{
 const node=group(f.x,f.z);node.rotation.y=f.vertical?Math.PI/2:0;
 for(const x of [-f.length/2,f.length/2])box(node,x,.5,0,.16,1,.16,0xbda279);
 for(const y of [.36,.76])box(node,0,y,0,f.length,.13,.12,0xd3b789);
 const ghost=group(f.x,f.z);ghost.rotation.y=node.rotation.y;
 const marker=box(ghost,0,.045,0,f.length,.025,.13,0xb5cb86);marker.castShadow=false;
 node.visible=state.fences[i];ghost.visible=false;
 return {...f,node,ghost};
});
if(!fullMode)obstacles.push(...SHOPS.map(shopBounds),...pondColliders());
let buildMode=null;
const soilTexture=surfaceTexture("soil");soilTexture.repeat.set(2,2);
const drySoil=new T.MeshStandardMaterial({color:0x8d5738,map:soilTexture,roughness:1}),wetSoil=new T.MeshStandardMaterial({color:0x513825,map:soilTexture,roughness:1});
const stemGeo=new T.CylinderGeometry(.025,.04,.64,5),leafGeo=new T.SphereGeometry(.16,5,3),grainGeo=new T.ConeGeometry(.105,.26,6);
const stemMat=mat(0x66853e),leafMat=mat(0x699b43),grainMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.86});
const dummy=new T.Object3D(),grainGreen=new T.Color(0x95b64d),grainGold=new T.Color(0xe3b64d);
const veggieGeo={stem:new T.CylinderGeometry(.032,.045,1,6),leaf:new T.SphereGeometry(.23,7,5),fruit:new T.IcosahedronGeometry(1,1),root:new T.ConeGeometry(1,1,7),cob:new T.CapsuleGeometry(1,1,3,6)};
const veggieMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
function vegetableMeshes(node){
 const out={};for(const [k,geo] of Object.entries(veggieGeo)){const m=new T.InstancedMesh(geo,veggieMat,112);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;node.add(m);out[k]=m}return out
}
const vegTint=new T.Color();
function vegetablePart(v,k,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
 const m=v[k],i=m.count;if(i>=112)return;m.count++;setInstance(m,i,x,y,z,sx,sy,sz,rx,ry,rz);m.setColorAt(i,vegTint.set(color))
}
function vegetablePlant(v,id,x,z,stage,j){
 const s=Math.max(.13,stage),base=.19,h=s*(id==="corn"?1.35:id==="tomato"?.95:id==="pepper"?.72:.34),green=0x528d3e,leaf=0x75a849;
 const add=(k,xx,y,zz,sx,sy,sz,c,rx=0,ry=0,rz=0)=>vegetablePart(v,k,x+xx,base+y,z+zz,sx,sy,sz,c,rx,ry,rz);
 if(extraLandCrops.includes(id)){
  const tall=s*(id==="coffee"?.75:id==="fiber"?.85:id==="flower"?.56:.32);
  add("stem",0,tall/2,0,.65,tall,.65,green);
  for(let k=0;k<5;k++){const ang=k*2.4+j*.43;add("leaf",Math.cos(ang)*.10*s,tall*(.25+k*.14),Math.sin(ang)*.10*s,.66*s,id==="grass"?.9*s:.26*s,.35*s,k%2?leaf:green,0,ang,.28);}
  if(stage>.55&&id==="flower"){for(let k=0;k<5;k++){const ang=k*Math.PI*2/5;add("fruit",Math.cos(ang)*.075*s,tall,Math.sin(ang)*.075*s,.075*s,.045*s,.075*s,0xc994cd);}add("fruit",0,tall+.025*s,0,.055*s,.04*s,.055*s,0xe6ba59);}
  if(stage>.55&&id==="coffee"){for(let k=0;k<3;k++){const ang=k*2.1;add("fruit",Math.cos(ang)*.10*s,tall*.7,Math.sin(ang)*.10*s,.065*s,.065*s,.065*s,stage>=1?0xa94735:0x799749);}}
  if(stage>.55&&id==="fiber")add("fruit",0,tall+.03,0,.13*s,.12*s,.13*s,0xe9e2c9);
 }else if(["cabbage","lettuce","pumpkin"].includes(id)){
  for(let k=0;k<5;k++){const a=k*6.283/5+j*.27;add("leaf",Math.cos(a)*.16*s,.08*s,Math.sin(a)*.16*s,1.05*s,.35*s,.80*s,k%2?leaf:green,0,-a,.27)}
  if(id==="cabbage"||id==="lettuce"){add("fruit",0,.16*s,0,.23*s,.20*s,.23*s,id==="cabbage"?0x9dbd71:0xb3d77b);if(stage>.6)add("leaf",0,.24*s,0,.8*s,.36*s,.85*s,0x8bb95b)}
  else if(stage>.45){add("fruit",0,.14*s,0,.29*s,.21*s,.29*s,stage>.85?0xdd8736:0x749647);add("stem",0,.36*s,0,.75,.10*s,.75,0x6d8142)}
 }else if(id==="carrot"){
  for(let k=0;k<5;k++){const a=k*2.4;add("leaf",Math.cos(a)*.08*s,.15*s,Math.sin(a)*.08*s,.32*s,.92*s,.29*s,k%2?leaf:green,0,a,(k-2)*.27)}
  if(stage>.45)add("root",0,.04,0,.095*s,.23*s,.095*s,0xe89b42,0,0,Math.PI)
 }else{
  add("stem",0,h/2,0,1,h,1,green);
  for(let k=0;k<4;k++){const a=k*2.4+j*.4;add("leaf",Math.cos(a)*.13*s,h*(.35+k*.15),Math.sin(a)*.13*s,(id==="corn"?1.4:.85)*s,.16*s,.62*s,k%2?leaf:green,0,a,.45)}
  if(stage>.50){const ripe=stage>=1;for(let k=0;k<2;k++){const a=k*Math.PI+j*.63;if(id==="corn"){add("cob",Math.cos(a)*.095*s,h*.63,Math.sin(a)*.095*s,.085*s,.15*s,.085*s,ripe?0xe5bf53:0x90b35e,0,0,.22)}else{add("fruit",Math.cos(a)*.13*s,h*(.48+k*.18),Math.sin(a)*.13*s,.105*s,(id==="pepper"?.16:.11)*s,.105*s,ripe?(id==="pepper"?0xce4c37:0xe0573d):0x79a84d);add("stem",Math.cos(a)*.13*s,h*(.48+k*.18)+.10*s,Math.sin(a)*.13*s,.6,.07*s,.6,green)}}}
 }
}
const plots=FIELD_SLOTS.map((slot,i)=>{
 const {x,z}=slot,node=group(x,z),ghost=group(x,z),crops=[];
 // Low earth bed, weathered edging and rounded raised furrows rather than tall boards.
 box(node,0,.065,0,3.72,.13,3.42,0x785337);
 for(const xx of [-1.79,1.79])box(node,xx,.11,0,.11,.13,3.42,0xa27d51);
 for(const zz of [-1.65,1.65])box(node,0,.11,zz,3.5,.13,.11,0xa27d51);
 const soil=box(node,0,.095,0,3.46,.13,3.17,0x8d5738);soil.material=drySoil;
 const rows=[];
 for(let j=0;j<4;j++){const ridge=mesh(node,new T.CylinderGeometry(.27,.27,2.97,8),0x946044,-1.2+j*.8,.19,0);ridge.rotation.x=Math.PI/2;ridge.scale.set(1,1,.30);ridge.material=drySoil;rows.push(ridge)}
 // Small clods are instanced to keep the mobile draw count low.
 const clods=new T.InstancedMesh(new T.IcosahedronGeometry(.045,0),mat(0xa47a51),24);
 for(let j=0;j<24;j++){dummy.position.set((rand()-.5)*3.2,.16,(rand()-.5)*2.95);dummy.rotation.set(rand(),rand()*6,0);dummy.scale.set(1+rand(),.55,1);dummy.updateMatrix();clods.setMatrixAt(j,dummy.matrix)}node.add(clods);
 const stems=new T.InstancedMesh(stemGeo,stemMat,16),leaves=new T.InstancedMesh(leafGeo,leafMat,32),grains=new T.InstancedMesh(grainGeo,grainMat,48);
 for(const obj of [stems,leaves,grains]){obj.castShadow=true;obj.receiveShadow=true;obj.frustumCulled=false;obj.count=0;node.add(obj)}
 for(let j=0;j<16;j++)crops.push({x:-1.2+j%4*.8+(rand()-.5)*.12,z:-1.16+Math.floor(j/4)*.77+(rand()-.5)*.12});
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.72,.035,3.42)),new T.LineBasicMaterial({color:fullMode?0xb8a77b:0xf5e2a0}));outline.position.y=.045;ghost.add(outline);
 if(fullMode&&i>=6){box(ghost,0,.025,0,3.58,.05,3.28,0x9e8d59);for(const x of [-1.72,1.72])for(const z of [-1.56,1.56])box(ghost,x,.20,z,.09,.40,.09,0x856643);}
 node.visible=i<state.plots.length;ghost.visible=false;
 return {x,z,g:node,ghost,soil,rows,stems,leaves,grains,crops,veggies:vegetableMeshes(node)};
});
// Reserved ground is scenery only until the deployed realm supports more slots.
// Keep it outside plots[] so no planting or expansion command targets it.
if(fullMode&&!v012Mode){
 buildArea="starter";
 for(const {x,z} of RESERVED_FIELD_SITES){
  const g=group(x,z);
  box(g,0,.045,0,3.72,.09,3.42,0x9b8159);
  box(g,0,.085,0,3.5,.07,3.2,0xa88f65);
  for(let j=0;j<4;j++)box(g,-1.2+j*.8,.12,0,.39,.09,2.9,0x91734c);
  for(const xx of [-1.78,1.78])box(g,xx,.1,0,.10,.13,3.42,0xb29a71);
  for(const zz of [-1.64,1.64])box(g,0,.1,zz,3.5,.13,.1,0xb29a71);
 }
 renderer.domElement.dataset.reservedFields=String(RESERVED_FIELD_SITES.length);
}
// Separate worksite entrance markers; no extra collisions or on-chain claims.
let updateStarterSign=null;
if(fullMode){
 const marker=(x,z,label,color)=>{const g=group(x,z),c=document.createElement("canvas");c.width=512;c.height=128;const ctx=c.getContext("2d");ctx.fillStyle=color;ctx.fillRect(0,0,512,128);ctx.strokeStyle="#eadbb6";ctx.lineWidth=6;ctx.strokeRect(9,9,494,110);ctx.font="bold 34px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff4da";ctx.fillText(label,256,64,470);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.y=1.2;sign.scale.set(3.1,.78,1);g.add(sign);for(const dx of [-1.30,1.30])box(g,dx,.43,0,.1,.86,.1,0x876b48);let current=label;return next=>{if(next===current)return;current=next;ctx.fillStyle=color;ctx.fillRect(10,10,492,108);ctx.fillStyle="#fff4da";ctx.font="bold 30px Georgia";ctx.fillText(next,256,64,470);tex.needsUpdate=true;};};
 buildArea="starter";updateStarterSign=marker(-2.5,-2.9,v012Mode?"TUTORIAL FARM":"CROP FIELDS","#74613e");if(!v012Mode){marker(-5.5,2.95,"EXPANSION FIELDS","#74613e");marker(10.2,2.95,"EXPANSION FIELDS","#74613e");marker(-12.2,-2.75,"FUTURE FIELDS","#74613e");marker(12.2,-2.75,"FUTURE FIELDS","#74613e");marker(-3.4,19.8,"FUTURE FIELDS","#74613e");marker(3.0,18.3,"FUTURE FIELDS","#74613e");}
}
function fencePresent(f,i){const p=chainWorld?.state();if(v012Mode){const profile=p?.profile??p?.displayProfile??entrySession()?.state().profile;if(starterLandTitle(profile))return farmerFenceState(profile)?.[i]===true;}return !!state.fences[i];}
function refreshBuild(){
 fences.forEach((f,i)=>{f.node.visible=fencePresent(f,i);f.ghost.visible=buildMode==="fence"&&!fencePresent(f,i)&&(!networkMode||v012Mode&&!!farmerFenceState(chainWorld?.state().profile))});
 const profile=chainWorld?.state().profile??entrySession()?.state().profile;
 if(fullMode)syncRoadGeometry(profile);
 const maxLand=profile?.business?.rules?.maxLand??0;
 plots.forEach((p,i)=>{p.g.visible=v012Mode&&singleStarterPlot(profile)?farmlandVisible(profile,i,fieldView.beds[i]):i<state.plots.length;p.ghost.visible=fullMode?!v012Mode&&!!(profile?.snapshot?.claimed&&i>=state.plots.length&&i<maxLand&&i>=6):buildMode==="field"&&i===state.plots.length});
 if(fullMode)renderer.domElement.dataset.ownedFields=String(v012Mode&&singleStarterPlot(profile)?farmlandPlotCount(profile):state.plots.length);
 if(v012Mode){const title=starterLandTitle(profile);renderer.domElement.dataset.starterProperty=String(title?1:0);updateStarterSign?.(title?"FARMLAND NFT #"+title.id:"TUTORIAL FARM");renderer.domElement.dataset.reservedFields="0";}
}
function setInstance(obj,index,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();obj.setMatrixAt(index,dummy.matrix);
}
function updateCrops(now){
 if(!activeLayer("starter"))return;
 for(let i=0;i<Math.min(state.plots.length,plots.length);i++){
  const bed=fullMode?fieldView.beds[i]:null,j=bed?.kind==="commercial"?bed.job:null;
  const crop=j?fieldVisualCrop(j.item):null;
  let p=j?{crop,ready:j.ready*1000,planted:j.ready*1000-(CROPS[crop]?.growMs??55000),watered:j.watered}:state.plots[i];
  const chain=chainWork?.submitted&&chainWork.index===i?chainWork:null;
  // Reveal confirmed changes along the route without inventing a crop or inventory balance.
  if(chain?.action==="harvest"&&!p&&chain.prior)p=chain.prior;
  const v=plots[i],stage=growth(p,now);
  const active=work?.index===i&&work.route?work:chain,done=active?workedCount(active):0;
  const revealPlant=!!(chain?.action==="plant"&&p&&!chain.prior);
  const revealHarvest=!!(chain?.action==="harvest"&&p===chain.prior);
  const showWet=!(chain?.action==="water"&&chain.prior&&!chain.prior.watered);
  // Cache only visual geometry. Preserve exact mature/fruit thresholds and work progress.
  const id=p?(v012Mode&&extraLandCrops.includes(p.crop)?p.crop:plotCrop(p).id):active?.crop??"wheat",signature=[!!p,p?.ready,p?.watered,j?.fertilized,id,Math.floor(stage*64),stage>=.45,stage>.45,stage>.50,stage>=.56,stage>.6,stage>.85,stage>=1,active?.action,active?.route.reverse,done,revealPlant,revealHarvest,showWet].join("|");
  if(v.visualSignature===signature)continue;v.visualSignature=signature;
  const order=active?cropOrder(active.route.reverse):[];
  const visited=new Set(order.slice(0,done));
  v.soil.material=p?.watered&&showWet?wetSoil:drySoil;
  for(let r=0;r<v.rows.length;r++)v.rows[r].material=(p?.watered&&showWet)||(active?.action==="water"&&(!chain||p?.watered)&&order.slice(0,done).some(j=>j%4===r))?wetSoil:drySoil;
  const indices=Array.from({length:16},(_,j)=>j).filter(j=>p?(!revealPlant||visited.has(j))&&!(active?.action==="harvest"&&(!chain||revealHarvest)&&visited.has(j)):!chain&&active?.action==="plant"&&visited.has(j));
  for(const m of Object.values(v.veggies))m.count=0;
  if(id!=="wheat"){v.stems.count=v.leaves.count=v.grains.count=0;for(const j of indices){const c=v.crops[j];vegetablePlant(v.veggies,id,c.x,c.z,stage,j)}for(const m of Object.values(v.veggies)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}continue}
  const n=indices.length;v.stems.count=n;v.leaves.count=n*2;v.grains.count=stage>=.56?n*3:0;
  for(let j=0;j<n;j++){const c=v.crops[indices[j]],height=.12+stage*.80;
   setInstance(v.stems,j,c.x,.18+height/2,c.z,1,height/.64,1,0,j*.4);
   for(let k=0;k<2;k++){const sign=k?1:-1;setInstance(v.leaves,j*2+k,c.x+sign*height*.12,.18+height*(.36+k*.19),c.z,.45+stage*.55,.25,.42+stage*.30,0,j*.5,sign*.66)}
   if(stage>=.56)for(let k=0;k<3;k++){setInstance(v.grains,j*3+k,c.x+(k-1)*.055,.18+height+.065+Math.abs(k-1)*-.025,c.z,.65+stage*.35,.55+stage*.45,.7,0,j*.3,(k-1)*.26);v.grains.setColorAt(j*3+k,stage>=1?grainGold:grainGreen)}
  }
  for(const obj of [v.stems,v.leaves,v.grains]){obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true}
 }
}
refreshBuild();
buildArea="shared";
const player=group(0,5);
const avatar=avatarStyle(v012Mode?(entrySession()?.state().profile?.character?.gender??"male"):readAvatar(localStorage));
renderer.domElement.dataset.avatar=avatar.id;
const body=new T.Group();player.add(body);const cosmeticParts={top:[],head:[],hair:[],bottom:[],feet:[]};const shirt=box(body,0,.88,0,.55,.7,.36,avatar.shirt);cosmeticParts.top.push(shirt,box(body,0,.73,.195,.43,.41,.04,avatar.apron));ball(body,0,1.43,0,.3,0xe0a879);
const hat=mesh(body,new T.CylinderGeometry(.48,.48,.08,16),0xdbb46a,0,1.58,0);cosmeticParts.head.push(hat,mesh(body,new T.CylinderGeometry(.27,.34,.24,16),0xd4a352,0,1.72,0));mesh(body,new T.CylinderGeometry(.335,.35,.06,16),0x8c6643,0,1.635,0);
for(const side of [-1,1]){const ear=ball(body,side*.285,1.42,0,.075,0xd99e72);ear.scale.set(.58,1.02,.72);box(body,side*.14,1.02,.226,.058,.055,.025,0xd7b46c);}
ball(body,0,1.40,.29,.052,0xd49a70);box(body,0,1.33,.266,.09,.023,.024,0x8d634f);
// Shared rig, collision, equipment and animations; only appearance differs.
const hair=ball(body,0,1.48,-.16,.27,avatar.hair);hair.scale.set(1.03,.85,.72);cosmeticParts.hair.push(hair);
if(avatar.id==="female"){const braid=mesh(body,new T.CapsuleGeometry(.092,.22,3,7),avatar.hair,-.19,1.27,-.24);braid.rotation.z=-.22;cosmeticParts.hair.push(braid);ball(body,-.225,1.10,-.24,.073,0x9c5944)}
const neckerchief=box(body,0,1.18,.205,.27,.10,.075,0xb97251);const knot=ball(body,.10,1.13,.25,.065,0xb97251);knot.scale.set(.8,1.05,.7);
const legs=[],arms=[],knees=[],elbows=[];
for(const x of [-.15,.15]){const g=new T.Group();g.position.set(x,SEAT_RIG.hip,0);body.add(g);cosmeticParts.bottom.push(box(g,0,-SEAT_RIG.thigh/2,0,.22,SEAT_RIG.thigh,.24,0x344a51));const knee=new T.Group();g.add(knee);knee.position.y=-SEAT_RIG.thigh;cosmeticParts.bottom.push(box(knee,0,-SEAT_RIG.shin/2,0,.20,SEAT_RIG.shin,.22,0x344a51));cosmeticParts.feet.push(box(knee,0,-SEAT_RIG.shin,.07,.25,SEAT_RIG.boot,.36,0x604936));legs.push(g);knees.push(knee)}
for(const x of [-.39,.39]){const g=new T.Group();g.position.set(x,1.1,0);body.add(g);cosmeticParts.top.push(box(g,0,-.125,0,.22,.25,.25,avatar.shirt));const elbow=new T.Group();elbow.position.y=-.25;g.add(elbow);box(elbow,0,-.115,0,.18,.25,.19,0xe2a778);arms.push(g);elbows.push(elbow)}
const sceneCosmetics=bindSceneCosmetics(T,{body,parts:cosmeticParts,box,mesh});
const estatePresence=v015Mode?mountOwnerEstatePresence({T,scene,edge:WORLD_LIMIT-.5,position:()=>player.position,yaw:()=>body.rotation.y,parts:cosmeticParts,adornments:sceneCosmetics.adornments,activity:()=>visualActivity(ranchWork?.action??(chainWork?.submitted?chainWork.action:null)??natureWork?.action??work?.action??(seatScene?"sit":"idle")),
 scope:()=>{const s=chainWorld?.state(),p=s?.profile;return !ranchPreview&&((activeWorkspace==="starter"&&p?.inventory?.role==="Farmer")||(activeWorkspace==="rancher"&&p?.inventory?.role==="Rancher"))&&p?.starter?.state==="CLAIMED"&&p?.propertyId>0?s.scope:null;},
 host:document.querySelector("#farm-top-navigation>.mode")}):null;
// Woven harvest basket, attached to the back, with visible bundles tied to inventory.
const basket=new T.Group();body.add(basket);basket.position.set(0,.79,-.37);
const basketBody=mesh(basket,new T.CylinderGeometry(.31,.23,.49,12),0xb68a4c,0,0,0);
const basketTop=mesh(basket,new T.CylinderGeometry(.28,.28,.025,12),0x785333,0,.25,0);
for(let j=0;j<5;j++){const r=mesh(basket,new T.TorusGeometry(.235+j*.017,.022,5,12),j%2?0xe0b57b:0x926236,0,-.19+j*.095,0);r.rotation.x=Math.PI/2}
const straps=new T.Group();body.add(straps);for(const x of [-.20,.20]){box(straps,x,.96,.195,.055,.43,.035,0x8b6945);box(straps,x,.63,-.07,.055,.05,.48,0x8b6945)}
const bundles=[];
for(let i=0;i<7;i++){
 const b=new T.Group();basket.add(b);b.position.set((i%3-1)*.145,.24+Math.floor(i/3)*.045,(Math.floor(i/3)-1)*.14);b.rotation.z=(i%3-1)*.17;
 for(let j=0;j<3;j++){const xx=(j-1)*.045;box(b,xx,.14,0,.024,.32,.024,0xbfa352);const ear=mesh(b,new T.CapsuleGeometry(.041,.13,2,5),0xe5bf58,xx,.31,0);ear.rotation.z=(j-1)*.15}
 bundles.push(b);
}
function eggModel(node,x,y,z){const e=ball(node,x,y,z,.105,0xf5e2be);e.scale.set(.8,1.20,.8);return e}
function milkJug(node){mesh(node,new T.CylinderGeometry(.12,.14,.31,10),0xece9d6,0,.15,0);mesh(node,new T.CylinderGeometry(.085,.12,.10,10),0xece9d6,0,.355,0);mesh(node,new T.CylinderGeometry(.086,.086,.045,10),0x6e99a5,0,.425,0);box(node,0,.18,.13,.15,.13,.025,0x8eafbc)}
const milkCarry=new T.Group();basket.add(milkCarry);milkCarry.position.set(.36,-.16,0);milkJug(milkCarry);
const carriedEggs=[];for(let i=0;i<4;i++)carriedEggs.push(eggModel(basket,-.14+i*.09,.30,.09));
const veggieCarry=VEGETABLES.map((id,i)=>{const m=ball(basket,(i%3-1)*.15,.34+Math.floor(i/3)*.065,-.04,.085,CROPS[id].color);m.scale.set(.58,.65,.58);if(id==="carrot"||id==="corn")m.scale.set(.34,1.05,.34);return {id,m}});
function updateBasket(){
 const count=carriedWheat(state.wheat,work?.crop&&work.crop!=="wheat"||work?.action==="harvest"&&plotCrop(state.plots[work.index]).id!=="wheat"?null:work);basket.visible=straps.visible=basketVisible(state,work)||!!(chainWork?.submitted&&chainWork.action==="harvest");basket.scale.setScalar(hasGear(state,"basket")?1.15:1);milkCarry.visible=state.milk>0;for(let i=0;i<carriedEggs.length;i++)carriedEggs[i].visible=i<state.eggs;
 for(const {id,m} of veggieCarry)m.visible=state[id]>0||!!(chainWork?.submitted&&chainWork.action==="harvest"&&chainWork.crop===id&&workedCount(chainWork)>0);
 for(let i=0;i<bundles.length;i++)bundles[i].visible=i<Math.min(7,Math.ceil(count*1.5));
}

for(const x of [-.12,.12]){box(body,x,1.46,.267,.045,.065,.035,0x47392d)}
body.rotation.y=Math.PI;
const tools=new T.Group();elbows[1].add(tools);tools.position.set(0,-.23,.02);
const can=new T.Group();tools.add(can);box(can,0,-.02,.08,.30,.27,.27,0x6593a1);box(can,0,.03,.30,.085,.085,.30,0x6593a1);ball(can,0,.03,.46,.09,0x94b6b9);const handle=mesh(can,new T.TorusGeometry(.12,.025,5,12),0x466b76,0,.15,.06);handle.rotation.y=Math.PI/2;
const sickle=new T.Group();tools.add(sickle);box(sickle,0,-.07,0,.08,.26,.08,0x765239);const blade=mesh(sickle,new T.TorusGeometry(.17,.035,6,12,Math.PI*1.15),0xd2d9d2,.02,-.22,.10);blade.rotation.z=.5;
const spout=new T.Object3D();spout.position.set(0,.03,.53);can.add(spout);
const sprayerProp=new T.Group();tools.add(sprayerProp);box(sprayerProp,0,-.11,.05,.24,.33,.25,0x799d5d);box(sprayerProp,0,.075,.05,.20,.065,.20,0x879b95);box(sprayerProp,0,.10,.25,.055,.055,.39,0x4b6156);box(sprayerProp,0,.10,.47,.095,.065,.10,0xbfa260);const sprayNozzle=new T.Object3D();sprayNozzle.position.set(0,.10,.53);sprayerProp.add(sprayNozzle);sprayerProp.visible=false;
const seedPouch=new T.Group();elbows[0].add(seedPouch);seedPouch.position.set(0,-.23,.08);box(seedPouch,0,-.07,.07,.22,.25,.16,0xc5a16b);box(seedPouch,0,.06,.07,.15,.045,.15,0xe1c694);box(seedPouch,0,-.07,.16,.11,.09,.018,0x728f53);seedPouch.visible=false;
can.visible=sickle.visible=false;
// Fertilizer pouch is an animation prop, not an inventory item.
const fertilizerPouch=new T.Group();elbows[0].add(fertilizerPouch);fertilizerPouch.position.set(0,-.23,.10);
const pouchBody=ball(fertilizerPouch,0,-.13,.07,.23,0xc5ad78);pouchBody.scale.set(.76,1.04,.67);
mesh(fertilizerPouch,new T.CylinderGeometry(.095,.13,.08,8),0x927342,0,.045,.07);
box(fertilizerPouch,0,-.12,.23,.15,.14,.025,0x739251);
fertilizerPouch.visible=false;
const milkPail=new T.Group();tools.add(milkPail);mesh(milkPail,new T.CylinderGeometry(.16,.12,.25,12),0x8d9d9d,0,-.09,.04);mesh(milkPail,new T.CylinderGeometry(.145,.145,.02,12),0xf6efda,0,.036,.04);const pailHandle=mesh(milkPail,new T.TorusGeometry(.145,.018,5,16,Math.PI),0x5e6e6d,0,.03,.04);milkPail.visible=false;
const medicineKit=new T.Group();tools.add(medicineKit);box(medicineKit,0,-.08,.08,.29,.24,.22,0xe7ddc6);box(medicineKit,0,-.08,.20,.13,.045,.015,0xa45448);box(medicineKit,0,-.08,.205,.045,.13,.015,0xa45448);medicineKit.visible=false;
const ranchProps=createRanchProps(T,elbows[0],tools);
const particles=Array.from({length:18},()=>{const m=ball(scene,0,0,0,.045,0xdab16a);m.castShadow=false;m.visible=false;return {m,age:0,life:0,from:new T.Vector3(),to:new T.Vector3()}});
let work=null,burst=-1,natureWork=null;
const axe=new T.Group();tools.add(axe);box(axe,0,-.09,0,.07,.46,.07,0x795638);box(axe,.11,-.30,0,.24,.15,.08,0xa6aba2);axe.visible=false;
const handPos=new T.Vector3();
function emitWork(a,i,count){tools.getWorldPosition(handPos);const plot=plots[i],order=cropOrder(work.route.reverse),ix=order[Math.min(15,Math.max(0,count-1))],crop=plot.crops[ix];let k=0;for(const item of particles){if(item.m.visible)continue;if(k++>=4)break;
 if(a==="harvest"){item.from.set(plot.x+crop.x,.55,plot.z+crop.z);basket.getWorldPosition(item.to);item.to.y+=.32}
 else{item.from.copy(handPos);item.to.set(plot.x+crop.x+(rand()-.5)*.22,.28,plot.z+crop.z+(rand()-.5)*.25)}
 item.kind=a;item.age=0;item.life=.40+rand()*.25;item.m.material=mat(a==="water"?0x72b9e3:a==="harvest"?0xe8c268:0xc49657);item.m.scale.setScalar(a==="water"?.8:1);item.m.visible=true
}}
function particleFrame(dt){for(const item of particles){if(!item.m.visible)continue;item.age+=dt;const t=Math.min(1,item.age/item.life);item.m.position.lerpVectors(item.from,item.to,t);item.m.position.y=Math.max(.18,item.m.position.y+Math.sin(t*Math.PI)*(item.kind==="water"?-.06:item.kind==="plant"?.12:.32));if(t===1)item.m.visible=false}}

const ring=mesh(scene,new T.TorusGeometry(.30,.032,6,24),0xffe2a0,0,.35,0);ring.rotation.x=-Math.PI/2;ring.visible=false;
const keys=new Set(),aliases={arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"};
let yaw=0,angle=0,zoom=1,analog={x:0,y:0},stickId=null,dragId=null,lastDrag=0;
const pad=$("pad"),knob=$("knob"),canvas=renderer.domElement;
// The game surface must accept programmatic focus after a HUD pointer action.
canvas.tabIndex=-1;
function key(e){return aliases[e.key.toLowerCase()]||e.key.toLowerCase()}
function resetStick(){const id=stickId;stickId=null;analog={x:0,y:0};knob.style.transform="translate(0px,0px)";pad.classList.remove("held");if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id)}
function moveStick(e){const b=pad.getBoundingClientRect(),radius=b.width*.33;
 const dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
 analog=stick(dx,dy,radius);
 const d=Math.hypot(dx,dy),scale=d>radius?radius/d:1;
 knob.style.transform="translate("+dx*scale+"px,"+dy*scale+"px)";
}
const gameDialogs = [...document.querySelectorAll("dialog")];
const dialogOpen = () => gameDialogs.some(dialog => dialog.open);
pad.addEventListener("pointerdown",e=>{if(stickId!==null||e.button!==0||dialogOpen()||(!fullMode&&chainWorld?.state().busy))return;e.preventDefault();stickId=e.pointerId;pad.setPointerCapture(e.pointerId);pad.classList.add("held");moveStick(e)});
pad.addEventListener("pointermove",e=>{if(e.pointerId===stickId)moveStick(e)});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(e.pointerId===stickId)resetStick()});
canvas.addEventListener("pointerdown",e=>{if(dragId!==null)return;dragId=e.pointerId;lastDrag=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(dragId===e.pointerId){yaw-=(e.clientX-lastDrag)*.007;lastDrag=e.clientX}});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(ev,e=>{if(dragId===e.pointerId)dragId=null});
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.75,1.5)},{passive:false});
addEventListener("keydown",e=>{const k=key(e);if(dialogOpen())return;if(k==="escape"&&shopOpen){closeShop();return}if(k==="escape"&&storageOpen){closeStorage();return}if(storageOpen||shopOpen||(!fullMode&&chainWorld?.state().busy)||["INPUT","SELECT","TEXTAREA","BUTTON","A"].includes(e.target?.tagName))return;if(["w","a","s","d","e","q"].includes(k)){e.preventDefault();if(k==="e"&&!e.repeat)interact();else if(k==="q"&&!e.repeat)yaw+=Math.PI/2;else if("wasd".includes(k))keys.add(k)}});
addEventListener("keyup",e=>keys.delete(key(e)));
function clearInput(){keys.clear();resetStick();const id=dragId;dragId=null;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}
$("gameplay-session-dialog").addEventListener("close",()=>{
 clearInput();
 const trigger=$("gameplay-session-open");
 if(fullMode&&!trigger.hidden&&!trigger.disabled)trigger.focus();else if(fullMode)$("farm-camera-toggle")?.focus();else $("chain-summary").focus();
});
let resetWorkFrame=false;
addEventListener("blur",clearInput);document.addEventListener("visibilitychange",()=>{resetWorkFrame=true;renderBudget.reset();if(document.hidden)clearInput()});
$("turn").onclick=()=>yaw+=Math.PI/2;
let zoomed=false;$("zoom").onclick=()=>{zoomed=!zoomed;zoom=zoomed?1.32:1};
const gameNotice=createGameNotice($("notice"));
function notify(message){gameNotice.show(message);}
if($("notice").classList.contains("visible"))gameNotice.show($("notice").textContent,4500);
let selectedCrop="wheat";
let target=null,currentRoom=null,storageOpen=false,shopOpen=null,tradeQty=1,tradeItem="wheat",gearFilter="All",gearSignature="";
const warehouse=houses.find(h=>h.warehouse);
const farmerRackReader=v012Mode?createFarmerRackReader({parse:parseFarmEquipment}):null;
let farmerEquipment=null,carriedFarmerId=null,farmerEquipmentAccount="";
const ranchEquipmentReader=v012Mode?createProfessionEquipmentReader({role:"Rancher"}):null;
let ranchEquipment=null,ranchEquipmentScope="",carriedRanchId=null;
warehouse?.ranchRack?.attachCarry(tools);
function selectRanchCarry(id){const s=chainWorld?.state();if(!v012Mode||activeWorkspace!=="rancher"||!nearStorage()||!s?.scope||s.busy||s.pending||ranchWork||ranchEquipmentScope!==s.scope.account)return;if(id===carriedRanchId)carriedRanchId=null;else if(usableEquipment(ranchEquipment,id,"Rancher"))carriedRanchId=id;else return;worldPanel?.render();}
const updateCarriedModel=warehouse?.farmerRack?.attachCarry(tools);
function updateFarmerRack(){warehouse?.farmerRack?.update(farmerEquipment,carriedFarmerId);}
function selectFarmerCarry(id){
 const s=chainWorld?.state();if(!v012Mode||activeWorkspace!=="starter"||!nearStorage()||!s?.scope||s.busy||s.pending||chainWork||farmerEquipmentAccount!==s.scope.account)return;
 if(id===carriedFarmerId)carriedFarmerId=null;
 else{if(!carriedFarmerTool(farmerEquipment,id))return;carriedFarmerId=id;}
 updateFarmerRack();worldPanel?.render();
}
function syncFarmerWarehouse(profile,scope){
 if(!warehouse?.farmerRack)return;
 const farmer=activeWorkspace==="starter";
 const ranchKey=activeWorkspace==="rancher"?(scope?.account??""):"";
 if(ranchKey!==ranchEquipmentScope){ranchEquipmentReader.reset();ranchEquipment=null;carriedRanchId=null;ranchEquipmentScope=ranchKey;}
 if(ranchKey&&(currentRoom===warehouse||carriedRanchId!==null))void ranchEquipmentReader.read(profile,scope,items=>{ranchEquipment=items;if(!usableEquipment(items,carriedRanchId,"Rancher"))carriedRanchId=null;worldPanel?.render();});
 warehouse.ranchRack.root.visible=!farmer;
 for(const items of Object.values(warehouse.stored))for(const obj of items)obj.visible=!farmer;
 warehouse.farmerRack.root.visible=farmer;
 if(!farmer||farmerEquipmentAccount!==(scope?.account??"")){farmerRackReader.reset();farmerEquipment=null;carriedFarmerId=null;farmerEquipmentAccount=scope?.account??"";updateFarmerRack();if(!farmer)return;}
 if(currentRoom!==warehouse&&carriedFarmerId===null)return;
 void farmerRackReader.read(profile,scope,items=>{farmerEquipment=items;if(!carriedFarmerTool(items,carriedFarmerId))carriedFarmerId=null;updateFarmerRack();worldPanel?.render();});
}
function persist(){if(networkMode)return;try{localStorage.setItem("growhaven-3d-v1",JSON.stringify(state))}catch{}}
function nearStorage(){return !!warehouse&&currentRoom===warehouse&&Math.hypot(player.position.x-warehouse.storagePoint.x,player.position.z-warehouse.storagePoint.z)<1.65}
function renderStorage(){for(const item of STORAGE_ITEMS){setText("carry-"+item,state[item]);setText("stored-"+item,state.storage[item]);warehouse.stored[item].forEach((obj,i)=>obj.visible=i<Math.min(6,state.storage[item]));for(const dir of ["store","take"]){const count=dir==="store"?state[item]:isSeed(item)?state.storage[item]:Math.min(state.storage[item],freeCarry(state));$(dir+"-"+item).disabled=!count;$(dir+"-all-"+item).disabled=!count}}}
function closeStorage(){storageOpen=false;$("storage-panel").hidden=true;clearInput();target=nearest();ui()}
function openStorage(){if(work||natureWork||!nearStorage())return;storageOpen=true;clearInput();vx=vz=0;$("storage-panel").hidden=false;renderStorage();$("storage-close").focus()}
$("storage-close").onclick=closeStorage;
for(const item of STORAGE_ITEMS)for(const dir of ["store","take"])for(const all of [false,true]){$(dir+(all?"-all":"")+"-"+item).onclick=()=>{if(!storageOpen||!nearStorage())return;const count=dir==="store"?state[item]:isSeed(item)?state.storage[item]:Math.min(state.storage[item],freeCarry(state));try{state=transfer(state,dir,item,all?count:1);persist();renderStorage();updateBasket();ui();notify(dir==="store"?"Items stored":"Items collected")}catch(e){notify(e.message)}}}
$("basket-toggle").onclick=()=>{if(work||natureWork||storageOpen||shopOpen)return;try{state=withBasket(state,!state.basketEquipped);persist();updateBasket();ui();notify(state.basketEquipped?"Basket equipped":"Basket removed")}catch(e){notify(e.message)}};
function setBuild(mode){if(work||natureWork||shopOpen||storageOpen||chainWork)return;if(networkMode&&mode&&(!v012Mode||mode!=="fence"||!activeLayer("starter")||!farmerFenceState(chainWorld?.state().profile)))return;if(currentRoom){notify("Go outside to build");return}buildMode=mode;refreshBuild();$("build-panel").hidden=!mode||v012Mode;if(v012Mode)setText("build-toggle",mode?"Done fences":"Fences");$("build-toggle").setAttribute("aria-pressed",String(!!mode));$("build-fence").setAttribute("aria-pressed",String(mode==="fence"));$("build-field").setAttribute("aria-pressed",String(mode==="field"));target=nearest();ui()}
$("build-toggle").onclick=()=>setBuild(buildMode?null:"fence");$("build-fence").onclick=()=>setBuild("fence");$("build-field").onclick=()=>setBuild("field");
const legacyBarnApproaches=[{type:"barn",kind:"hen",x:COOP.x,z:COOP.z-COOP.d/2-.8},{type:"barn",kind:"cow",x:GATE.x,z:GATE.z-1.1}];
const BARN_APPROACHES=fullMode?RANCH_APPROACHES:legacyBarnApproaches;
const barnDialog=$("farm-barn-dialog");
function renderSampleCow(root,point){
 const info=ranchScene.status(point.slot);root.replaceChildren();if(!info)return;
 const section=document.createElement("section");section.className="barn-pen";
 const title=document.createElement("strong");title.textContent="Cow "+(point.slot+1)+": "+({sick:"Needs care",hungry:"Hungry",thirsty:"Thirsty",recover:"Recovering",eat:"Eating",drink:"Drinking",idle:"Healthy"}[info.state]??info.state);section.append(title);
 const note=document.createElement("p");note.className="animal-state-note";note.textContent="Practice only. Hunger "+info.hunger+"%. Thirst "+info.thirst+"%. "+(info.sick?"Needs medicine":"No illness");section.append(note);
 const grid=document.createElement("div");grid.className="ranch-care-grid";
 for(const action of (point.zone==="rear"?["milk","clean"]:["feed","water","treat"])){const button=document.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=RANCH_ACTIONS[action].label;button.disabled=action==="treat"?!info.sick:action==="milk"?info.sick||!info.milkReady:action==="clean"?!info.manureReady:false;button.onclick=()=>{if(startRanchWork(action,point,{preview:true}))barnDialog.close();};grid.append(button);}
 section.append(grid);const hint=document.createElement("p");hint.textContent=point.zone==="rear"?"Milk and manure are collected from the rear aisle.":"Walk around the right side of the barn to collect milk and manure.";section.append(hint);root.append(section);
}
function renderSampleHens(root,point){
 root.replaceChildren();
 if(point.zone==="feed"||point.zone==="water"){const action=point.zone,button=document.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=action==="feed"?"Feed the flock":"Fill drinking trough";button.onclick=()=>{if(startRanchWork(action,{...point,slot:0},{preview:true}))barnDialog.close();};root.append(button);}
 const slots=point.zone==="eggs"?[point.slot]:[0,1,2];
 for(const slot of slots){
  const info=ranchScene.status(slot,"hen");if(!info)continue;
  const section=document.createElement("section");section.className="barn-pen";
  const title=document.createElement("strong");title.textContent="Hen "+(slot+1)+": "+(info.sick?"Needs care":info.eggs?"Eggs ready":"No eggs");section.append(title);
  const note=document.createElement("p");note.className="animal-state-note";note.textContent="Practice only. Hunger "+info.hunger+"%. Thirst "+info.thirst+"%.";section.append(note);
  const grid=document.createElement("div");grid.className="ranch-care-grid";
  const actions=point.zone==="eggs"?["eggs"]:point.zone==="feed"?["treat"]:[];
  for(const action of actions){const button=document.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=RANCH_ACTIONS[action].label;button.disabled=action==="eggs"?!info.eggs:action==="treat"?!info.sick:false;button.onclick=()=>{if(startRanchWork(action,{...point,slot},{preview:true}))barnDialog.close();};grid.append(button);}
  section.append(grid);root.append(section);
 }
 if(!point.zone){const note=document.createElement("p");note.textContent="Walk to the grain trough, water trough or individual nests to care for hens.";root.prepend(note);}
}
async function openLiveRanch(kind,point){
 const s=chainWorld?.state();if(!s?.scope||s.busy||s.pending||ranchPreview||activeWorkspace!=="rancher"||s.profile?.inventory?.role!=="Rancher"||s.profile?.starter?.state!=="CLAIMED"||!s.profile?.propertyId)return;
 clearInput();vx=vz=0;barnDialog.dataset.kind=kind;$("farm-barn-title").textContent=kind==="apiary"?"Apiary":kind==="hen"?"Chicken Coop":"Cattle Barn";$("farm-barn-art").src=kind==="apiary"?"./assets/apiary.svg":"./assets/nft/"+kind+".svg";$("farm-barn-purpose").textContent="Care for your owned animals. Changes require confirmed transactions.";
 const root=$("farm-barn-content");root.textContent="Reading owned assets and care status…";barnDialog.showModal();$("farm-barn-close").focus();
 const current=()=>{const n=chainWorld.state();return barnDialog.open&&barnDialog.dataset.kind===kind&&n.scope?.account===s.scope.account&&n.scope.realm===s.scope.realm&&!n.busy&&!n.pending&&activeWorkspace==="rancher"&&Math.hypot(player.position.x-point.x,player.position.z-point.z)<=2.2;};
 const animalId=kind!=="apiary"&&Number.isInteger(point.slot)?ranchScene.animalId(kind,point.slot):undefined,hiveId=kind==="apiary"&&point.slot>=0?ranchScene.apiary.hiveId(point.slot):undefined;
 try{const [data,production]=await Promise.all([readLiveRanch(s.scope,kind),v013Mode&&kind!=="apiary"?readRanchProduction(s.scope).catch(()=>null):null]);if(v013Mode&&kind!=="apiary"){const business=s.profile?.business;data.production=production;data.feedStock={...s.profile?.inventory,...business?.stock,...production?.feed.stock};data.free=business?Math.max(0,business.capacity-business.used):0;}if(v013Mode&&kind==="apiary"){const assets=await readRanchAssets(s.scope.account,undefined,s.scope.realm);data.unassigned=unassignedColonies(assets,data.slots);data.split=await readColonySplit(s.scope,data.slots,assets,s.profile.inventory.coins).catch(()=>null);}if(!current())return;ranchScene.setLiveCare(kind,data);renderLiveRanch(root,data,command=>{if(!current())return;barnDialog.close();void chainWorld.actCommand(command,{onConfirmed:()=>void refreshRanchAnimals(chainWorld.state().profile,s.scope)});},Math.floor(Date.now()/1000),{...point,animalId,hiveId});}catch(e){if(current()){console.warn("Ranch care read",e);root.textContent="Could not load care status. Check your connection, then reopen the barn.";}}
}
function openApiary(){
 if(v012Mode&&!ranchPreview){if(!barnDialog.open&&target)void openLiveRanch("apiary",{...target});return;}
 const point=target?{...target}:null,info=ranchScene.apiary.status(point?.slot);if(!info||barnDialog.open||ranchWork)return;
 clearInput();vx=vz=0;barnDialog.dataset.kind="honey";$("farm-barn-title").textContent=point.zone==="water"?"Apiary water":"Beehive "+(point.slot+1);$("farm-barn-art").src="./assets/apiary.svg";
 $("farm-barn-purpose").textContent="Practice only. No blockchain honey or rewards.";
 const root=$("farm-barn-content");root.replaceChildren();const section=document.createElement("section");section.className="barn-pen";
 const title=document.createElement("strong");title.textContent=point.zone==="water"?"Shared drinking station":info.recovering?"Colony recovering":info.sick?"Colony needs treatment":info.ready?"Honey ready":"Bees gathering nectar";section.append(title);
 const note=document.createElement("p");note.className="animal-state-note";note.textContent=point.zone==="water"?"Water "+info.water+"% · supplies all six hives":"Nectar "+info.nectar+"% · Health "+info.health+"% · Hunger "+info.hunger+"% · Thirst "+info.thirst+"% · Syrup "+info.syrup+"% · "+(info.calm?"Calm":"Active");section.append(note);
 const grid=document.createElement("div");grid.className="ranch-care-grid";
 for(const action of (point.zone==="water"?["beeWater"]:["beeFeed","beeCare","beeTreat","smokeHive","honey"])){const button=document.createElement("button");button.type="button";button.className="animal-care-action";button.textContent=RANCH_ACTIONS[action].label;button.disabled=action==="honey"&&(!info.ready||!info.calm)||action==="beeTreat"&&(!info.sick||info.recovering);button.onclick=()=>{if(startRanchWork(action,point,{preview:ranchPreview}))barnDialog.close();};grid.append(button);}
 const hint=document.createElement("p");hint.className="animal-state-note";hint.textContent=point.zone==="water"?"Refill the shallow water station so bees can drink safely.":"Bees forage flowers naturally. Use syrup as supplementary feed, treat illness, then calm bees before harvesting. Practice only.";section.append(grid,hint);root.append(section);barnDialog.showModal();$("farm-barn-close").focus();
}
async function openBarn(kind){
 if(!worldMode||ranchWork||chainWorld?.state().busy||chainWorld?.state().pending||barnDialog.open)return;
 const point=target?{...target}:null,s=chainWorld?.state();
 if(fullMode&&(!s?.scope||(!ranchPreview&&!ownedWorkspaces(s.profile).some(w=>w.id==="rancher"))))return;
 clearInput();vx=vz=0;
 barnDialog.dataset.kind=kind;$("farm-barn-title").textContent=kind==="hen"?"Chicken Coop":"Cattle Barn";
 $("farm-barn-art").src="./assets/nft/"+kind+".svg";
 $("farm-barn-purpose").textContent=ranchPreview?"Practice care with your own character. No blockchain items or rewards.":kind==="hen"?"Feed your hens and collect eggs.":"Care for your owned cows.";
 const root=$("farm-barn-content");
 if(v012Mode&&!ranchPreview){if(point)await openLiveRanch(kind,point);return;}
 if(fullMode&&ranchPreview){if(kind==="cow"&&Number.isInteger(point?.slot)){renderSampleCow(root,point);barnDialog.showModal();$("farm-barn-close").focus();}else if(kind==="hen"&&point){renderSampleHens(root,point);barnDialog.showModal();$("farm-barn-close").focus();}return;}
 renderCanonicalBarn(root,null);
 const pens=root.querySelectorAll(".barn-pen");pens.forEach((pen,i)=>pen.hidden=i!==(kind==="hen"?0:1));
 barnDialog.showModal();$("farm-barn-close").focus();
 if(fullMode){root.textContent="Loading your owned animals…";try{
  const portfolio=await readNftPortfolio(s.scope.account,{realm:s.scope.realm});
  if(!barnDialog.open||barnDialog.dataset.kind!==kind||chainWorld.state().scope?.account!==s.scope.account||chainWorld.state().pending)return;
  renderCanonicalBarn(root,portfolio,{kind,slotIndex:kind==="cow"?point?.slot??null:point?.zone==="eggs"?point.slot:null,careZone:kind==="cow"?point?.zone??"front":point?.zone??"overview",onCare:(action,id)=>{
   const current=chainWorld.state();if(ranchPreview||current.scope?.account!==s.scope.account||!ownedWorkspaces(current.profile).some(w=>w.id==="rancher"))return;
   const visual=ranchCommandAction(action);if(visual&&startRanchWork(visual,point,{command:{action,args:[id]},scope:s.scope}))barnDialog.close();
  },corn:s.profile?.inventory?.corn??0});
 }catch(e){if(barnDialog.open){console.warn("Barn ownership read",e);root.textContent="Ownership unavailable. Check your connection and reopen the barn.";}}}
}
$("farm-barn-close").onclick=()=>barnDialog.close();
barnDialog.addEventListener("close",()=>{clearInput();canvas.focus();});
function nearest(){
 if(worldMode&&nearPortal(player.position.x,player.position.z,fullMode))return {type:"village",...VILLAGE_PORTAL};
 if(worldMode&&activeLayer("rancher")&&!currentRoom){const barn=fullMode?(ranchScene.annexInteraction(player.position.x,player.position.z)??ranchInteraction(player.position.x,player.position.z,true)):BARN_APPROACHES.find(p=>Math.hypot(player.position.x-p.x,player.position.z-p.z)<2.05);if(barn?.type==="ranch-gate")return barn;if(fullMode){const litter=ranchScene.nearestHenLitter(player.position.x,player.position.z);if(litter)return {...litter,type:"hen-litter",kind:"hen",zone:"litter"};}if(barn)return barn;}
 if(fullMode&&chainWorld?.state().snapshot?.claimed){if(activeLayer("irrigation")&&canRefillAt(player.position.x,player.position.z))return {type:"full-refill",x:REFILL.x,z:REFILL.z};if(currentRoom){const h=currentRoom;if(h.warehouse){const p=h.storagePoint;if(Math.hypot(player.position.x-p.x,player.position.z-p.z)<1.5)return {type:"full-facility",facility:"Warehouse",...p};}else{const stations=[{facility:"Bed",x:h.x-.65,z:h.z-1.6},{facility:"Home",x:h.x+HOME_SEAT.approachX,z:h.z+HOME_SEAT.approachZ}].map(p=>({...p,distance:Math.hypot(player.position.x-p.x,player.position.z-p.z)})).sort((a,b)=>a.distance-b.distance);const p=stations[0];if(p.distance<(p.facility==="Home"?HOME_SEAT.radius:1.45))return {type:"full-facility",...p};}}for(const h of houses){if(Math.hypot(player.position.x-h.x,player.position.z-(h.z+h.front))<2.0)return {type:"door",house:h,x:h.x,z:h.z+h.front};}if(currentRoom)return null;for(const t of woodTrees){if([chainWorld.state().profile?.business?.primary,chainWorld.state().profile?.business?.secondary].includes("Craftsman")&&Math.hypot(player.position.x-t.x,player.position.z-t.z)<1.75)return {type:"full-wood",x:t.x,z:t.z};}for(const shop of SHOPS){if(shop.id!=="poultry"&&activeLayer(workspaceShopLayer(shop.id))&&["tools","cafe","poultry"].includes(shop.id)&&nearShop(shop,player.position.x,player.position.z)){const f=shopFront(shop);return {type:"full-facility",facility:shop.id==="cafe"?"Chef":shop.id==="tools"?"Craftsman":"Rancher",x:f.x,z:f.z};}}}
 if(v012Mode&&buildMode==="fence"&&activeLayer("starter")&&!currentRoom)return nearestFence();
 if(networkMode){
  let best=null,d=3.05;
  if(fullMode&&activeLayer("starter")){
   const s=chainWorld?.state(),p=nearestLandSlot(FIELD_SLOTS,s?.profile??s?.displayProfile,player.position.x,player.position.z);
   if(p)best={type:p.owned?"field":"full-facility",...(p.owned?{}:{facility:"Land & irrigation"}),i:p.i,x:p.x,z:p.z};
  }else if(!fullMode){for(let i=0;i<6;i++){const p=plots[i],v=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(v<d){d=v;best={type:"plot",i,x:p.x,z:p.z};}}}
  for(const s of SHOPS)if(activeLayer(workspaceShopLayer(s.id))&&["seed","produce"].includes(s.id)&&nearShop(s,player.position.x,player.position.z)){const p=shopFront(s);return {type:"shop",shop:s,x:p.x,z:p.z};}
  return best;
 }
 if(nearStorage())return {type:"storage",x:warehouse.storagePoint.x,z:warehouse.storagePoint.z};
 if(buildMode==="fence")return nearestFence();
 if(buildMode==="field"){const i=state.plots.length,p=plots[i];return p&&Math.hypot(player.position.x-p.x,player.position.z-p.z)<3.6?{type:"expand",i,x:p.x,z:p.z}:null}
 let door=null,doorDistance=2.5;
 for(const house of houses){const d=Math.hypot(player.position.x-house.x,player.position.z-(house.z+house.front));if(d<doorDistance){doorDistance=d;door={type:"door",house,x:house.x,z:house.z+house.front}}}
 if(door)return door;
 if(currentRoom)return null;
 let best=null,d=3.05;for(let i=0;i<activeFieldCount(state);i++){const p=plots[i],v=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(v<d){d=v;best={type:"plot",i,x:p.x,z:p.z}}}for(const s of SHOPS)if(nearShop(s,player.position.x,player.position.z)){const f=shopFront(s);return {type:"shop",shop:s,x:f.x,z:f.z}}
 const consider=(type,point,i,limit)=>{const v=Math.hypot(player.position.x-point.x,player.position.z-point.z);if(v<limit&&v<d){d=v;best={type,i,x:point.x,z:point.z}}};
 if(inCoop(player.position.x,player.position.z)){consider("hens",CHICKEN_FEED,0,1.2);consider("eggs",NEST,0,1.35)}
 if(canRefillAt(player.position.x,player.position.z))consider("pond",REFILL,0,1.46);consider("gate",GATE,0,2.4);if(inPen(player.position.x,player.position.z))for(let i=0;i<STALLS.length;i++){const s=STALLS[i];if(nearFeed(i,player.position.x,player.position.z))consider("feed",{x:s.feedX,z:s.feedZ-.65},i,1.35);if(nearMilking(i,player.position.x,player.position.z))consider("milk",{x:s.milkX,z:s.milkZ},i,.80)}
 for(let i=0;i<tallGrass.length;i++)if(tallGrass[i].node.visible)consider("grass",tallGrass[i],i,1.5);
 for(let i=0;i<woodTrees.length;i++)consider("tree",woodTrees[i],i,1.75);
 return best}
function nearestFence(){let best=null,d=2.25;for(let i=0;i<fences.length;i++){const f=fences[i],v=segmentDistance(f,player.position.x,player.position.z);if(v<d){d=v;best={type:"fence",i,x:f.x,z:f.z};}}return best;}
function currentFenceDecision(s=chainWorld?.state()){return farmerFenceDecision(s,target?.i,target?.type==="fence"&&canRestoreFence(target.i,player.position.x,player.position.z,fenceSlots));}
function available(){if(chainWork||ranchWork||homeBusy())return null;if(v012Mode&&target?.type==="fence")return "farmFence";if(fullMode&&target?.type==="hen-litter"){if(v012Mode&&!ranchPreview)return null;const s=chainWorld?.state();return !s?.busy&&!s?.pending&&ranchScene.getHenLitter(target.id)?"cleanHenLitter":null;}if(fullMode&&target?.type==="ranch-gate"){if(ranchScene.gates.moving(target.id))return null;return ranchScene.gates.isOpen(target.id)?"closeRanchGate":"openRanchGate";}if(fullMode&&target?.type==="apiary"){const s=chainWorld?.state();return !s?.busy&&!s?.pending?"apiaryInfo":null;}if(fullMode&&target?.type==="door")return target.house.open?"closeDoor":"openDoor";if(fullMode&&target?.type==="field"){const s=chainWorld?.state();return !s?.snapshot?.claimed||s.busy||s.pending?null:"field";}if(fullMode&&target?.type?.startsWith("full-")){const s=chainWorld?.state();if(!s?.snapshot?.claimed||s.busy||s.pending)return null;if(target.type==="full-refill")return s.profile?.business?.irrigation.water<s.profile?.business?.irrigation.capacity?"refill":null;if(target.type==="full-wood")return "gatherWood";return "facility";}if(worldMode&&target?.type==="barn"){const s=chainWorld?.state();return s?.scope&&!s.busy&&!s.pending?"barn":null;}if(worldMode&&target?.type==="village"){const s=chainWorld?.state();return s?.scope&&!s.busy&&!s.pending?"village":null;}if(networkMode)return chainWorld?worldAction(chainWorld.state(),target,Date.now()):null;if(work||natureWork||storageOpen||shopOpen||!target)return null;if(target.type==="shop")return "trade";if(target.type==="hens")return "feedHens";if(target.type==="eggs")return "collectEggs";if(target.type==="pond")return state.water<waterCapacity(state)?"fillWater":null;if(target.type==="grass")return grassGrowth(state.nature.grassCut[target.i],Date.now())>=.8?"mow":null;if(target.type==="tree")return treeGrowth(state.nature.treeCut[target.i],Date.now())>=1?"chop":null;if(target.type==="gate")return cattleGate.open?"closeGate":"openGate";if(target.type==="feed")return "feed";if(target.type==="milk")return "milk";if(target.type==="storage")return "storage";if(target.type==="fence")return state.fences[target.i]?"removeFence":"restoreFence";if(target.type==="expand")return "expand";if(target.type==="door")return target.house.open?"closeDoor":"openDoor";const p=state.plots[target.i];return !p?"plant":Date.now()>=p.ready?"harvest":!p.watered?"water":null}
function change(a,i){if(networkMode)return;try{state=apply(state,a,i);persist();notify({plant:"Wheat planted",water:"Watered · growth accelerated",harvest:"+2 wheat harvested",sell:"Harvest sold at the market",buy:"Seed purchased",removeFence:"Fence removed",restoreFence:"Fence rebuilt",expand:"New field unlocked"}[a])}catch(e){notify(e.message)}}
const landInfoDialog=$("land-info-dialog");
let landInfoIndex=null,landGuideIndex=null,landGuideAccount=null,landInfoRefreshing=false,landInfoRequest=0;
const landGuide=fullMode?mesh(scene,new T.TorusGeometry(1.65,.065,8,48),0xf4d477,0,.26,0):null;
if(landGuide){landGuide.rotation.x=-Math.PI/2;landGuide.visible=false;landGuide.material=new T.MeshBasicMaterial({color:0xffdb78,transparent:true,opacity:.9});}
function renderLandInfo(){
 const s=chainWorld?.state(),info=landFieldAccess(s?.profile,landInfoIndex),title=v012Mode?starterLandTitle(s?.profile):null;
 const find=$("land-info-find"),refresh=$("land-info-refresh");
 find.hidden=true;refresh.disabled=landInfoRefreshing||!!s?.busy||!!s?.pending;
 $("land-info-route").hidden=true;
 if(!info){setText("land-info-title","Checking farmland");setText("land-info-price","Ownership unavailable");setText("land-info-capacity","Refresh your farm to check your land.");setText("land-info-balance","");setText("land-info-description","No purchase is required to sync an existing property.");return;}
 setText("land-info-title",title&&info.index===0?"Starter Farmland · Field 1":"Field "+info.field+(info.isOwned?": Owned":": Locked"));
 const recovery=!v013Mode&&!!title&&info.index>0&&info.index<6;
 setText("land-info-price",recovery?"Legacy crop recovery":info.isOwned?"Already unlocked":info.cost+" Coin");
 setText("land-info-capacity",title?farmlandPlotCount(s.profile)+" NFT-backed gameplay plots":v012Mode?info.owned+" productive plots":info.owned+" / "+info.max+" fields owned");
 setText("land-info-balance",info.paidCount?info.paidCount+" paid expansion"+(info.paidCount===1?"":"s")+" included":v012Mode?(s.profile?.starter?.role==="Farmer"&&s.profile?.starter?.state==="CLAIMED"?"1 starter farmland NFT (1 gameplay plot)":(v013Mode?"Tutorial farm (1 plot)":"Tutorial farm (6 plots)")):"6 starter fields included");
 setText("land-info-description",recovery?"Harvest your existing crop. This slot cannot be replanted in the game.":info.isOwned?"Your property is already active. Walk to the field to plant.":info.paidCount?"Your purchased fields are already unlocked (Field 7"+(info.owned>7?"–"+info.owned:"")+"). This is a different field.":"Buy one expansion at the Livestock Exchange to unlock the next field.");
 $("land-info-route").hidden=info.isOwned||recovery;
 setText("land-info-next",info.missing>0?"Next expansion: "+info.missing+" more Coin needed.":"Next expansion: "+info.cost+" Coin at Livestock Exchange.");
 if(landOverview){setText("land-info-title","My Farmland");setText("land-info-price",title?farmlandPlotCount(s.profile)+" owned plots":info.owned+" plots");setText("land-info-description",info.owned>=info.max?"Maximum land capacity reached.":"Walk to Village Gate, then visit Livestock Exchange → Farmland to buy an expansion.");$("land-info-route").hidden=info.owned>=info.max;}
 const index=info.isOwned?info.index:info.latestExpansion;
 if(index!==null){find.hidden=false;find.dataset.index=String(index);setText("land-info-find","Find my Field "+(index+1));}
}
async function checkLandPortfolio(){
 const s=chainWorld?.state(),account=s?.scope?.account,request=++landInfoRequest;
 const output=$("land-info-nfts"),title=v012Mode?starterLandTitle(s?.profile):null;output.hidden=!title;if(title)output.textContent="GH_PROPERTY #"+title.id+" · Owned · 1 gameplay plot · Non-transferable";
 if(!account)return;
 try{const portfolio=await readNftPortfolio(account,{realm:s.scope.realm});if(request!==landInfoRequest||!landInfoDialog.open||chainWorld.state().scope?.account!==account)return;
  const ids=portfolio.assets.filter(x=>x.collection==="GH_PROPERTY"&&x.kind==="land").map(x=>"#"+x.id+" · Field "+(x.slot+1));
  if(ids.length){output.textContent=(title?"GH_PROPERTY #"+title.id+" · Starter (1 gameplay plot). ":"")+"Expansion NFTs: "+ids.join(", ");output.hidden=false;}
 }catch{/* Capacity remains authoritative even if the optional portfolio read fails. */}
}
const farmerCare=mountFarmerCare({root:$("farmer-care"),dialog:landInfoDialog,getState:()=>chainWorld?.state(),getIndex:()=>landInfoIndex,getBed:i=>fieldView.beds[i],submit:command=>{const index=landInfoIndex;landInfoDialog.close();clearInput();vx=vz=0;if(!startChainWork(command.action,{i:index}))return;const visual=chainWork;void chainWorld.actCommand(command,{onSubmitted:()=>{if(chainWork===visual)visual.submitted=true;}});}});
let landOverview=false;
function visitLandMarket(overview=false){
 const s=chainWorld?.state();if(!fullMode||!s?.scope||s.busy||s.pending||chainWork||landInfoDialog.open)return;
 landOverview=overview===true;
 landInfoIndex=!landOverview&&(target?.type==="field"||target?.facility==="Land & irrigation")?target.i:Math.min(s.profile?.business?.land?.length??6,(s.profile?.business?.rules?.maxLand??12)-1);
 renderLandInfo();clearInput();landInfoDialog.showModal();$("land-info-close").focus();void checkLandPortfolio();if(!landOverview)void farmerCare.refresh();
}
$("land-info-refresh").onclick=async()=>{
 if(landInfoRefreshing||!landInfoDialog.open)return;
 const s=chainWorld?.state();if(!s?.scope||s.busy||s.pending)return;
 landInfoRefreshing=true;renderLandInfo();
 try{await chainWorld.refresh();}finally{landInfoRefreshing=false;if(landInfoDialog.open){renderLandInfo();void checkLandPortfolio();if(!landOverview)void farmerCare.refresh();}}
};
$("land-info-find").onclick=()=>{
 const s=chainWorld?.state(),index=Number($("land-info-find").dataset.index);
 if(s?.busy||s?.pending||!landFieldAccess(s?.profile,index)?.isOwned||!plots[index])return;
 landGuideIndex=index;landGuideAccount=s.scope.account;landInfoDialog.close();
 const p=plots[index];notify("Field "+(index+1)+" · "+(p.x<0?"West":"East")+" of the village road. Follow the golden ring.");
};
$("land-info-close").onclick=()=>landInfoDialog.close();
$("land-info-done").onclick=()=>landInfoDialog.close();
landInfoDialog.addEventListener("close",()=>{landInfoRequest++;farmerCare.reset();clearInput();canvas.focus();});
$("field-info-open").onclick=()=>{if(available()==="field")visitLandMarket();};
function updateLandGuide(){
 if(!landGuide)return;
 const s=chainWorld?.state(),p=plots[landGuideIndex];
 if(landGuideIndex===null||!p||s?.scope?.account!==landGuideAccount||!landFieldAccess(s?.profile??s?.displayProfile,landGuideIndex)?.isOwned){landGuide.visible=false;landGuideIndex=null;return;}
 if(!activeLayer("starter")){landGuide.visible=false;return;}
 const distance=Math.hypot(player.position.x-p.x,player.position.z-p.z);
 if(distance<2.2){landGuide.visible=false;notify("Field "+(landGuideIndex+1)+" · Your owned land");landGuideIndex=null;return;}
 landGuide.visible=true;landGuide.position.set(p.x,.26,p.z);
}
function villageDirections(destination="Public Village"){
 notify("Follow the road to Village Gate · "+destination);clearInput();canvas.focus();
}
function travelVillage(){if(fullMode&&!nearPortal(player.position.x,player.position.z,true)){villageDirections();return;}const s=chainWorld?.state();if(!worldMode||!s?.scope||s.busy||s.pending||chainWork){notify("Resolve your wallet request before traveling.");return;}clearInput();if(v013Mode)location.assign(releaseVillage(release));else if(v012Mode)location.assign("./village.html?realm=v012");else location.assign(fullMode?"./village.html?realm=full&v=village53"+(new URLSearchParams(location.search).get("session")==="1"?"&session=1":""):"./village.html?realm=legacy");}
$("village-travel").onclick=()=>fullMode?villageDirections():travelVillage();
let chainWork=null,sleepScene=null,seatScene=null,ranchWork=null;
const homeBusy=()=>!!(sleepScene||seatScene||ranchWork);
function canUseHome(){return !!currentRoom&&!currentRoom.warehouse&&!homeBusy()&&Math.hypot(player.position.x-(currentRoom.x+HOME_SEAT.approachX),player.position.z-(currentRoom.z+HOME_SEAT.approachZ))<HOME_SEAT.radius;}
async function restAtSeat(action,args){if(!canUseHome()||chainWorld?.state().busy||chainWorld?.state().pending)return;clearInput();vx=vz=0;const pose={room:currentRoom,entering:0,leaving:0,hold:4,settled:false,confirmed:false,startYaw:body.rotation.y};seatScene=pose;notify("Taking a break…");ui();try{await chainWorld.actCommand({action,args},{onConfirmed:()=>{pose.confirmed=true;}});}finally{pose.settled=true;if(!pose.confirmed)pose.hold=0;}}
async function sleepAtBed(){const h=currentRoom,s=chainWorld?.state();if(!h||h.warehouse||homeBusy()||s?.busy||s?.pending||!s?.snapshot?.claimed||Math.hypot(player.position.x-(h.x-.65),player.position.z-(h.z-1.6))>=1.45)return;clearInput();vx=vz=0;const pose={room:h,remaining:5,settled:false,confirmed:false};sleepScene=pose;notify("Going to sleep…");ui();try{await chainWorld.actCommand({action:"Recover",args:["sleep"]},{onConfirmed:()=>{pose.confirmed=true;}});}finally{pose.settled=true;if(!pose.confirmed)pose.remaining=0;}}

function clearRanchWork(){ranchWork=null;ranchScene?.setMilking(-1);ranchScene?.apiary.setWork(-1);ranchProps.hide();can.visible=milkPail.visible=fertilizerPouch.visible=medicineKit.visible=false;can.rotation.x=0;}
function startRanchWork(action,point,{preview=false,command=null,scope=null}={}){
 const spec=RANCH_ACTIONS[action],s=chainWorld?.state();if(!spec||!point||ranchWork||chainWork||homeBusy()||activeWorkspace!=="rancher"||s?.busy||s?.pending||preview!==ranchPreview)return false;
 if(Math.hypot(player.position.x-point.x,player.position.z-point.z)>1.95)return false;
 if(point.kind==="cow"&&(["milk","clean"].includes(action)!==(point.zone==="rear")))return false;
 const litter=point.type==="hen-litter"&&action==="clean",bee=point.type==="apiary"&&["beeCare","smokeHive","honey","beeFeed","beeWater","beeTreat"].includes(action);
 if(bee){const info=ranchScene.apiary.status(point.slot);if(!info||(point.zone==="water")!==(action==="beeWater")||action==="honey"&&(!info.ready||!info.calm)||action==="beeTreat"&&(!info.sick||info.recovering))return false;}
 if(litter){if(!ranchScene.getHenLitter(point.id)||Math.hypot(player.position.x-point.x,player.position.z-point.z)>1.15)return false;}
 else if(point.kind==="hen"&&({feed:"feed",water:"water",eggs:"eggs",treat:"feed"}[action]!==point.zone))return false;
 if(!litter&&!bee&&preview&&(!Number.isInteger(point.slot)||!ranchScene.status(point.slot,point.kind)))return false;
 if(!litter&&!bee&&!preview&&(!command||!scope||s?.scope?.account!==scope.account||s.scope.realm!==scope.realm||!ownedWorkspaces(s.profile).some(w=>w.id==="rancher")))return false;
 ranchWork={action,point,preview,command,scope,t:0,duration:spec.duration,particleStep:-1,steps:command?ranchCollectionSteps(command.action):[]};clearInput();vx=vz=0;notify(spec.label+"…");return true;
}
function finishRanchWork(w){
 clearRanchWork();clearInput();vx=vz=0;const s=chainWorld?.state();
 if(activeWorkspace!=="rancher"||w.preview!==ranchPreview||Math.hypot(player.position.x-w.point.x,player.position.z-w.point.z)>1.95)return;
 if(w.point.type==="apiary"){const ok=ranchScene.apiary.care(w.point.slot,w.action);notify(ok?({beeCare:"Hive cared for",smokeHive:"Bees calmed",honey:"Honey harvested",beeFeed:"Syrup feeder filled",beeWater:"Apiary water filled",beeTreat:"Colony recovering"}[w.action]+" · practice only"):"Hive not ready");target=nearest();return;}
 if(w.point.type==="hen-litter"){const ok=ranchScene.collectHenLitter(w.point.id);notify(ok?"Coop cleaned · local only":"Dropping already removed");target=nearest();return;}
 if(w.preview){const ok=ranchScene.care(w.point.slot,w.action,w.point.kind);notify(ok?({feed:w.point.kind==="hen"?"Flock fed":"Cow fed",water:"Water filled",milk:"Milking practice complete",clean:"Manure collected",treat:"Animal recovering",eggs:"Eggs collected"}[w.action]+" · practice only"):"Cow does not need this care now.");return;}
 if(!s?.scope||s.scope.account!==w.scope.account||s.scope.realm!==w.scope.realm||s.busy||s.pending||!ownedWorkspaces(s.profile).some(v=>v.id==="rancher")){notify("Care canceled · account or wallet state changed.");return;}
 void chainWorld.actCommand(w.command,{onConfirmed:()=>void refreshRanchAnimals(s.profile,s.scope).then(()=>{if(activeWorkspace==="rancher"&&!ranchPreview&&chainWorld?.state().scope?.account===s.scope.account&&w.point.kind==="hen")ranchScene.cueHen(w.action);})});
}
function cancelChainWork(){
 chainWork=null;
 can.visible=false;
 sickle.visible=false;
 fertilizerPouch.visible=seedPouch.visible=medicineKit.visible=sprayerProp.visible=false;
 for(const particle of particles)particle.m.visible=false;
}
function startChainWork(action,target){
 const kind=/^Plant/i.test(action)?"plant":/^Water/i.test(action)?"water":/^Harvest/i.test(action)?"harvest":/^Fertilize/i.test(action)?"fertilize":/^Spray/i.test(action)?"spray":/^Treat/i.test(action)?"treat":null;
 if(!kind||chainWork)return false;
 const bed=plots[target.i];
 if(!bed)return false;
 const route=chainWorkRoute(bed,player.position.x,player.position.z,workCollisionRects());
 if(!route){notify("Step closer to the crop row");return false;}
 const source=fieldView.beds[target.i],job=source?.kind==="commercial"?source.job:null;
 const prior=job?{crop:fieldVisualCrop(job.item),ready:job.ready*1000,planted:job.ready*1000-(CROPS[fieldVisualCrop(job.item)]?.growMs??55000),watered:job.watered}:state.plots[target.i];
 chainWork={action:kind,index:target.i,crop:kind==="plant"?fieldVisualCrop($("commercial-seed").value):prior?(v012Mode&&extraLandCrops.includes(prior.crop)?prior.crop:plotCrop(prior).id):"wheat",prior:prior?{...prior}:null,route,approachElapsed:0,elapsed:0,duration:route.duration,particleStep:-1,submitted:false};clearInput();vx=vz=0;return true;
}
function interact(){
 if(dialogOpen()||ranchWork)return;
 if(fullMode&&target?.type==="hen-litter"){if(available()==="cleanHenLitter")startRanchWork("clean",target,{preview:ranchPreview});return;}
 if(fullMode&&target?.type==="ranch-gate"){const a=available();if(!a)return;clearInput();vx=vz=0;if(!ranchScene.gates.toggle(target.id,player.position.x,player.position.z)){notify(["chicken","apiary"].includes(target.id)?"Step away from the gate track":"Step clear of the gate swing");return;}notify(a==="openRanchGate"?"Gate opening":"Gate closing");ui();return;}
 if(fullMode&&target?.type==="apiary"){if(available()==="apiaryInfo")openApiary();return;}
 if(worldMode&&target?.type==="barn"){if(available()==="barn")openBarn(target.kind);return;}
 if(worldMode&&target?.type==="village"){if(available()==="village")travelVillage();return;}
 // Stop movement before entering the isolated chain-action dispatch path.
 if(networkMode){clearInput();vx=vz=0;}
 if(fullMode&&target?.type==="door"){const h=target.house;if(!available())return;if(h.open&&!doorCanClose(h,player.position.x,player.position.z)){notify("Step clear of the doorway first");return;}h.open=!h.open;notify(h.open?"Door opened · walk inside":"Door closed");ui();return;}
 if(networkMode){const a=available();if(fullMode&&a==="field"){submitFieldAction();return;}if(a==="farmFence"){const decision=currentFenceDecision();if(decision.command)void chainWorld.actCommand(decision.command);else if(decision.reason)notify(decision.reason);return;}if(fullMode&&a==="facility"){if(target.facility==="Land & irrigation"){visitLandMarket();return;}if(target.facility==="Bed"){void sleepAtBed();return;}worldPanel?.open(target.facility==="Home"?"needs":"business",target.facility);return;}if(fullMode&&a==="refill"){void chainWorld.actCommand({action:"RefillWater",args:[]});return;}if(fullMode&&a==="gatherWood"){void chainWorld.actCommand({action:"GatherWood",args:[]});return;}if(a)void chainWorld.act(a,target?.type==="plot"?target.i:undefined);return}
 if($("seed-dialog").open)return;
 const a=available();if(!a)return;
 if(a==="storage"){openStorage();return}
 if(a==="feedHens"||a==="collectEggs"){try{if(!inCoop(player.position.x,player.position.z))return;poultryAction(state,a);natureWork={action:a,i:0,x:target.x,z:target.z,t:0,duration:a==="feedHens"?1.4:1.6};vx=vz=0;clearInput();notify(a==="feedHens"?"Feeding the hens…":"Collecting eggs…");ui()}catch(e){notify(e.message)}return}
 if(a==="milk"){try{if(!nearMilking(target.i,player.position.x,player.position.z))return;natureAction(state,"milk",target.i);const s=STALLS[target.i];natureWork={action:"milk",i:target.i,x:s.x,z:s.z,t:0,duration:3};vx=vz=0;clearInput();notify("Milking cow…");ui()}catch(e){notify(e.message)}return}
 if(a==="trade"){openShop(target.shop);return}
 if(a==="fillWater"){if(!canRefillAt(player.position.x,player.position.z))return;natureWork={action:a,i:0,x:POND.x,z:POND.z,t:0,duration:1.9};vx=vz=0;clearInput();notify("Filling the watering can…");ui();return}
 if(a==="openGate"||a==="closeGate"){const next=toggleGate(cattleGate,player.position.x,player.position.z);if(next===cattleGate){notify("Step clear of the gate");return}cattleGate=next;notify(cattleGate.open?"Gate opening · closes after you pass":"Cattle gate closing");ui();return}
 if(a==="feed"){try{state=natureAction(state,"feedCow",target.i);persist();notify("Cow "+(target.i+1)+" fed · 1 grass used");ui()}catch(e){notify(e.message)}return}
 if(a==="mow"||a==="chop"){try{natureAction(state,a,target.i);natureWork={action:a,i:target.i,x:target.x,z:target.z,t:0,duration:natureDuration(state,a)};vx=vz=0;clearInput();notify(a==="mow"?"Cutting grass…":"Chopping tree…");ui()}catch(e){notify(e.message)}return}
 if(target.type==="fence"||target.type==="expand"){
  if(a==="restoreFence"&&!canRestoreFence(target.i,player.position.x,player.position.z)){notify("Step away from the fence first");return}
  change(a,target.i);refreshBuild();target=nearest();ui();return;
 }
 if(target.type==="door"){
  const h=target.house;
  if(h.open&&!doorCanClose(h,player.position.x,player.position.z)){notify("Step clear of the doorway first");return}
  h.open=!h.open;notify(h.open?"Door opened · walk inside or outside":"Door closed");ui();return;
 }
 if(["plant","water","harvest"].includes(a)){
  try{
   const pending=beginWork(state,a,target.i,Date.now(),selectedCrop),plot=plots[target.i];
   const route=makeWorkRoute(plot,player.position.x,player.position.z);
   const solid=obstacles.slice();solid.push(...gateBlocks(cattleGate.progress));for(const t of woodTrees)solid.push(rect(t.x,t.z,.48,.48));for(let i=0;i<fences.length;i++)if(state.fences[i])solid.push(fenceBounds(i));
   for(const h of houses)solid.push(...doorColliders(h));
   if(!routeClear(route,solid)){notify("Use the farm entrance and step closer to the field");return}
   work={...pending,route,approachElapsed:0,duration:route.duration};burst=0;vx=0;vz=0;resetStick();notify({plant:"Sowing row by row…",water:"Watering row by row…",harvest:"Harvesting row by row…"}[a]);ui()
  }catch(e){notify(e.message)}
 }else change(a,target.i)
}
$("action").onclick=interact;
function currentFieldCommands(){
 return target?.type==="field"?fieldCommands(chainWorld.state(),fieldView.beds[target.i],target.i,Date.now(),$("commercial-seed").value):[];
}
function submitFieldAction(label){
 if(available()!=="field")return;
 const choices=currentFieldCommands();
 if(label==="Refill"||(!label&&!choices.length)){
  if(fieldRefillAvailable(chainWorld.state(),fieldView.beds[target.i],Date.now())){
   clearInput();vx=vz=0;void chainWorld.actCommand({action:"RefillWater",args:[]});
  }
  return;
 }
 const c=label?choices.find(x=>x.label===label):choices[0];
 if(!c||!startChainWork(c.action,target))return;
 if(["PlantCorn","PlantVegetables","PlantNamedCrop"].includes(c.action))fieldPlacement[c.args[0]]=target.i;
 const visual=chainWork;
 void chainWorld.actCommand({action:c.action,args:c.args},{onSubmitted:()=>{if(chainWork===visual)visual.submitted=true;}});
}
function currentFieldBatch(s){
 return fullMode&&!chainWork&&target?.type==="field"?unifiedFieldBatch(s,fieldView,target.i,Date.now(),$("commercial-seed").value):null;
}
$("quick-batch").onclick=()=>{if(available()!=="field")return;const batch=currentFieldBatch(chainWorld.state());if(!batch||!startChainWork(batch.gesture,target))return;const visual=chainWork;void chainWorld.actCommand({action:batch.action,args:batch.args},{onSubmitted:()=>{if(chainWork===visual)visual.submitted=true;}});};
$("tether-toggle").onclick=()=>{if(work||natureWork||shopOpen||storageOpen||target?.type!=="feed"||!nearFeed(target.i,player.position.x,player.position.z))return;state=natureAction(state,"toggleTether",target.i);persist();notify(state.nature.tied[target.i]?"Cow tethered":"Tether removed · cow stays in stall");ui()};
const tradeMenus={seed:CROP_IDS.map(k=>CROPS[k].seedKey),produce:[...CROP_IDS,"milk"],poultry:["feed","buyEggs","sellEggs"],cafe:["bread","stew"]};
const tradeLabels={...Object.fromEntries(CROP_IDS.flatMap(k=>[[k,CROPS[k].name],[CROPS[k].seedKey,CROPS[k].name]])),milk:"Milk",feed:"Feed",buyEggs:"Buy eggs",sellEggs:"Sell eggs",bread:"Bread",stew:"Stew"};
let marketSignature="";
function renderShop(){
 if(!shopOpen)return;if(shopOpen.id==="tools"){renderGear();return}
 const id=shopOpen.id,o=offer(id,tradeItem),max=maxTrade(state,id,tradeItem);
 if(!o)return;const items=tradeMenus[id];
 $("trade-items").hidden=items.length===1;
 const signature=JSON.stringify([id,tradeItem,items.map(k=>[k,state[k],offer(id,k)?.price]),state.coins,state.poultry.feed,state.eggs]);
 if(signature!==marketSignature){marketSignature=signature;
 for(const item of Object.keys(tradeLabels)){const b=$("trade-"+item);b.hidden=!items.includes(item);if(b.hidden)continue;const active=tradeItem===item,q=marketCard(item,state,id,offer(id,item).price);b.setAttribute("aria-pressed",String(active));b.innerHTML='<span class="catalog-art">'+itemArt(item)+'</span><strong>'+tradeLabels[item]+'</strong><small>'+q.price+(q.stock===null?'':' · '+q.stock+' held')+'</small>';}}
 const artNode=$("trade-art");if(artNode.dataset.item!==tradeItem){artNode.dataset.item=tradeItem;artNode.innerHTML=itemArt(tradeItem)}
 const crop=CROP_IDS.map(k=>CROPS[k]).find(c=>id==="seed"?c.seedKey===tradeItem:id==="produce"&&c.id===tradeItem);
 $("crop-facts").hidden=!crop||id!=="seed";if(crop){setText("crop-time",crop.growMs/1000+"s");setText("crop-yield",crop.yieldCount+" / field");setText("crop-stock",state[tradeItem]??0)}
 $("trade-panel").dataset.shop=id;
 tradeQty=Math.max(1,Math.min(tradeQty,max||1));
 setText("trade-title",shopOpen.name);setText("trade-kicker",id==="seed"?"SEED SHOP":id==="produce"?"PRODUCE BUYER":id==="poultry"?"EGGS & POULTRY FEED":"FARM KITCHEN · FRESH MEALS");
 setText("trade-item",o.name);setText("trade-price",o.price+" Coin / "+(o.meal?"meal":"unit"));
 setText("trade-balance",o.buy?"Available Coin: "+state.coins:"Carried: "+state[tradeItem==="sellEggs"?"eggs":tradeItem]);
 setText("trade-detail",o.meal?("+"+Math.round((o.speed-1)*100)+"% walking speed · "+o.duration/1000+" seconds. Replaces current meal bonus."):tradeItem==="feed"?"Feed stock: "+state.poultry.feed:tradeItem==="buyEggs"?"Basket space: "+freeCarry(state):"");
 $("trade-detail").hidden=!(o.meal||tradeItem==="feed"||tradeItem==="buyEggs");
 setText("trade-qty",tradeQty);setText("trade-total",max?tradeQty*o.price+" Coin":"0 Coin");setText("trade-total-label",o.buy?"Total cost":"You receive");
 setText("trade-confirm",max<1?(o.buy?"Not enough Coin or space":"Nothing to sell"):o.meal?"Buy & eat":o.buy?"Buy "+o.name.toLowerCase():"Sell "+o.name.toLowerCase());
 $("trade-confirm").disabled=max<1;$("trade-minus").disabled=tradeQty<=1;$("trade-plus").disabled=tradeQty>=max;$("trade-max").disabled=max<1;
 $("trade-quantity").hidden=!!o.meal;
}
function openShop(s){if(work||natureWork||storageOpen||!nearShop(s,player.position.x,player.position.z))return;shopOpen=s;tradeItem=tradeMenus[s.id]?.find(k=>maxTrade(state,s.id,k)>0)??tradeMenus[s.id]?.[0]??"wheat";tradeQty=1;vx=vz=0;clearInput();gearFilter="All";gearSignature="";marketSignature="";$("trade-scroll").scrollTop=0;tradeReceipt("");$("trade-panel").hidden=s.id==="tools";$("gear-panel").hidden=s.id!=="tools";renderShop();$(s.id==="tools"?"gear-close":"trade-close").focus();ui()}
function tradeReceipt(message,error=false){const el=$("trade-receipt");setText("trade-receipt",message);el.hidden=!message;el.classList.toggle("trade-error",error)}
function closeShop(){shopOpen=null;$("trade-panel").hidden=true;$("gear-panel").hidden=true;clearInput();target=nearest();ui()}
$("trade-close").onclick=closeShop;
$("trade-minus").onclick=()=>{tradeQty--;renderShop()};$("trade-plus").onclick=()=>{tradeQty++;renderShop()};$("trade-max").onclick=()=>{if(shopOpen)tradeQty=maxTrade(state,shopOpen.id,tradeItem);renderShop()};
for(const item of Object.keys(tradeLabels))$("trade-"+item).onclick=()=>{if(!tradeMenus[shopOpen?.id]?.includes(item))return;tradeItem=item;tradeQty=1;tradeReceipt("");renderShop()};
$("trade-confirm").onclick=()=>{if(!shopOpen||shopOpen.id==="tools")return;const o=offer(shopOpen.id,tradeItem);const amount=tradeQty;try{state=trade(state,shopOpen.id,tradeQty,player.position.x,player.position.z,tradeItem);persist();tradeReceipt(o.meal?o.name+" enjoyed":(o.buy?"Purchased ":"Sold ")+amount+" × "+o.name+" · "+(o.buy?"−":"+")+amount*o.price+" Coin");notify(o.meal?o.name+" enjoyed · walking boost active":o.name+(o.buy?" purchased":" sold"));updateBasket();renderShop();ui()}catch(e){tradeReceipt(e.message,true);notify(e.message)}};

function setText(id,value){const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s}
const gearIcons={hoe:"M4 20 17 7m-5-3 8 8",sickle:"M5 21l7-8M12 13C21 14 23 5 16 3c3 4 1 8-4 10Z",axe:"M5 21 16 8m-5-4 7-2 4 5-5 6Z",pail:"M5 9h14l-2 12H7Zm2 0V6a5 5 0 0 1 10 0v3",water:"M4 9h12v11H4Zm12 5 6-7v5l-6 6M6 9V6a4 4 0 0 1 8 0v3",basket:"M3 10h18l-3 11H6ZM7 10V7a5 5 0 0 1 10 0v3M9 13v5m6-5v5",bag:"M8 3h8l-2 5c3 3 6 5 6 9 0 3-3 4-8 4s-8-1-8-4c0-4 3-6 6-9Z M9 8h6"};
function renderGear(){
 if(shopOpen?.id!=="tools")return;
 setText("gear-coins",state.coins+" Coin");setText("gear-owned",GEAR.filter(i=>hasGear(state,i.id)).length+" / "+GEAR.length+" upgrades owned");
 for(const b of $("gear-filters").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.filter===gearFilter));
 const sig=JSON.stringify([state.coins,state.gear,gearFilter]);if(sig===gearSignature)return;gearSignature=sig;
 const items=GEAR.filter(i=>gearFilter==="All"||gearFilter==="Owned"&&hasGear(state,i.id)||i.group===gearFilter);
 $("gear-list").innerHTML=items.map(i=>{const owned=hasGear(state,i.id),afford=state.coins>=i.price;return '<article class="gear-item"><span class="gear-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+gearIcons[i.icon]+'"/></svg></span><div class="gear-copy"><strong>'+i.name+'</strong><small>'+i.desc+'</small><span class="gear-price">'+(owned?'In your kit':i.price+' Coin')+'</span></div><button data-gear="'+i.id+'" '+(owned||!afford?'disabled':'')+'>'+(owned?'Owned':afford?'Buy':'Need Coin')+'</button></article>'}).join("")||'<p class="gear-empty">Your purchased equipment will appear here.</p>';
}
$("gear-close").onclick=closeShop;
$("gear-filters").onclick=e=>{const b=e.target.closest("button[data-filter]");if(b&&shopOpen?.id==="tools"){gearFilter=b.dataset.filter;renderGear()}};
$("gear-list").onclick=e=>{const b=e.target.closest("button[data-gear]");if(!b||b.disabled||shopOpen?.id!=="tools")return;try{state=buyGear(state,b.dataset.gear,player.position.x,player.position.z);persist();updateBasket();renderGear();ui();notify(GEAR.find(i=>i.id===b.dataset.gear).name+" added to your kit")}catch(e){notify(e.message)}};
const seedPicker=$("seed-picker"),seedDialog=$("seed-dialog");let pickerSignature="",triggerSignature="";
function renderSeedPicker(){
 const cards=seedCards(state,selectedCrop),sig=JSON.stringify(cards);if(sig===pickerSignature)return;pickerSignature=sig;
 $("seed-cards").innerHTML=cards.map(c=>'<button type="button" class="seed-card" data-crop="'+c.id+'" aria-pressed="'+c.selected+'" '+(c.disabled?'disabled':'')+'><span class="seed-card-art">'+itemArt(c.id)+'</span><strong>'+c.name+'</strong><small>'+c.seconds+'s · '+c.yieldCount+' harvest</small><span class="seed-stock">'+(c.disabled?'Out of stock':seedCountLabel(c.count))+'</span></button>').join("");
 setText("seed-total",seedCountLabel(totalSeeds(state))+" in your bag");
}
seedPicker.onclick=()=>{if(available()!=="plant"||seedDialog.open)return;clearInput();vx=vz=0;renderSeedPicker();seedDialog.showModal();const first=$("seed-cards").querySelector('[aria-pressed="true"]:not(:disabled)')||$("seed-cards").querySelector('button:not(:disabled)');(first||$("seed-close")).focus()};
$("seed-close").onclick=()=>seedDialog.close();
$("seed-cards").onclick=e=>{const b=e.target.closest("button[data-crop]");if(!seedDialog.open||!b||b.disabled)return;selectedCrop=chooseSeed(state,b.dataset.crop,selectedCrop);seedDialog.close();ui()};
seedDialog.addEventListener("close",()=>{clearInput();target=nearest();ui();if(!seedPicker.hidden)seedPicker.focus()});
seedDialog.addEventListener("click",e=>{if(e.target===seedDialog){const b=seedDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)seedDialog.close()}});

function renderFieldControls(action,s){
 const picker=$("commercial-seed"),fert=$("commercial-fertilize"),trigger=$("field-seed-trigger"),refill=$("field-refill");
 picker.hidden=true;fert.hidden=true;trigger.hidden=true;refill.hidden=true;$("field-info-open").hidden=true;
 if(chainWork){
  const label={plant:"Planting",water:"Watering",fertilize:"Fertilizing",harvest:"Harvesting",spray:"Spraying",treat:"Treating"}[chainWork.action];
  const progress=chainWork.submitted?Math.round(chainWork.elapsed/chainWork.duration*100):0;
  setText("target",chainWork.submitted?label+" · "+progress+"%":"Awaiting wallet");
  setText("action",chainWork.submitted?label+"…":"Confirm");$("action").disabled=true;return;
 }
 if(action!=="field")return;
 const bed=fieldView.beds[target.i];
 $("field-info-open").hidden=!(v012Mode&&starterLandTitle(s?.profile));
 if(!bed){$("action").disabled=true;setText("target","Field unavailable");return;}
 const now=Date.now();
 if(bed.kind==="empty"){
  for(const option of picker.options){
   const id=option.value,count=fieldSeedCount(s,id);
   option.textContent=fieldCropName(id)+" ("+count+" seeds)";
   option.disabled=!fieldCommands(s,bed,target.i,now,id).length;
  }
  const first=[...picker.options].find(o=>!o.disabled);
  if(first){
   if(!picker.selectedOptions[0]||picker.selectedOptions[0].disabled)picker.value=first.value;
   trigger.hidden=false;setText("field-seed-trigger",fieldCropName(picker.value)+" ("+fieldSeedCount(s,picker.value)+")");
  }
 }
 const choices=currentFieldCommands();
 const crop=bed.kind==="wheat"?"Wheat":bed.kind==="commercial"?fieldCropName(bed.job.item):"Empty";
 const status=bed.kind==="empty"?"":bed.job.ready*1000<=now?" · Ready":" · "+(bed.job.watered?"Watered":"Growing")+(bed.job.fertilized?" · Fertilized":"");
 setText("target","Field "+(target.i+1)+" · "+crop+status);
 setText("action",choices[0]?.label??(bed.kind==="empty"?"No seeds":"Growing"));
 const hint=fieldCareHint(s,bed,now);if(hint)setText("target","Field "+(target.i+1)+" · "+crop+" · "+hint);
 const needsWater=fieldRefillAvailable(s,bed,now);
 if(needsWater&&!choices.length)setText("action","Refill water");
 $("action").disabled=!choices.length&&!needsWater;
 refill.hidden=!needsWater||!choices.length;
 fert.hidden=!choices.slice(1).some(x=>x.label==="Fertilize");
 if(fieldView.overflow.length)setText("target","Field "+(target.i+1)+" · "+crop+" · Free a plot for waiting crops");
}
function ui(){
 if(networkMode){worldPanel?.render();const a=available(),s=chainWorld?.state(),{shown,bag}=farmHudInventory(s,fullMode);document.body.classList.toggle("chain-syncing",!!(fullMode&&(s?.busy||s?.pending||(!s?.snapshot&&shown))));canvas.dataset.farmX=player.position.x.toFixed(2);canvas.dataset.farmZ=player.position.z.toFixed(2);if(barnDialog.open&&(s?.pending||s?.busy))barnDialog.close();$("village-travel").hidden=!worldMode;$("village-travel").disabled=!s?.scope||s.busy||!!s.pending||!!chainWork||homeBusy();if(s){const unknown=s.pending?.state==="request";$("chain-check").hidden=!s.pending||unknown;$("chain-review-link").hidden=!unknown;$("chain-hash").hidden=!s.pending||unknown;$("chain-summary").textContent=fullMode?"Wallet":unknown?"Review wallet history":s.pending?"Transaction pending":s.snapshot?.claimed?"Farm & wallet":s.snapshot?"Claim your farm":"Wallet status";if(fullMode){const ws=$("workspace-open");ws.hidden=!s.snapshot?.claimed||!s.profile?.business||ownedWorkspaces(s.profile).length<2;ws.disabled=s.busy||!!s.pending||!!chainWork||homeBusy();const shortcut=$("full-hud-action");shortcut.hidden=false;shortcut.disabled=s.busy||!s.scope||!!chainWork||homeBusy();shortcut.textContent=s.busy?(s.phase||"Working…"):unknown?"Check last action":s.pending?"Check progress":s.snapshot?.claimed===false?"Claim farm":s.snapshot?.claimed?"Farm journal":"Refresh farm";$("chain-switch").hidden=!!s.pending;$("quest").closest(".quest").hidden=!!s.pending||s.busy||!s.snapshot?.claimed;$("actions").hidden=!a&&!chainWork;}$("chain-world-panel").classList.toggle("wallet-unresolved",!!unknown);if(s.pending||s.snapshot?.claimed===false){const key=unknown?"request":s.pending?"hash":"claim";if($("chain-world-panel").dataset.attention!==key){collapsibleHud?.revealAttention();$("chain-world-panel").open=!fullMode;$("chain-world-panel").dataset.attention=key;}}else {if(fullMode&&$("chain-world-panel").dataset.attention==="claim"&&s.snapshot?.claimed)$("chain-world-panel").open=false;delete $("chain-world-panel").dataset.attention;}}const p=target?.type==="plot"?state.plots[target.i]:null;if(!fullMode)setText("coins",shown?.claimed?shown.coins:"—");if(fullMode){$("wallet-coin-balance").hidden=!shown?.claimed;setText("wallet-coins",shown?.claimed?shown.coins:"—");}if(fullMode){updateFarmResourceHud(document,activeWorkspace,shown,bag);}else{setText("seeds",shown?.claimed?(bag?.seeds??shown.seeds):"—");setText("harvest",shown?.claimed?(bag?.crops??shown.wheat):"—");}if(fullMode){setText("carry-count",bag?.capacity!==undefined?bag.used+"/"+bag.capacity:"—");}setText("location",fullMode?(ranchPreview?"Ranch preview":professionWorkspaces.find(w=>w.id===activeWorkspace)?.label??"Starter farm"):worldMode?worldLabel:"Onyx Valley");setText("target",target?.type==="hen-litter"?"Chicken manure":target?.type==="ranch-gate"?(target.id==="apiary"?"Apiary gate":target.id==="chicken"?"Chicken coop gate":target.id==="front"?"Front barn gate":"Rear barn gate"):target?.type==="door"?target.house.name:target?.type==="full-facility"?(target.facility==="Land & irrigation"?"Field "+(target.i+1)+" · Locked":target.facility):target?.type==="full-refill"?"Water source":target?.type==="full-wood"?"Woodlot":target?.type==="apiary"?(target.zone==="water"?"Apiary water":"Beehive "+(target.slot+1)):target?.type==="barn"?(target.kind==="hen"?({feed:"Chicken feed",water:"Chicken water",eggs:"Egg nest "+((target.slot??0)+1)})[target.zone]??"Chicken Coop":"Cow "+((target.slot??0)+1)+(target.zone==="rear"?" · Milk & manure":"")):target?.type==="village"?"Village Gate":target?.type==="shop"?target.shop.name:target?.type==="plot"?"Wheat field "+(target.i+1)+(p&&p.ready>Date.now()?" · "+Math.ceil((p.ready-Date.now())/1000)+"s"+(fullMode?(p.watered?" · Watered":" · Water for faster growth"):""):""): (fullMode?({starter:"Explore your farm",rancher:"Explore your barn",chef:"Explore your kitchen",craftsman:"Explore your workshop"})[activeWorkspace]:"Explore the six wheat fields"));setText("action",({plant:"Plant wheat",water:"Water",harvest:"Harvest",buySeed:"Buy seed · 4 Coin",sellWheat:"Sell wheat · 6 / unit",village:"Enter Public Village",barn:!fullMode?"Open My Barn":ranchPreview?(target?.kind==="hen"?"Care for hens":"Care for cow"):"Animal care",apiaryInfo:"Care for hive",facility:({"Land & irrigation":"Land info",Bed:"Sleep",Home:"Sit & relax",Warehouse:"Open warehouse",Chef:"Cook meals",Craftsman:"Craft goods",Rancher:"Animal care"})[target?.facility]??"Interact",cleanHenLitter:"Collect manure",openRanchGate:"Open gate",closeRanchGate:"Close gate",openDoor:"Open door",closeDoor:"Close door",refill:"Refill water",gatherWood:"Gather wood"})[a]??"Interact");$("action").disabled=!a;if(s?.busy)setText("action","Finishing…");else if(s?.pending)setText("action","Check last action");const quick=$("quick-batch"),batch=currentFieldBatch(s);quick.hidden=!batch;quick.disabled=!batch;if(batch){quick.textContent=batch.label;quick.title="Plots "+batch.ids.map(i=>i+1).join(", ")+" · one Adena approval";quick.setAttribute("aria-label",batch.label+" ("+batch.ids.map(i=>i+1).join(", ")+") in one transaction");}renderFieldControls(a,s);if(v012Mode){const land=$("farmland-menu");if(land){land.hidden=!(activeLayer("starter")&&starterLandTitle(s?.profile));land.disabled=!!s?.busy||!!s?.pending||!!chainWork||homeBusy();}const build=$("build-toggle"),enabled=activeLayer("starter")&&!!farmerFenceState(s?.profile);build.hidden=!enabled;build.disabled=!!s?.busy||!!s?.pending||!!chainWork||homeBusy();if(a==="farmFence"){const decision=currentFenceDecision(s);setText("target","Fence "+(target.i+1)+(decision.reason?" · "+decision.reason:""));setText("action",decision.label);$("action").disabled=!decision.command;}}if(fullMode&&s.profile?.business?.primary&&!s.busy&&!s.pending){setText("location",ranchPreview?"Ranch preview":professionWorkspaces.find(w=>w.id===activeWorkspace)?.label??"Starter farm");}setText("quest",s?.pending?.state==="request"?"Review Adena history":s?.pending?"Check transaction":s?.busy?"Saving your progress…":!s?.scope?"Connect Adena":!s?.snapshot?"Refresh your farm":!s.snapshot.claimed?"Claim your farm":({starter:"Grow wheat and commercial crops",rancher:ranchPreview?"Preview · sample animals · no production":"Care for your livestock",chef:"Prepare food in your kitchen",craftsman:"Craft tools and gather wood"})[activeWorkspace]);return}
 const a=available(),p=target?.type==="plot"?state.plots[target.i]:null;
 if(!state[CROPS[selectedCrop].seedKey]&&totalSeeds(state))selectedCrop=CROP_IDS.find(k=>state[CROPS[k].seedKey]>0);const chosen=CROPS[selectedCrop],count=state[chosen.seedKey]??0,ts=selectedCrop+":"+count;if(ts!==triggerSignature){triggerSignature=ts;$("seed-trigger-art").innerHTML=itemArt(selectedCrop);setText("seed-trigger-name",chosen.name);setText("seed-trigger-stock",seedCountLabel(count))}seedPicker.hidden=a!=="plant";if(seedDialog.open&&a!=="plant")seedDialog.close();
 setText("coins",state.coins);setText("seeds",totalSeeds(state));setText("harvest",cropCount(state));setText("nature-count","Grass "+state.nature.grass+" · Wood "+state.nature.wood+" · Milk "+state.milk);setText("poultry-count","Eggs "+state.eggs+" · Feed "+state.poultry.feed);const boost=mealSpeed(state,Date.now());$("meal-status").hidden=boost===1;if(boost>1)setText("meal-status","Meal boost · "+Math.ceil((state.meal.until-Date.now())/1000)+"s");setText("water-count",state.water+"/"+waterCapacity(state));setText("carry-count",produceCount(state)+"/"+basketCapacity(state));$("water-meter").style.width=(state.water/waterCapacity(state)*100)+"%";
 setText("target",natureWork?"Working · "+Math.floor(natureWork.t/natureWork.duration*100)+"%":work?(work.approachElapsed<work.route.approachDuration?"Walking to row":"Working · "+Math.floor(work.elapsed/work.duration*100)+"%"):target?.type==="fence"?(state.fences[target.i]?"Wood fence":"Empty fence slot"):target?.type==="expand"?"New field · "+FIELD_COST+" Coin":buildMode==="field"?(state.plots.length>=MAX_FIELDS?"All fields unlocked":"Find the outlined field"):buildMode==="fence"?"Walk near a fence":target?.type==="hens"?(canFeedHens(state)?"Chicken feed · "+state.poultry.feed:"Hens fed · check nest"):target?.type==="eggs"?(eggReady(state,Date.now())?"Eggs ready":state.poultry.fedAt>state.poultry.collectedAt?"Eggs in "+Math.max(0,Math.ceil((state.poultry.fedAt+EGG_DELAY-Date.now())/1000))+"s":"Feed hens first"):target?.type==="pond"?(state.water>=waterCapacity(state)?"Watering can full":"Pond · refill water"):target?.type==="grass"?"Grass · "+Math.floor(grassGrowth(state.nature.grassCut[target.i],Date.now())*100)+"%":target?.type==="tree"?"Tree · "+Math.floor(treeGrowth(state.nature.treeCut[target.i],Date.now())*100)+"%":target?.type==="gate"?"Cattle gate":target?.type==="milk"&&!hasGear(state,"milkPail")?"Milk Pail needed":target?.type==="milk"?"Cow "+(target.i+1)+" · "+(milkReady(state.nature,target.i,Date.now())?"Milk ready":state.nature.fedAt[target.i]&&state.nature.milkedAt[target.i]<state.nature.fedAt[target.i]?"Ready in "+Math.max(0,Math.ceil((MILK_DELAY-Date.now()+state.nature.fedAt[target.i])/1000))+"s":"Feed first"):target?.type==="feed"?"Cow "+(target.i+1)+" · "+(state.nature.fedAt[target.i]&&Date.now()-state.nature.fedAt[target.i]<FEED_MS?"Fed":"Hungry"):target?.type==="storage"?"Warehouse counter":target?.type==="door"?target.house.name:target?.type==="shop"?target.shop.name:target?"Field "+(target.i+1)+(p?" · "+plotCrop(p).name:"")+(p&&p.ready>Date.now()?" · "+Math.ceil((p.ready-Date.now())/1000)+"s":""):currentRoom?"Inside · "+currentRoom.name:"Explore the valley");
 setText("action",natureWork?(natureWork.action==="feedHens"?"Feeding…":natureWork.action==="collectEggs"?"Collecting…":natureWork.action==="milk"?"Milking…":natureWork.action==="fillWater"?"Filling…":natureWork.action==="mow"?"Cutting…":"Chopping…"):work?{plant:"Sowing…",water:"Watering…",harvest:"Harvesting…"}[work.action]:{plant:"Plant "+CROPS[selectedCrop].name,water:"Water",harvest:"Harvest",trade:target?.shop?.id==="tools"?"Browse tools":target?.shop?.id==="seed"?"Buy":target?.shop?.id==="cafe"?"Menu":target?.shop?.id==="poultry"?"Trade":"Sell",openDoor:"Open door",closeDoor:"Close door",storage:"Warehouse",fillWater:"Fill water",mow:"Cut grass",chop:"Chop tree",feed:"Feed cow",milk:"Milk cow",feedHens:"Feed hens",collectEggs:"Collect eggs",openGate:"Open gate",closeGate:"Close gate",removeFence:"Remove",restoreFence:"Rebuild",expand:"Add field"}[a]||"Interact");
 $("action").disabled=!!work||!!natureWork||!a||(a==="feedHens"&&!canFeedHens(state))||(a==="collectEggs"&&(!eggReady(state,Date.now())||freeCarry(state)<EGG_YIELD))||(a==="milk"&&(!hasGear(state,"milkPail")||!milkReady(state.nature,target.i,Date.now())||freeCarry(state)<1))||(a==="harvest"&&freeCarry(state)<plotCrop(p).yieldCount)||(a==="water"&&!state.water)||(a==="mow"&&state.nature.grass+2>feedCapacity(state))||(a==="feed"&&(!state.nature.grass||(state.nature.fedAt[target.i]&&Date.now()-state.nature.fedAt[target.i]<FEED_MS)))||(a==="expand"&&state.coins<FIELD_COST)||(a==="plant"&&!state[CROPS[selectedCrop].seedKey])||(a==="sell"&&!state.wheat)||(a==="closeGate"&&!gateClear(player.position.x,player.position.z))||(a==="closeDoor"&&!doorCanClose(target.house,player.position.x,player.position.z));
 $("action").classList.toggle("door-action",target?.type==="door");
 setText("location",currentRoom?currentRoom.name:"The Valley");
 setText("basket-toggle",state.basketEquipped?"Unequip basket":"Equip basket");$("basket-toggle").disabled=!!work||!!natureWork||storageOpen||!!shopOpen||produceCount(state)>0;$("basket-toggle").title=produceCount(state)>0?"Store or sell produce before removing basket":"";
 $("tether-toggle").hidden=target?.type!=="feed"||!!work||!!natureWork||storageOpen||!!shopOpen;if(target?.type==="feed")setText("tether-toggle",state.nature.tied[target.i]?"Untie cow":"Tie cow");renderStorage();
 $("build-toggle").disabled=!!work||!!natureWork||!!shopOpen||storageOpen;setText("land-count",v012Mode?state.plots.length+" plots":state.plots.length+"/"+MAX_FIELDS+" fields");renderShop();
 $("actions").classList.toggle("near",!!target);
 setText("quest",state.plots.some(p=>p&&!p.watered&&p.ready>Date.now())&&!state.water?"Refill water at the pond":state.eggs?"Trade eggs at Egg & Poultry":cropCount(state)||state.milk?"Trade your harvest at the Exchange":state.plots.some(Boolean)?"Tend your growing crops":totalSeeds(state)?"Sow a new crop":totalSeeds(state.storage)?"Collect seeds from storage":"Visit Seed & Supply for seeds");
}
mountGameViewport(window,document.body,(width,height)=>{renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=camera.aspect<.8?65:54;camera.updateProjectionMatrix();});
const clock=new T.Clock(),desired=new T.Vector3(),focus=new T.Vector3(0,1,5);
let elapsed=0,vx=0,vz=0,camZoom=1,lastUI=0;
function workCollisionRects(){
 const colliders=obstacles.slice();
 if(fullMode){if(activeLayer("rancher"))colliders.push(...ranchColliders(ranchScene.gates.progress()),...ranchScene.annexColliders());if(activeLayer("irrigation"))colliders.push(...pondColliders());for(const shop of SHOPS)if(shop.id!=="poultry"&&activeLayer(workspaceShopLayer(shop.id)))colliders.push(shopBounds(shop));}
 if(!fullMode&&activeLayer("rancher"))colliders.push(...gateBlocks(cattleGate.progress));for(const t of woodTrees)colliders.push(rect(t.x,t.z,.48,.48));for(let i=0;i<fences.length;i++)if(activeLayer("starter")&&fencePresent(fences[i],i))colliders.push(fenceBounds(i,fenceSlots));
 for(const h of houses){
  colliders.push(...doorColliders(h));
 }
 return colliders;
}
function frame(){
 requestAnimationFrame(frame);const rawDelta=clock.getDelta();if(document.hidden){resetWorkFrame=true;renderBudget.reset();return;}const dt=resetWorkFrame?0:chainWork?.submitted?chainVisualDelta(rawDelta):Math.min(rawDelta,.05);resetWorkFrame=false;renderBudget.frame(performance.now());
 angle=approach(angle,yaw,8,dt);camZoom=approach(camZoom,zoom,5,dt);
 const kx=(keys.has("d")?1:0)-(keys.has("a")?1:0),ky=(keys.has("s")?1:0)-(keys.has("w")?1:0);
 const walletBusy=!fullMode&&!!chainWorld?.state().busy;if(walletBusy){if(keys.size||stickId!==null||dragId!==null)clearInput();vx=vz=0;}
 const input=work||chainWork||natureWork||homeBusy()||storageOpen||shopOpen||dialogOpen()||walletBusy?{x:0,z:0}:worldInput(kx+analog.x,ky+analog.y,angle);
 const maxSpeed=(currentRoom?3.0:4.8)*mealSpeed(state,Date.now());
 vx=approach(vx,input.x*maxSpeed,12,dt);vz=approach(vz,input.z*maxSpeed,12,dt);
 for(const h of houses){h.progress=doorStep(h.progress,h.open,dt);h.hinge.rotation.y=h.progress*Math.PI/2;}
 if(fullMode&&activeLayer("rancher"))ranchScene.gates.update(dt,player.position);
 const colliders=workCollisionRects();
 const oldX=player.position.x,oldZ=player.position.z;
 let routeTime=0,approachTime=0;
 const routedWork=work||(chainWork?.submitted?chainWork:null);
 for(const elbow of elbows)elbow.rotation.x=approach(elbow.rotation.x,0,16,dt);
 for(const knee of knees)knee.rotation.x=approach(knee.rotation.x,0,16,dt);
 can.rotation.x=approach(can.rotation.x,0,16,dt);sickle.rotation.z=approach(sickle.rotation.z,0,16,dt);seedPouch.visible=false;
 if(routedWork){
  const remaining=Math.max(0,routedWork.route.approachDuration-routedWork.approachElapsed);
  approachTime=Math.min(dt,remaining);routeTime=Math.min((dt-approachTime)*(work?workRate(state,work.action):1),routedWork.duration-routedWork.elapsed);
  const point=routePoint(routedWork.route,routedWork.approachElapsed+approachTime,routedWork.elapsed+routeTime);
  vx=dt>0?(point.x-oldX)/dt:0;vz=dt>0?(point.z-oldZ)/dt:0;
 }
 let next=moveWithCollision(oldX,oldZ,vx*dt,vz*dt,colliders,PLAYER_RADIUS);
 // Independent room boundary guard: only the actual open doorway permits crossing.
 if(houses.some(h=>!canCrossRoom(h,oldX,oldZ,next.x,next.z)))next={x:oldX,z:oldZ,hitX:true,hitZ:true};
 if(work&&(next.hitX||next.hitZ)){work=null;can.visible=sickle.visible=false;notify("Work interrupted by an obstacle");updateCrops(Date.now());ui()}
 if(chainWork&&(next.hitX||next.hitZ)){cancelChainWork();notify("Work animation stopped by an obstacle");}
 player.position.x=next.x;player.position.z=next.z;
 const wasOpen=cattleGate.open;cattleGate=updateGate(cattleGate,next.x,next.z,dt);if(wasOpen&&!cattleGate.open)notify("Cattle gate closing automatically");
 const speed=dt>0?Math.hypot(next.x-oldX,next.z-oldZ)/dt:0;
 if(next.hitX)vx=0;if(next.hitZ)vz=0;
 const previousRoom=currentRoom;currentRoom=houses.find(h=>insideRoom(h,next.x,next.z))||null;
 if(previousRoom!==currentRoom){if(v012Mode)syncFarmerWarehouse(chainWorld?.state().profile,chainWorld?.state().scope);if(currentRoom&&buildMode){buildMode=null;if(v012Mode)setText("build-toggle","Fences");refreshBuild();$("build-panel").hidden=true;$("build-toggle").setAttribute("aria-pressed","false")}notify(currentRoom?"Inside "+currentRoom.name:"Back outside");ui()}

 // Work route: approach a row, then walk the two aisles in a serpentine path.
 if(work){
  work.approachElapsed+=approachTime;
  const action=work.action,t=work.elapsed/work.duration,working=work.approachElapsed>=work.route.approachDuration-.00001;
  if(speed>.015)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*16));
  elapsed+=dt*speed*3.2;const stride=Math.min(1,speed/2.4)*.58;
  for(let i=0;i<2;i++)legs[i].rotation.x=approach(legs[i].rotation.x,Math.sin(elapsed+i*Math.PI)*stride,18,dt);
  const swing=Math.sin(work.elapsed*Math.PI*3.3),bend=.5+.5*Math.sin(work.elapsed*Math.PI*2);
  body.rotation.x=approach(body.rotation.x,working?(action==="harvest"?.35*bend:action==="water"?.16:.09):0,14,dt);
  arms[1].rotation.x=approach(arms[1].rotation.x,working?(action==="plant"?-.65-.60*swing:action==="water"?-.9-.22*swing:-.7-.58*swing):-Math.sin(elapsed)*stride,18,dt);
  arms[1].rotation.z=approach(arms[1].rotation.z,working?(action==="plant"?-.48-.40*swing:-.20-.16*swing):0,18,dt);
  arms[0].rotation.x=approach(arms[0].rotation.x,working?(action==="harvest"?-.45*bend:.16):-Math.sin(elapsed+Math.PI)*stride,14,dt);
  body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.06-(working&&action==="harvest"?.075*bend:0),12,dt);
  can.visible=working&&action==="water";sickle.visible=working&&action==="harvest";
  if(working&&routeTime>0){
   const count=workedCount({...work,elapsed:work.elapsed+routeTime});
   if(count>burst){burst=count;emitWork(action,work.index,count)}
   const completedCrop=action==="plant"?CROPS[work.crop??"wheat"]:plotCrop(state.plots[work.index]);const result=advanceWork(state,work,routeTime,Date.now());work=result.work;
   if(result.done){if(result.error)notify(result.error);else{state=result.state;persist();notify({plant:completedCrop.name+" planted",water:"Watered · growth accelerated",harvest:"+"+completedCrop.yieldCount+" "+completedCrop.name.toLowerCase()+" in your basket"}[action])}can.visible=sickle.visible=false;updateCrops(Date.now());ui()}
  }
 }else if(chainWork?.submitted){
  // Visual route only. Wallet receipts are the sole authority for crop and stock changes.
  const w=chainWork;
  w.approachElapsed+=approachTime;w.elapsed+=routeTime;
  const working=w.approachElapsed>=w.route.approachDuration-.00001;
  const targets=working?fieldWorkTargets(plots[w.index],w.route,w.elapsed):[],tending=targets.length>0;
  const pose=farmWorkPose(tending?w.action:"idle",w.elapsed);
  if(speed>.015)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*16));
  elapsed+=dt*speed*3.2;
  const stride=Math.min(1,speed/2.4)*.58;
  for(let i=0;i<2;i++){
   const step=Math.sin(elapsed+i*Math.PI);
   legs[i].rotation.x=approach(legs[i].rotation.x,step*stride-(tending?pose.knee*.55:0),18,dt);
   knees[i].rotation.x=approach(knees[i].rotation.x,tending?pose.knee+Math.max(0,-step)*.13:0,18,dt);
  }
  body.rotation.x=approach(body.rotation.x,pose.lean,14,dt);
  body.position.y=approach(body.position.y,pose.lower+Math.abs(Math.sin(elapsed))*stride*.04,12,dt);
  arms[1].rotation.x=approach(arms[1].rotation.x,tending?pose.rightX:-Math.sin(elapsed)*stride,18,dt);
  arms[1].rotation.z=approach(arms[1].rotation.z,pose.rightZ,18,dt);
  arms[0].rotation.x=approach(arms[0].rotation.x,tending?pose.leftX:Math.sin(elapsed)*stride,18,dt);
  arms[0].rotation.z=approach(arms[0].rotation.z,pose.leftZ,18,dt);
  elbows[1].rotation.x=approach(elbows[1].rotation.x,pose.rightElbow,24,dt);
  elbows[0].rotation.x=approach(elbows[0].rotation.x,pose.leftElbow,24,dt);
  can.rotation.x=approach(can.rotation.x,pose.canX,18,dt);
  sickle.rotation.z=approach(sickle.rotation.z,pose.toolZ,18,dt);
  can.visible=w.action==="water"&&tending;sickle.visible=w.action==="harvest"&&tending;
  fertilizerPouch.visible=w.action==="fertilize"&&tending;seedPouch.visible=w.action==="plant"&&tending;medicineKit.visible=w.action==="treat"&&tending;can.visible=w.action==="water"&&tending;sprayerProp.visible=w.action==="spray"&&tending;
  const step=Math.floor(w.elapsed*(w.action==="water"?8:4));
  if(tending&&step>w.particleStep){
   w.particleStep=step;
   (w.action==="water"?spout:w.action==="spray"?sprayNozzle:tools).getWorldPosition(handPos);
   let n=0;for(const item of particles){if(item.m.visible)continue;if(n>=4)break;
    const crop=targets[n++%targets.length];
    if(w.action==="harvest"){item.from.set(crop.x,.43,crop.z);basket.getWorldPosition(item.to);item.to.y+=.30}
    else{item.from.copy(handPos);item.to.set(crop.x+(rand()-.5)*.12,.20,crop.z+(rand()-.5)*.12);}
    item.kind=w.action;item.age=0;item.life=w.action==="water"?.25+rand()*.13:.36+rand()*.18;
    item.m.material=mat(w.action==="water"?0x84d6f5:w.action==="harvest"?(CROPS[w.crop]?.color??0xe8c268):w.action==="fertilize"?0xe0c77c:w.action==="spray"?0x9ad8af:w.action==="treat"?0xe9dfc4:0xc49657);
    item.m.scale.set(w.action==="water"?.58:1,w.action==="water"?1.1:1,w.action==="water"?.58:1);item.m.position.copy(item.from);item.m.visible=true;
   }
  }
  if(w.elapsed>=w.duration-.00001){chainWork=null;vx=vz=0;can.visible=sickle.visible=fertilizerPouch.visible=seedPouch.visible=medicineKit.visible=sprayerProp.visible=false;target=nearest();updateCrops(Date.now());ui();}
 }else if(ranchWork){
  const w=ranchWork;w.t=Math.min(w.duration,w.t+dt);const pose=ranchWorkPose(w.action,w.t),trough=w.point.kind==="cow"?ranchTrough(w.point.slot,w.action):["feed","water"].includes(w.action)?henWorkTarget(w.point,w.action):null,service=w.point.type==="apiary"?beeWorkTarget(w.point.slot,w.action):w.point.type==="hen-litter"?{x:w.point.x,y:.09,z:w.point.z}:w.point.kind==="cow"?cowWorkTarget(w.point.slot,w.action):henWorkTarget(w.point,w.action),aim=trough??service??{x:w.point.x,z:w.point.z+(w.point.kind==="cow"?-1.5:1.4)},face=Math.atan2(aim.x-player.position.x,aim.z-player.position.z);
  ranchScene.apiary.setWork(w.point.type==="apiary"&&["beeCare","beeTreat","honey"].includes(w.action)?w.point.slot:-1,Math.min(1,w.t/.55,(w.duration-w.t)/.45));
  ranchScene.setMilking(w.action==="milk"?w.point.slot:-1,w.action==="milk"?Math.min(1,w.t/.65,(w.duration-w.t)/.4):0);
  body.rotation.y+=angleDelta(body.rotation.y,face)*(1-Math.exp(-dt*16));body.rotation.x=pose.lean;body.position.y=pose.lower;
  arms[0].rotation.set(pose.left,0,.10);arms[1].rotation.set(pose.right,0,-.10);for(let i=0;i<2;i++){elbows[i].rotation.x=pose.elbow;legs[i].rotation.x=-pose.knee*.52;knees[i].rotation.x=pose.knee;}
  // Explicitly hide farm implements; ranch feed is grass/forage in practice and grain on-chain.
  can.visible=sickle.visible=fertilizerPouch.visible=seedPouch.visible=axe.visible=false;
  const source=ranchProps.show(w.action,w.preview,w.point.kind,pose.tilt);milkPail.visible=pose.prop==="milk";medicineKit.visible=pose.prop==="medicine";
  const step=Math.floor(w.t*10);if(source&&trough&&w.t>.65&&w.t<w.duration-.35&&step>w.particleStep){w.particleStep=step;source.getWorldPosition(handPos);let n=0;for(const item of particles){if(item.m.visible)continue;if(n++>=3)break;item.kind=w.action==="water"?"water":"ranch-feed";item.from.copy(handPos);item.to.set(trough.x+(rand()-.5)*.35,trough.y,trough.z+(rand()-.5)*.24);item.age=0;item.life=.30+rand()*.15;item.m.material=mat(w.action==="water"?0x83c8e4:w.preview&&w.point.kind==="cow"?0x799b44:0xcaa34d);item.m.scale.set(w.action==="water"?.55:.62,w.action==="water"?1.2:.65,w.action==="water"?.55:1.7);item.m.position.copy(item.from);item.m.visible=true;}}
  if(w.action==="clean"&&source&&service&&w.t>.65&&w.t<w.duration-.35){const scoopStep=Math.floor(w.t*4);if(scoopStep>w.particleStep){w.particleStep=scoopStep;source.getWorldPosition(handPos);let n=0;for(const item of particles){if(item.m.visible)continue;if(n++>=2)break;item.kind="ranch-manure";const hen=w.point.type==="hen-litter";item.from.set(service.x+(rand()-.5)*(hen?.12:.65),hen?.09:.14,service.z+(rand()-.5)*(hen?.12:.42));if(hen&&w.t>1.45)ranchProps.manureDestination(handPos);item.to.copy(handPos);item.age=0;item.life=.38+rand()*.15;item.m.material=mat(0x795039);item.m.scale.set(hen?.48:.9,hen?.34:.55,hen?.46:.8);item.m.position.copy(item.from);item.m.visible=true;}}}
  if(["beeWater","beeFeed"].includes(w.action)&&source&&service&&w.t>.55&&w.t<w.duration-.35){const step=Math.floor(w.t*10);if(step>w.particleStep){w.particleStep=step;source.getWorldPosition(handPos);for(const item of particles){if(item.m.visible)continue;item.kind="water";item.from.copy(handPos);item.to.set(service.x+(rand()-.5)*.13,service.y,service.z+(rand()-.5)*.13);item.age=0;item.life=.35;item.m.material=mat(w.action==="beeWater"?0x83c8e4:0xd7ad58);item.m.scale.set(.5,.9,.5);item.m.position.copy(item.from);item.m.visible=true;break;}}}
  if(w.action==="smokeHive"&&source&&w.t>.45&&w.t<w.duration-.30){const smokeStep=Math.floor(w.t*8);if(smokeStep>w.particleStep){w.particleStep=smokeStep;source.getWorldPosition(handPos);for(const item of particles){if(item.m.visible)continue;item.kind="ranch-smoke";item.from.copy(handPos);item.to.set(service.x+(rand()-.5)*.4,service.y+.75,service.z+(rand()-.5)*.4);item.age=0;item.life=.65;item.m.material=mat(0xd7d7c8);item.m.scale.set(1.4,1.4,1.4);item.m.position.copy(item.from);item.m.visible=true;break;}}}
  canvas.dataset.ranchAction=w.action;if(w.t>=w.duration){if(w.steps.length>1){w.steps.shift();w.action=w.steps[0];w.t=0;w.duration=RANCH_ACTIONS[w.action].duration;w.particleStep=-1;notify(RANCH_ACTIONS[w.action].label+"…");}else{finishRanchWork(w);delete canvas.dataset.ranchAction;ui();}}
 }else if(natureWork){
  const w=natureWork;w.t=Math.min(w.duration,w.t+dt);const swing=Math.sin(w.t*10),face=Math.atan2(w.x-player.position.x,w.z-player.position.z);body.rotation.y+=angleDelta(body.rotation.y,face)*(1-Math.exp(-dt*14));
  body.rotation.x=approach(body.rotation.x,w.action==="collectEggs"?.56:w.action==="feedHens"?.22:w.action==="milk"?.52:w.action==="fillWater"?.48:w.action==="mow"?.34:.14,12,dt);arms[1].rotation.x=approach(arms[1].rotation.x,w.action==="milk"?-.58-.19*swing:w.action==="fillWater"?-.65-.35*Math.sin(w.t*Math.PI):-.85-.75*swing,18,dt);arms[1].rotation.z=approach(arms[1].rotation.z,w.action==="fillWater"?-.12:-.5-.4*swing,18,dt);can.visible=w.action==="fillWater";milkPail.visible=w.action==="milk";if(w.action==="milk"){body.position.y=approach(body.position.y,-.19,12,dt);arms[0].rotation.x=approach(arms[0].rotation.x,-.62+.18*swing,16,dt)}for(const leg of legs)leg.rotation.x=approach(leg.rotation.x,0,14,dt);sickle.visible=w.action==="mow";axe.visible=w.action==="chop";
  if(w.t>=w.duration){try{state=w.action==="feedHens"||w.action==="collectEggs"?poultryAction(state,w.action):w.action==="fillWater"?apply(state,"fillWater"):natureAction(state,w.action,w.i);persist();notify(w.action==="feedHens"?"Hens fed · eggs in 30 seconds":w.action==="collectEggs"?"+2 fresh eggs":w.action==="milk"?"+1 fresh milk":w.action==="fillWater"?"Watering can full · "+waterCapacity(state)+" uses":w.action==="mow"?"+2 grass for cattle":"+3 wood collected")}catch(e){notify(e.message)}natureWork=null;sickle.visible=axe.visible=can.visible=milkPail.visible=false;ui()}
 }else{
  if(speed>.08)body.rotation.y+=angleDelta(body.rotation.y,Math.atan2(next.x-oldX,next.z-oldZ))*(1-Math.exp(-dt*14));
  elapsed+=dt*speed*2.8;const stride=Math.min(1,speed/4.8)*.65;
  for(let i=0;i<2;i++){const swing=Math.sin(elapsed+i*Math.PI)*stride;legs[i].rotation.x=approach(legs[i].rotation.x,swing,18,dt);arms[i].rotation.x=approach(arms[i].rotation.x,-swing*.7,18,dt);arms[i].rotation.z=approach(arms[i].rotation.z,0,18,dt)}
  body.rotation.x=approach(body.rotation.x,0,14,dt);body.position.y=approach(body.position.y,Math.abs(Math.sin(elapsed))*stride*.075+(speed<.08?.012*Math.sin(performance.now()*.0022):0),12,dt);
 }
 if(seatScene){const a=seatScene,h=a.room;Object.assign(a,advanceSeat(a,dt));if(currentRoom!==h||a.done){seatScene=null;body.position.set(0,0,0);body.rotation.set(0,HOME_SEAT.yaw,0);for(const knee of knees)knee.rotation.x=0;clearInput();if(a.confirmed)notify("Well rested");ui();}else{const p=seatPose(a.amount);body.position.set((h.x+HOME_SEAT.x-player.position.x)*p.blend,(p.bodyY+.10-player.position.y)*p.blend,(h.z+HOME_SEAT.z-player.position.z)*p.blend);body.rotation.set(0,a.startYaw+angleDelta(a.startYaw,HOME_SEAT.yaw)*p.blend,0);for(const leg of legs)leg.rotation.set(p.hipX,0,0);for(const knee of knees)knee.rotation.x=p.kneeX;for(const arm of arms)arm.rotation.set(p.armX,0,0);}}else if(sleepScene){const h=sleepScene.room;if(sleepScene.settled&&sleepScene.confirmed)sleepScene.remaining=Math.max(0,sleepScene.remaining-dt);if(currentRoom!==h||(sleepScene.settled&&sleepScene.remaining<=0)){const confirmed=sleepScene.confirmed;sleepScene=null;body.position.set(0,0,0);body.rotation.set(0,0,0);clearInput();if(confirmed)notify("Well rested");ui();}else{body.position.set(h.x-1.8-player.position.x,.99-player.position.y,h.z-.65-player.position.z);body.rotation.set(-Math.PI/2,0,0);for(const limb of [...arms,...legs])limb.rotation.set(0,0,0);}}canvas.dataset.sleeping=String(!!sleepScene);canvas.dataset.sitting=String(!!seatScene&&seatScene.entering===1&&seatScene.leaving===0);
 const onBed=activeLayer("starter")&&plots.slice(0,state.plots.length).some(p=>Math.abs(next.x-p.x)<1.8&&Math.abs(next.z-p.z)<1.65);
 player.position.y=approach(player.position.y,currentRoom?.10:onBed?.18:0,12,dt);
 warehouse?.ranchRack?.update(ranchEquipment,carriedRanchId,activeWorkspace==="rancher"&&!ranchWork&&!homeBusy());
 updateCarriedModel?.(carriedFarmerTool(farmerEquipment,carriedFarmerId),activeWorkspace==="starter"&&!work&&!chainWork&&!natureWork&&!ranchWork&&!homeBusy());
 updateBasket();if(homeBusy()){basket.visible=false;straps.visible=false;}particleFrame(dt);updateNature(performance.now()/1000,Date.now(),dt);if(activeLayer("irrigation"))updatePond(performance.now()/1000);if(activeLayer("rancher")){if(fullMode)ranchScene.update(performance.now()/1000,player.position,camera.position);else updateHens(performance.now()/1000,Date.now());}for(let i=0;i<merchants.length;i++)merchants[i].rotation.z=Math.sin(performance.now()*.0013+i)*.012;
 const portrait=camera.aspect<.8,dist=(currentRoom?6.0:portrait?9.8:8.8)*camZoom,height=(currentRoom?6.8:portrait?7.6:6.2)*camZoom;
 const viewX=player.position.x+(seatScene?body.position.x:0),viewZ=player.position.z+(seatScene?body.position.z:0);
 desired.set(viewX+Math.sin(angle)*dist,height,viewZ+Math.cos(angle)*dist);
 for(const h of houses){
  const inside=h===currentRoom;
  // Cut away the roof and camera-facing walls indoors; outdoors remove occluding shell
  // only when a camera-to-player segment intersects the building below its roofline.
  const hit=cameraHit(h,player.position.x,player.position.z,camera.position.x,camera.position.z,camera.position.y)||cameraHit(h,player.position.x,player.position.z,desired.x,desired.z,desired.y);
  const occludes=!inside&&hit;
  h.roof.visible=!(inside||occludes);
  const rx=desired.x-h.x,rz=desired.z-h.z;
  for(const {side,m} of h.walls){
   const facing=side==="front"?rz>0:side==="back"?rz<0:side==="left"?rx<0:rx>0;
   m.visible=!((inside||occludes)&&facing);
  }
  h.lamp.visible=inside;
 }

 camera.position.lerp(desired,1-Math.exp(-dt*7));
 // Hide only crowns that obstruct the avatar from the current camera. Trunks and collision remain.
 for(const t of forest){const cut=woodTrees.findIndex(w=>w.g===t.g);const grown=cut<0||treeGrowth(state.nature.treeCut[cut],Date.now())>.12;t.crown.visible=grown&&!treeOccludes(player.position.x,player.position.z,camera.position.x,camera.position.z,t.g.position.x,t.g.position.z)}
 focus.x=approach(focus.x,viewX-Math.sin(angle)*1.0,10,dt);focus.z=approach(focus.z,viewZ-Math.cos(angle)*1.0,10,dt);camera.lookAt(focus);
 target=nearest();ring.visible=!!target&&!work&&!natureWork&&(!networkMode||!!available());if(target){ring.position.set(target.x,target.type==="door"?.13:target.type==="plot"?.24:.13,target.z);ring.scale.setScalar((target.type==="expand"?1.35:1)*(1+.035*Math.sin(performance.now()*.004)))}
 const now=Date.now();
 if(now-lastUI>100){lastUI=now;updateLandGuide();farmMap?.update();
 updateCrops(now);ui()}
 farmWeather?.update({enabled:activeWorkspace==="starter",indoors:!!currentRoom,player:player.position,dt,now:Date.now()});
 estatePresence?.tick(performance.now(),dt);meadowWind(performance.now()/1000);atmosphere.update(camera,performance.now()/1000);renderer.render(scene,camera);renderBudget.rendered(performance.now());
}
if(worldMode){
 buildArea="shared";
 const arch=group(VILLAGE_PORTAL.x,VILLAGE_PORTAL.z);
 renderer.domElement.dataset.villageGateZ=String(VILLAGE_PORTAL.z);
 renderer.domElement.dataset.farmShops=SHOPS.map(s=>s.id).join(",");
 box(arch,-1.1,1,0,.3,2,.5,0x76583b);box(arch,1.1,1,0,.3,2,.5,0x76583b);box(arch,0,2.1,0,2.5,.35,.65,fullMode?0x90683f:0x557647);
 for(const side of [-1,1]){box(arch,side*1.1,.3,0,.48,.55,.65,0xb8a284);box(arch,side*1.1,2.15,0,.45,.16,.72,0xd2b27c);box(arch,side*.9,1.68,.29,.14,.24,.13,0xe5bd6e);}
 const canopy=box(arch,0,2.37,0,2.85,.16,1.0,fullMode?0x795231:0x456a4a);box(arch,0,2.50,0,2.45,.13,.62,fullMode?0xb18a58:0x71945d);
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;const ctx=canvas.getContext("2d");ctx.fillStyle=fullMode?"#795a38":"#f8f0db";ctx.fillRect(0,0,512,128);if(fullMode){ctx.strokeStyle="#ead7ae";ctx.lineWidth=5;ctx.strokeRect(9,9,494,110);}ctx.font="bold 48px system-ui";ctx.textAlign="center";ctx.fillStyle=fullMode?"#fff0d5":"#304e39";ctx.fillText(fullMode?"Village Gate":"Public Village",256,80);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const label=new T.Sprite(new T.SpriteMaterial({map:texture}));label.position.y=2.8;label.scale.set(3.3,.82,1);arch.add(label);
}
const ranchScene=fullMode?buildRanchScene(T,(()=>{buildArea="rancher";const root=group(0,0);buildArea="shared";return root;})(),{expanded:v013Mode}):null;
async function refreshRanchAnimals(profile,scope){
 const request=++ranchRead;if(!ranchScene)return;ranchScene.setAnimals(null,ranchPreview);
 if(ranchPreview||activeWorkspace!=="rancher"||!scope||!ownedWorkspaces(profile).some(w=>w.id==="rancher"))return;
 const current=()=>request===ranchRead&&activeWorkspace==="rancher"&&!ranchPreview&&chainWorld?.state().scope?.account===scope.account&&chainWorld?.state().scope?.realm===scope.realm;
 try{const [portfolio,estate]=await Promise.all([readNftPortfolio(scope.account,{realm:scope.realm}),v013Mode?readRanchEstate(scope.account,undefined,scope.realm).catch(()=>null):null]);if(!current())return;ranchScene.setAnimals(portfolio,false,estate);
  if(v012Mode)await Promise.allSettled(["cow","hen","apiary"].map(async kind=>{const data=await readLiveRanch(scope,kind,undefined,portfolio);if(current())ranchScene.setLiveCare(kind,data);}));
 }catch{/* Unknown ownership remains empty; the barn shows the read error. */}
}
// Detach inactive worksite roots from the rendered scene rather than teleporting
// through a combined map. Shared terrain, home, storage and travel stay mounted.
function switchWorkspace(id,profile,announce=true,preview=false){
 const w=professionWorkspaces.find(v=>v.id===id);
 if(!w||(id!=="starter"&&!ownedWorkspaces(profile).some(v=>v.id===id)&&!(preview&&id==="rancher"&&profile?.snapshot?.claimed)))return false;
 ranchPreview=preview&&id==="rancher"&&!ownedWorkspaces(profile).some(v=>v.id==="rancher");activeWorkspace=id;if(v012Mode&&buildMode){buildMode=null;setText("build-toggle","Fences");$("build-toggle").setAttribute("aria-pressed","false");refreshBuild();}
 for(const [layer,root] of layerRoots){if(activeLayer(layer))scene.add(root);else scene.remove(root);}
 syncRoadGeometry(profile);
 clearInput();vx=vz=0;clearRanchWork();cancelChainWork();
 player.position.set(w.x,0,w.z);currentRoom=null;target=null;ring.visible=false;
 camera.position.set(w.x,7.6,w.z+9.8);focus.set(w.x,1,w.z);yaw=angle=0;
 canvas.dataset.workspace=id;document.body.dataset.workspace=id;if(v012Mode)syncFarmerWarehouse(profile,chainWorld?.state().scope);
 updateCrops(Date.now());void refreshRanchAnimals(profile,chainWorld?.state().scope);if(announce)notify(w.label);return true;
}
function syncWorkspace(profile,scope){
 if(!fullMode)return;
 const key=profile?.snapshot?.claimed&&profile.business?profile.business.primary+"|"+profile.business.secondary:null;
 if(key===null||!scope)return;
 const storageKey=workspaceStorageKey(scope),scopeChanged=storageKey!==workspaceScopeKey;
 if(scopeChanged||key!==workspaceRoleKey){const oldPrimary=scopeChanged?undefined:workspaceRoleKey?.split("|")[0];workspaceScopeKey=storageKey;workspaceRoleKey=key;const requested=requestedRanch,starter=requestedStarter;requestedRanch=requestedStarter=false;const {next,preview}=resolveWorkspaceEntry(profile,{requestedRanch:requested,requestedStarter:starter,v012:v012Mode,scopeChanged,saved:scopeChanged?savedWorkspace(storageKey):null,current:activeWorkspace});if(next!==activeWorkspace||preview!==ranchPreview)switchWorkspace(next,profile,false,preview);if(preview)notify("Ranch preview · sample health and animals. Choose Rancher to unlock production.");if(preview)saveWorkspace(storageKey,"starter");else saveWorkspace(storageKey,next);if(oldPrimary!==undefined&&oldPrimary!==profile.business.primary&&profile.business.primary)notify(profile.business.primary==="Farmer"?"Farmer unlocked! Your commercial crops are on this farm.":profile.business.primary+" unlocked! "+(["Chef","Craftsman"].includes(profile.business.primary)?"Walk to Village Gate for your town workplace.":"Visit Work areas when ready."));}
}
if(fullMode){
 for(const node of [...scene.children]){const layer=node.userData.workspaceLayer;if(!layer||layer==="shared")continue;let root=layerRoots.get(layer);if(!root){root=new T.Group();root.name="workspace:"+layer;layerRoots.set(layer,root);}root.add(node);}
 switchWorkspace("starter",null,false);
}
let collapsibleHud=null;
if(networkMode){$("chain-mode-label").textContent=worldMode?worldLabel:"Onyx Valley";$("world-actions-link").hidden=!worldMode;if(v012Mode)$("world-actions-link").href=releaseHome(release);$("chain-world-panel").hidden=false;chainWorld=createWorldFarm({initialSession:entrySession(),onUpdate:s=>{sceneCosmetics.sync(s.scope,s.profile?.height,!!s.profile&&!s.pending&&!s.busy);if(chainWork&&s.lastError)cancelChainWork();const p=(fullMode&&s.pending?s.displayProfile:s.profile)??(fullMode?s.displayProfile:null);state=projectFarm(p?.snapshot??s.snapshot,p?.business);if(fullMode)syncUnifiedFields(p,s.scope);refreshBuild();if(v012Mode)syncFarmerWarehouse(p,s.scope);target=nearest();if(fullMode&&s.profile&&!s.pending&&!s.busy)syncWorkspace(s.profile,s.scope);if(worldMode){const n=p?.needs;$("world-needs").hidden=!n;if(n)setText("world-needs","Energy "+n.energy+" · Food "+n.satiety+" · Water "+n.hydration);}updateCrops(Date.now());ui()},onMessage:notify});if(worldMode){$("world-open-panel").hidden=false;worldPanel=mountWorldPanel({controller:chainWorld,onOpen:()=>{clearInput();vx=vz=0;},onExpand:visitLandMarket,onVillageGuide:villageDirections,canUseHome,onHomeRest:restAtSeat,canUseWarehouse:nearStorage,getWarehouseRole:()=>v012Mode&&activeWorkspace==="rancher"?"Rancher":null,getFarmerEquipment:()=>!v012Mode?null:activeWorkspace==="starter"?{role:"Farmer",tools:farmerEquipment,carriedId:carriedFarmerId,onCarry:selectFarmerCarry}:activeWorkspace==="rancher"?{role:"Rancher",tools:ranchEquipment,carriedId:carriedRanchId,onCarry:selectRanchCarry}:null,getFieldView:()=>fieldView});}chainWorld.render();}
if(fullMode){installFarmShortcuts(document,()=>{
 const s=chainWorld?.state();
 if(s?.snapshot?.claimed&&!s.busy&&!s.pending&&!chainWork)worldPanel?.open("inventory","Bag");
 else notify("Your bag is being checked.");
});collapsibleHud=installCollapsibleHud(document);if(v012Mode){const picker=$("commercial-seed");for(const id of extraLandCrops){const o=document.createElement("option");o.value=id;o.textContent=fieldCropName(id);picker.append(o);}const build=$("build-toggle");build.hidden=true;build.textContent="Fences";const menu=document.querySelector("#farm-top-navigation>.mode");const land=document.createElement("button");land.id="farmland-menu";land.type="button";land.textContent="Farmland";land.hidden=true;land.onclick=()=>visitLandMarket(true);menu.append(land,build);}collapsibleHud.setExpanded(true);farmMap=mountFarmMap(document,()=>({workspace:activeWorkspace,roads:ROADS,houses,plots:currentFarmPlots(chainWorld.state().profile)??FIELD_SLOTS,owned:currentFarmPlots(chainWorld.state().profile)?.length??Math.min(state.plots.length,FIELD_SLOTS.length),activePlots:currentFarmPlots(chainWorld.state().profile),portal:VILLAGE_PORTAL,player:player.position}));const workspaces=$("workspace-dialog"),list=$("workspace-list");$("workspace-open").onclick=()=>{const s=chainWorld.state();if(!s.snapshot?.claimed||!s.profile?.business||s.busy||s.pending)return;const areas=ownedWorkspaces(s.profile);if(areas.length<2)return;clearInput();list.replaceChildren();for(const w of areas){const button=document.createElement("button");button.type="button";button.dataset.workspace=w.id;const label=document.createElement("strong"),detail=document.createElement("small");label.textContent=w.label+(w.id===activeWorkspace?" · Here":"");detail.textContent=w.detail;button.setAttribute("aria-current",w.id===activeWorkspace?"location":"false");button.append(label,detail);button.onclick=()=>{const now=chainWorld.state();if(now.busy||now.pending||!ownedWorkspaces(now.profile).some(v=>v.id===w.id))return;if(switchWorkspace(w.id,now.profile)){saveWorkspace(workspaceStorageKey(now.scope),w.id);workspaces.close();ui();}};list.append(button);}workspaces.showModal();};$("workspace-close").onclick=()=>workspaces.close();$("commercial-fertilize").onclick=()=>submitFieldAction("Fertilize");$("field-refill").onclick=()=>submitFieldAction("Refill");$("commercial-seed").onchange=()=>ui();
const fieldSeedDialog=$("field-seed-dialog");
$("field-seed-close").onclick=()=>fieldSeedDialog.close();
$("field-seed-trigger").onclick=()=>{
 if(available()!=="field"||fieldView.beds[target.i]?.kind!=="empty")return;
 clearInput();vx=vz=0;const picker=$("commercial-seed"),list=$("field-seed-list");list.replaceChildren();
 for(const option of picker.options){
  if(option.disabled)continue;
  const button=document.createElement("button");button.type="button";button.dataset.fieldSeed=option.value;
  const icon=document.createElement("img"),copy=document.createElement("span"),name=document.createElement("strong"),stock=document.createElement("small");
  icon.src=fieldItemArt(option.value);icon.alt="";name.textContent=fieldCropName(option.value);stock.textContent=fieldSeedCount(chainWorld.state(),option.value)+" seeds";copy.append(name,stock);button.append(icon,copy);button.setAttribute("aria-pressed",String(option.value===picker.value));
  button.onclick=()=>{if(available()==="field"&&fieldView.beds[target.i]?.kind==="empty"&&!option.disabled)picker.value=option.value;fieldSeedDialog.close();ui();};list.append(button);
 }
 if(list.children.length)fieldSeedDialog.showModal();
};const recoveryDialog=$("full-recovery-dialog"),confirmation=$("full-recovery-confirm"),review=$("full-recovery-submit");$("full-recovery-close").onclick=()=>recoveryDialog.close();$("full-recovery-sync").onclick=async()=>{const b=$("full-recovery-sync");b.disabled=true;try{await chainWorld.refreshPendingView();$("full-recovery-status").textContent=chainWorld.state().lastError||"Farm view refreshed. Wallet review is still required before another transaction.";}finally{b.disabled=false;}};confirmation.onchange=()=>{review.disabled=!confirmation.checked||chainWorld.state().busy;};review.onclick=async()=>{if(!confirmation.checked||chainWorld.state().busy)return;review.disabled=true;confirmation.disabled=true;$("full-recovery-close").disabled=true;$("full-recovery-status").textContent="Refreshing verified chain state…";try{await chainWorld.reviewUnknown(true);if(!chainWorld.state().pending){recoveryDialog.close();if(chainWorld.state().lastError)notify(chainWorld.state().lastError);}else{$("full-recovery-status").textContent="Request remains unresolved. Use advanced recovery tools.";}}finally{confirmation.disabled=false;$("full-recovery-close").disabled=false;review.disabled=!confirmation.checked;}};recoveryDialog.addEventListener("cancel",e=>{if(chainWorld.state().busy)e.preventDefault();});$("full-hud-action").onclick=()=>{const s=chainWorld?.state();if(!s||s.busy||!s.scope||chainWork||homeBusy())return;$("chain-world-panel").open=false;if(s.pending?.state==="request"){clearInput();vx=vz=0;$("full-recovery-confirm").checked=false;$("full-recovery-submit").disabled=true;$("full-recovery-status").textContent=s.lastError||"";$("full-recovery-dialog").showModal();return;}if(s.pending){$("chain-check").click();return;}if(s.snapshot?.claimed===false){$("chain-claim").click();return;}if(s.snapshot?.claimed){$("world-open-panel").click();return;}$("chain-refresh").click();};$("chain-review-link").href="./world-play.html?realm=full";$("world-actions-link").href="./world-play.html?realm=full";$("farm-scope-note").textContent="Manage your wallet and refresh your farm.";}
$("chain-switch").href="./";$("chain-switch").textContent="Main menu";
if(!fullMode){if(worldMode&&requestedRanch){const p=BARN_APPROACHES.find(p=>p.kind==="cow");player.position.set(p.x,0,p.z);camera.position.set(p.x,7.6,p.z+9.8);}else camera.position.set(0,7.6,14.8);}frame();
