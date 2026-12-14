import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {createSceneMeshes} from "../../../app/world/scene-meshes.mjs";
import {surfaceTexture,makeRoadGeometry} from "../../../app/world/farm-terrain.mjs";
import {farmRoads} from "../../../app/world/layout.mjs";
import {rect} from "../../../app/world/rooms.mjs";
import {createVillageSession} from "../../../app/chain/village-session.mjs";
import {createVillageSession as publicSession} from "../../../app/village/village-trade.mjs";
import {productionActions,journalFieldRows} from "../../../app/player/journal-model.mjs";
import {productionActions as publicActions,journalFieldRows as publicRows} from "../../../app/player/world-profile-panel.mjs";
import {sessionFeedback} from "../../../app/ui/wallet-feedback.mjs";

test("scene primitive factories cache materials within each scene, not globally",()=>{
 const a=createSceneMeshes(T),b=createSceneMeshes(T),root=new T.Group();
 const box=a.box(root,1,2,3,2,2,2,0xff0000);
 assert.deepEqual(box.position.toArray(),[1,2,3]);
 assert.equal(root.children[0],box);
 assert.equal(box.castShadow,true);
 assert.equal(box.receiveShadow,true);
 assert.equal(box.material,a.mat(0xff0000));
 assert.notEqual(box.material,b.mat(0xff0000));
});

test("terrain textures remain deterministic and road geometry contains valid attributes",()=>{
 const renderer={capabilities:{getMaxAnisotropy:()=>16}};
 const a=surfaceTexture(T,renderer,"soil"),b=surfaceTexture(T,renderer,"soil");
 assert.deepEqual(a.image.data,b.image.data);
 assert.equal(a.image.width,256);
 assert.equal(a.anisotropy,4);
 assert.equal(a.wrapS,T.RepeatWrapping);
 const road=makeRoadGeometry(T,farmRoads(true));
 assert.ok(road.index.count>0);
 assert.equal(road.attributes.position.count,road.attributes.uv.count);
 assert.equal(road.attributes.normal.count,road.attributes.position.count);
 a.dispose();b.dispose();road.dispose();
});

test("village movement respects its estate boundary and cannot cross a wall",()=>{
 const edge=moveVillage(0,0,5,0,[],2);
 assert.equal(edge.x,2);
 const wall=moveVillage(0,0,3,0,[rect(1,0,.2,3)],5);
 assert.ok(wall.x<.9);
 assert.equal(wall.z,0);
});

test("extracted modules preserve the public function identities and pending-request copy",()=>{
 assert.equal(publicSession,createVillageSession);
 assert.equal(publicActions,productionActions);
 assert.equal(publicRows,journalFieldRows);
 assert.match(sessionFeedback(new Error("unknown approval")),/Do not resend an unresolved request/);
});

import {createCropMeshes} from "../../../app/professions/farmer/crop-meshes.mjs";
import {renderVillageMinimap} from "../../../app/village/village-minimap.mjs";
import {professionScene} from "../../../app/world/profession-estates.mjs";
import {createJournalInventory} from "../../../app/player/journal-inventory.mjs";

test("crop renderer creates bounded instanced meshes and renders mature corn",()=>{
 const dummy=new T.Object3D(),root=new T.Group();
 const renderer=createCropMeshes(T,(obj,i,x,y,z,sx,sy,sz,rx,ry,rz)=>{
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);
 });
 const parts=renderer.vegetableMeshes(root);
 assert.equal(root.children.length,5);
 renderer.vegetablePlant(parts,"corn",0,0,1,0);
 assert.ok(parts.stem.count>0);
 assert.equal(parts.cob.count,2);
 for(let i=0;i<150;i++)renderer.vegetablePlant(parts,"corn",0,0,1,i);
 for(const mesh of Object.values(parts))assert.ok(mesh.count<=112);
});

function mockDocument(){
 const elements=new Map();
 const node=()=>({children:[],attrs:{},dataset:{},style:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=String(v);},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}});
 return {getElementById(id){if(!elements.has(id))elements.set(id,node());return elements.get(id);},createElement:node,createElementNS:node};
}
test("village minimap renders the canonical station set and the actual fountain",()=>{
 const doc=mockDocument(),layout=professionScene(true,false,null);
 renderVillageMinimap({doc,layout,estate:null,edge:layout.edge,worldScale:2.4});
 const stations=doc.getElementById("map-stations").children;
 assert.equal(stations.length,layout.map.length);
 assert.ok(stations.some(s=>s.attrs["data-map-station"]==="ranks"));
 assert.ok(doc.getElementById("map-fountain").attrs.r>0);
 assert.equal(doc.getElementById("map-station-labels").children.length,layout.map.length);
});
test("journal needs render actual values and keep unavailable inventory explicit",()=>{
 const doc=mockDocument(),journal=createJournalInventory(doc);
 journal.renderItems(null,null,false);
 assert.equal(doc.getElementById("world-profile-inventory").textContent,"Inventory unavailable");
 journal.renderNeeds({energy:60,satiety:40,hydration:80,happiness:90});
 const rows=doc.getElementById("world-profile-needs").children;
 assert.deepEqual(rows.map(r=>r.dataset.need),["energy","satiety","hydration","happiness"]);
 assert.deepEqual(rows.map(r=>r.children[2].value),[60,40,80,90]);
});

import {buildPondScene} from "../../../app/world/pond-scene.mjs";
import {buildFarmCottage} from "../../../app/world/farm-cottage.mjs";
import {createFarmShopScene} from "../../../app/market/farm-shop-scene.mjs";
import {POND,REFILL} from "../../../app/world/pond.mjs";
import {SHOPS} from "../../../app/world/layout.mjs";

function sceneFixture(){
 const scene=new T.Scene(),meshes=createSceneMeshes(T);
 const group=(x,z)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);return g;};
 return {T,scene,group,...meshes};
}
test("pond scene retains bank coordinates and advances animation",()=>{
 const ctx=sceneFixture(),p=buildPondScene({...ctx,rand:()=>.5});
 assert.deepEqual(p.pond.position.toArray(),[POND.x,0,POND.z]);
 assert.deepEqual(p.landing.position.toArray(),[REFILL.x,0,REFILL.z]);
 assert.equal(p.landing.children.length,5);
 p.updatePond(1);
 assert.ok(p.pond.children.length>10);
});
test("farm cottage preserves a real door, furniture and collision data",()=>{
 const ctx=sceneFixture(),room=buildFarmCottage({...ctx,v012Mode:false},4,7,"Home",false);
 assert.equal(room.x,4);assert.equal(room.z,7);
 assert.equal(room.name,"Home");assert.equal(room.warehouse,false);
 assert.ok(room.colliders.length>4);
 assert.ok(room.hinge.isGroup);assert.ok(room.furniture.children.length>0);
 assert.equal(room.foundation.children.length,10);
 for(const m of room.foundation.children){const p=m.geometry.parameters;assert.ok(m.position.y+p.height/2<=.620001);}
 for(const {m} of room.walls.filter(w=>w.m.name==="upper-wall")){assert.ok(m.position.y-m.geometry.parameters.height/2>=.619999,"Foundation and upper wall never overlap");}
 assert.equal(room.lamp.visible,false);
});
test("farm shop scene keeps merchant ownership local to its builder",()=>{
 const a=sceneFixture(),b=sceneFixture();
 const first=createFarmShopScene({...a,networkMode:false,fullMode:false}),second=createFarmShopScene({...b,networkMode:false,fullMode:false});
 assert.notEqual(first.merchants,second.merchants);
 assert.deepEqual(first.merchants,[]);
 assert.equal(typeof first.createShop,"function");
 assert.equal(typeof first.createToolShed,"function");
 assert.equal(typeof first.createVillageShop,"function");
});

test("warehouse and all farm shop variants construct without wallet access",()=>{
 const oldDocument=globalThis.document;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 try{
  const ctx=sceneFixture(),eggModel=(node,x,y,z)=>ctx.ball(node,x,y,z,.1,0xffffff),milkJug=node=>ctx.box(node,0,.2,0,.2,.4,.2,0xffffff);
  const room=buildFarmCottage({...ctx,eggModel,milkJug,v012Mode:false},4,7,"Warehouse",true);
  assert.equal(room.warehouse,true);
  assert.equal(room.stored.wheat.length,6);
  assert.equal(room.stored.eggs.length,4);
  assert.ok(room.storagePoint);
  const shops=createFarmShopScene({...ctx,eggModel,networkMode:false,fullMode:false});
  for(const shop of SHOPS){
   if(shop.id==="tools")shops.createToolShed(shop);
   else if(shop.id==="poultry"||shop.id==="cafe")shops.createVillageShop(shop);
   else shops.createShop(shop);
  }
  assert.equal(shops.merchants.length,SHOPS.length);
 }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

import {buildFarmAvatarRig} from "../../../app/player/farm-avatar-rig.mjs";
import {buildFarmWorkProps,buildFarmAxe} from "../../../app/player/farm-work-props.mjs";
import {updateFarmWalk} from "../../../app/player/farm-walk-motion.mjs";
import {updateFarmCamera} from "../../../app/world/farm-camera.mjs";
import {avatarStyle} from "../../../app/player/player-avatar.mjs";

test("male and female farm rigs share joints and retain cosmetic attachment slots",()=>{
 for(const gender of ["male","female"]){
  const ctx=sceneFixture(),player=ctx.group(0,5);
  const rig=buildFarmAvatarRig({...ctx,player,avatar:avatarStyle(gender)});
  assert.equal(rig.body.parent,player);
  for(const key of ["legs","arms","knees","elbows"])assert.equal(rig[key].length,2);
  assert.equal(rig.knees[0].parent,rig.legs[0]);
  assert.equal(rig.elbows[1].parent,rig.arms[1]);
  assert.ok(rig.cosmeticParts.top.length>0);
  assert.ok(rig.cosmeticParts.hair.length>0);
 }
});

test("work props attach to the correct hand and start hidden",()=>{
 const ctx=sceneFixture(),rig=buildFarmAvatarRig({...ctx,player:ctx.group(0,5),avatar:avatarStyle("male")});
 const props=buildFarmWorkProps({...ctx,elbows:rig.elbows});
 const axe=buildFarmAxe({...ctx,tools:props.tools});
 assert.equal(props.tools.parent,rig.elbows[1]);
 assert.equal(props.seedPouch.parent,rig.elbows[0]);
 assert.equal(props.spout.parent,props.can);
 assert.equal(props.sprayNozzle.parent,props.sprayerProp);
 for(const node of [props.can,props.sickle,props.seedPouch,props.fertilizerPouch,props.sprayerProp,props.milkPail,props.medicineKit,axe])assert.equal(node.visible,false);
});

test("walking motion advances stride and turns toward the movement vector",()=>{
 const ctx=sceneFixture(),rig=buildFarmAvatarRig({...ctx,player:ctx.group(0,0),avatar:avatarStyle("male")});
 const elapsed=updateFarmWalk({...rig,speed:4.8,next:{x:1,z:0},oldX:0,oldZ:0,elapsed:0,dt:.05});
 assert.ok(elapsed>0);
 assert.ok(rig.body.rotation.y>0);
 assert.ok(rig.legs[0].rotation.x>0);
 assert.ok(rig.arms[0].rotation.x<0);
});

test("follow camera preserves portrait framing and smoothly fades the interior shell",()=>{
 const ctx=sceneFixture(),player=ctx.group(0,0),body=new T.Group(),camera=new T.PerspectiveCamera(54,.6,.1,145);
 const room=buildFarmCottage({...ctx,v012Mode:false},0,0,"Home",false);
 const desired=new T.Vector3(),focus=new T.Vector3(0,1,0);
 const base={camera,player,body,seatScene:null,camZoom:1,angle:0,desired,focus,houses:[room],forest:[],woodTrees:[],state:{nature:{treeCut:[]}},dt:.05};
 updateFarmCamera({...base,currentRoom:null});
 assert.deepEqual(desired.toArray(),[0,7.6,9.8]);
 updateFarmCamera({...base,currentRoom:room});
 assert.deepEqual(desired.toArray(),[0,6.8,6]);
 assert.equal(room.roof.visible,true);
 assert.equal(room.lamp.visible,true);
 const roofMaterials=[];room.roof.traverse(m=>{if(m.isMesh)roofMaterials.push(m.material);});
 assert.ok(roofMaterials.every(m=>m.transparent&&m.opacity<1&&m.opacity>0));
 assert.ok(room.walls.filter(w=>w.side==="front").every(w=>w.m.visible&&w.m.material.opacity<1&&w.m.material.opacity>0));
 updateFarmCamera({...base,currentRoom:room,dt:1});assert.ok(room.walls.filter(w=>w.side==="front").every(w=>!w.m.visible));assert.ok(room.foundationSides.filter(w=>w.side==="front").every(w=>!w.m.visible));assert.ok(room.furniture.children.every(m=>m.visible));
 player.position.set(20,0,20);camera.position.set(20,7.6,29.8);
 updateFarmCamera({...base,currentRoom:null,dt:1});
 assert.equal(room.lamp.visible,false);
 assert.ok(room.walls.filter(w=>w.side==="front").every(w=>w.m.visible&&w.m.material.opacity===1));
});

import {renderFarmlandPanel} from "../../../app/professions/farmer/farmland-panel.mjs";
import {renderSampleCow} from "../../../app/professions/rancher/ranch-preview-panel.mjs";
import {renderChefPantry} from "../../../app/professions/chef/pantry-panel.mjs";
import {renderWorkshopPickup,renderWorkshopCatalogue} from "../../../app/professions/craftsman/workshop-output-panel.mjs";
import {renderCafePanel} from "../../../app/professions/chef/cafe-panel.mjs";
import {renderWorkshopPanel} from "../../../app/professions/craftsman/workshop-panel.mjs";

test("farmland ownership panel fails closed without a verified profile",()=>{
 const doc=mockDocument(),$=id=>doc.getElementById(id);
 renderFarmlandPanel({$,setText:(id,value)=>{$(id).textContent=value;},s:null,landInfoIndex:0,landInfoRefreshing:false,landOverview:false,v012Mode:true,v013Mode:true});
 assert.equal($("land-info-price").textContent,"Ownership unavailable");
 assert.equal($("land-info-find").hidden,true);
 assert.equal($("land-info-route").hidden,true);
});

test("ranch practice panel keeps care preview-only and disables unavailable milk",()=>{
 const doc=mockDocument(),root=doc.createElement("div"),calls=[];root.ownerDocument=doc;
 let closed=false;
 renderSampleCow({root,point:{slot:0,zone:"rear"},ranchScene:{status:()=>({state:"idle",hunger:100,thirst:100,sick:false,milkReady:false,manureReady:true})},startRanchWork:(...a)=>{calls.push(a);return true;},barnDialog:{close(){closed=true;}}});
 const [milk,clean]=root.children[0].children[2].children;
 assert.equal(milk.disabled,true);assert.equal(clean.disabled,false);
 clean.onclick();
 assert.equal(calls[0][0],"clean");
 assert.deepEqual(calls[0][2],{preview:true});
 assert.equal(closed,true);
});

test("Chef pantry keeps room and wallet gates for its recovery action",()=>{
 const calls=[],buttons=[],tiles=[],section={append(){}};
 let inside=false;
 const button=(label,onclick,disabled)=>{const b={label,onclick,disabled,classList:{add(){}}};buttons.push(b);return b;};
 renderChefPantry({tab:"food",inv:{bread:2},heading(){},line(){},tile:(...v)=>tiles.push(v),button,isAtRoom:()=>inside,room:"well",submit:c=>calls.push(c),locked:false,choices:tiles,showChoice(){},section});
 assert.ok(tiles.some(t=>t[0]==="bread"));
 const fallback=buttons.at(-1);fallback.onclick();assert.equal(calls.length,0);
 inside=true;fallback.onclick();assert.deepEqual(calls,[{action:"Recover",args:["basicMeal"]}]);
});

test("workshop pickup rechecks the physical station before submitting",()=>{
 const calls=[],choices=[];let station="tools";
 renderWorkshopPickup({jobs:[{item:"parts",ready:10}],tile:(...a)=>choices.push(a),now:20,button:(label,onclick,disabled)=>({label,onclick,disabled}),atStation:()=>station,isAtRoom:()=>true,room:"workshop",submit:c=>calls.push(c),role:"Craftsman",d:{},locked:false,isNFT:()=>false,b:{used:0,capacity:20},choices,line(){},showChoice(){}});
 assert.equal(choices[0][2].disabled,false);
 choices[0][2].onclick();assert.equal(calls.length,0);
 station="pickup";choices[0][2].onclick();assert.deepEqual(calls,[{action:"FinishCraft",args:[0]}]);
 const catalogue=[];renderWorkshopCatalogue({heading(){},tile:(...a)=>catalogue.push(a),inv:{},isNFT:()=>false});
 assert.ok(catalogue.length>0);assert.ok(catalogue.every(c=>c[2]===null));
});

test("earlier-world profession storage panels retain physical access checks",()=>{
 const doc=mockDocument(),body=doc.createElement("div"),views=[];
 const section=()=>doc.createElement("section"),common={doc,body,d:{},inv:{},full:true,locked:false,isAtRoom:()=>true,submit(){},section,line(){},button(){},render(){},renderWarehouse:(view,data,options)=>views.push(options),itemName:x=>x,chefNav(){},chefTile(){}};
 renderCafePanel({...common,selected:{id:"well"},state:{cafeTab:"stock"},stock:()=>0});
 let station="tools";
 renderWorkshopPanel({...common,selected:{id:"workshop"},state:{workshopTab:"stock",workshopStation:"tools"},atWorkshopStation:()=>station});
 assert.equal(views.length,2);assert.equal(views[0].canAct(),true);assert.equal(views[1].canAct(),false);
 station="materials";assert.equal(views[1].canAct(),true);
});

import {createVillageMarketPanel,marketTabs as extractedTabs} from "../../../app/market/village-market-panel.mjs";
import {marketTabs as publicTabs,stationCommands as publicCommands} from "../../../app/village/village-trade.mjs";
import {stationCommands} from "../../../app/market/station-commands.mjs";
import {renderLandShopPanel} from "../../../app/market/land-shop-panel.mjs";
import {renderLivestockShopPanel} from "../../../app/market/livestock-shop-panel.mjs";
import {renderHomePanel} from "../../../app/player/home-panel.mjs";
import {renderLegacyTradePanel} from "../fixtures/retired-frontend/market/legacy-trade-panel.mjs";

function panelFixture(){
 const doc=mockDocument(),body=doc.createElement("div"),buttons=[],calls=[];
 const section=title=>{const el=doc.createElement("section");el.textContent=title;body.append(el);return el;};
 const line=(parent,text)=>{const el=doc.createElement("p");el.textContent=text;parent.append(el);};
 const button=(title,fn,disabled=false)=>{const el=doc.createElement("button");el.textContent=title;el.onclick=fn;el.disabled=disabled;buttons.push(el);return el;};
 return {doc,body,buttons,calls,section,line,button,submit:c=>calls.push(c),task:fn=>fn()};
}
test("market panel retains its public API and local selection state",()=>{
 const f=panelFixture(),selected={id:"market"};
 const panel=createVillageMarketPanel({...f,session:{},render(){},itemName:x=>x,stock:()=>0,artFor:()=>f.doc.createElement("img"),v012:true,getSelected:()=>selected,isWorking:()=>false});
 const s={data:{business:{used:0,capacity:10},npcQuota:null},scope:{realm:"old",account:"account"}},inv={coins:100,locked:0};
 panel.renderMarket(s,inv,true);
 assert.equal(f.body.children[0].children[0].attrs["aria-pressed"],"true");
 const sell=f.body.children[0].children.find(b=>b.dataset.marketTab==="sell");
 sell.onclick();f.body.replaceChildren();panel.renderMarket(s,inv,true);
 assert.equal(f.body.children[0].children[1].attrs["aria-pressed"],"true");
 panel.reset(selected);f.body.replaceChildren();panel.renderMarket(s,inv,true);
 assert.equal(f.body.children[0].children[0].attrs["aria-pressed"],"true");
 assert.equal(publicTabs,extractedTabs);assert.equal(publicCommands,stationCommands);
 assert.deepEqual(stationCommands("assets",{kind:"hen",owner:"account",ready:0},{claimed:true,corn:1},"account",0).map(c=>c.action),["FeedHen","TransferAsset"]);
});
test("land purchase includes expected quote and ownership; unavailable offer is disabled",()=>{
 const f=panelFixture(),session={readLand(){}};
 renderLandShopPanel({...f,s:{land:null},session,locked:false});
 assert.equal(f.buttons[0].disabled,true);
 f.buttons[0].onclick();assert.equal(f.calls.length,0);
 renderLandShopPanel({...f,s:{land:{cost:50,owned:1,max:12,coins:100,enabled:true}},session,locked:false});
 const buy=f.buttons.find(b=>b.textContent==="Buy land for 50 Coin");
 assert.equal(buy.disabled,false);buy.onclick();
 assert.deepEqual(f.calls,[{action:"ExpandLand",args:[],expectedCost:50,expectedOwned:1}]);
});
test("livestock checkout keeps coin affordability and the selected asset",()=>{
 const f=panelFixture();
 renderLivestockShopPanel({...f,full:true,selectedAnimal:"cow",d:{},inv:{coins:23},s:{scope:{realm:"old"}},locked:false});
 assert.equal(f.buttons[0].disabled,true);
 renderLivestockShopPanel({...f,full:true,selectedAnimal:"hen",d:{},inv:{coins:12},s:{scope:{realm:"old"}},locked:false});
 const buy=f.buttons.at(-1);assert.equal(buy.disabled,false);buy.onclick();
 assert.deepEqual(f.calls,[{action:"BuyHen",args:[]}]);
});
test("home recovery rechecks room and legacy market forms preserve command routes",()=>{
 const f=panelFixture();let inside=true;
 renderHomePanel({...f,d:{needs:{energy:80,satiety:100,hydration:100}},isAtRoom:()=>inside,locked:false});
 const sleep=f.buttons.find(b=>b.textContent==="Sleep");assert.equal(sleep.disabled,false);
 inside=false;sleep.onclick();assert.equal(f.calls.length,0);
 inside=true;sleep.onclick();assert.deepEqual(f.calls,[{action:"Recover",args:["sleep"]}]);
 const forms=[];
 renderLegacyTradePanel({...f,selected:{id:"market"},full:false,form:(...a)=>forms.push(a),d:{orders:[],orderCount:0},inv:{claimed:true},s:{scope:{account:"account"}},locked:false,session:{}});
 assert.deepEqual(forms.map(a=>a[2]),["BuySupply","SellProduce","CreateOrder"]);
});

import {resetConfirmedBoard} from "../../../app/market/village-market-panel.mjs";
import {nearShop,shopFront,shopBounds} from "../../../app/market/shop-access.mjs";
import {nearShop as oldNearShop,shopFront as oldShopFront,shopBounds as oldShopBounds} from "../../../app/market/trade.mjs";

test("confirmed order and barter reset only their own composer",()=>{
 const draft=()=>({compose:true,draft:{item:"wheat"},pick:"wheat",filter:"active"});
 const board={orders:draft(),barter:draft()};
 resetConfirmedBoard(board,{action:"BuySupply"});assert.equal(board.orders.compose,true);
 resetConfirmedBoard(board,{action:"CreateWorkshopOrder"});assert.deepEqual(board.orders,{compose:false,draft:null,pick:null,filter:"active"});assert.equal(board.barter.compose,true);
 resetConfirmedBoard(board,{action:"CreateBarter"});assert.deepEqual(board.barter,{compose:false,draft:null,pick:null,filter:"active"});
});
test("shop access is independent of trade and preserves public functions",()=>{
 assert.equal(nearShop,oldNearShop);assert.equal(shopFront,oldShopFront);assert.equal(shopBounds,oldShopBounds);
 const shop=SHOPS[0],front=shopFront(shop);assert.equal(nearShop(shop,front.x,front.z),true);assert.equal(nearShop(shop,shop.x,shop.z),false);
});

import {buildBedQuilt,FARM_QUILT,ESTATE_QUILT,quiltCoverage,quiltVertex} from "../../../app/world/bed-quilt.mjs";
test("quilt covers a sleeping avatar without moving the bed or changing collision",()=>{
 for(const spec of [FARM_QUILT,ESTATE_QUILT]){const ctx=sceneFixture(),bed=ctx.group(4,7),q=buildBedQuilt(T,bed,spec,0xb96c55),origin=bed.position.clone(),mesh=q.mesh;
  assert.equal(q.coverage,0);const before=Array.from(mesh.geometry.attributes.position.array);q.setCoverage(1);assert.equal(q.coverage,1);assert.ok(quiltVertex(spec,0,.5,1)[1]>spec.top+.4);assert.equal(quiltVertex(spec,0,1,1)[2],spec.foot);assert.ok(quiltVertex(spec,0,0,1)[2]>-2);assert.deepEqual(bed.position.toArray(),origin.toArray());assert.equal(mesh.parent,bed);q.setCoverage(0);assert.deepEqual(Array.from(mesh.geometry.attributes.position.array),before);
 }assert.equal(quiltCoverage(0),0);assert.equal(quiltCoverage(1),1);assert.ok(quiltCoverage(.8)>0&&quiltCoverage(.8)<1);
});

test("shared avatar rig changes only appearance, with three real female hair meshes",()=>{
 const ctx=sceneFixture(),rig=buildFarmAvatarRig({...ctx,player:ctx.group(0,0),avatar:avatarStyle("female")});
 const body=rig.body,legs=rig.legs;
 assert.equal(rig.femaleHairVisible(),3);
 rig.appearance(avatarStyle("male"));assert.equal(rig.femaleHairVisible(),0);
 rig.appearance(avatarStyle("female"));assert.equal(rig.femaleHairVisible(),3);
 assert.equal(rig.body,body);assert.equal(rig.legs,legs);assert.equal(rig.cosmeticParts.top[0].material.color.getHex(),avatarStyle("female").shirt);
});

import {buildGardenShrubs,GARDEN_LEAVES_PER_SHRUB} from "../../../app/world/vegetation.mjs";
test("public garden shrubs batch pointed foliage and stay within their reserved radius",()=>{
 const ctx=sceneFixture(),sites=[{x:0,z:0,scale:1,variant:0},{x:3,z:0,scale:.75,variant:1},{x:6,z:0,scale:1.2,variant:2}];
 const mesh=buildGardenShrubs(ctx.T,ctx.scene,sites);
 assert.equal(mesh.count,sites.length*GARDEN_LEAVES_PER_SHRUB);
 assert.equal(mesh.geometry.attributes.position.count,7);
 assert.equal(mesh.geometry.index.count,18);
 assert.ok(mesh.isInstancedMesh);assert.equal(mesh.parent,ctx.scene);
 const matrix=new ctx.T.Matrix4(),point=new ctx.T.Vector3();
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix);const s=sites[Math.floor(i/GARDEN_LEAVES_PER_SHRUB)];
  for(let j=0;j<mesh.geometry.attributes.position.count;j++){
   point.fromBufferAttribute(mesh.geometry.attributes.position,j).applyMatrix4(matrix);
   assert.ok(Math.hypot(point.x-s.x,point.z-s.z)<=.85*s.scale,"leaf inside garden clearance");
   assert.ok(point.y>=0&&point.y<=1.3*s.scale);
  }
 }
});

import {buildCivicHall,civicDoorObstacles,civicDoorTarget,civicHallCamera} from "../../../app/world/civic-hall.mjs";
import {moveVillage} from "../../../app/village/village-movement.mjs";
import {createGableRoof} from "../../../app/world/scene-meshes.mjs";
test("Civic Hall has a real lobby, safe double doors and a clear central aisle",()=>{
 const ctx=sceneFixture(),g=ctx.group(0,0),obstacles=[];
 const hall=buildCivicHall({...ctx,g,station:{x:0,z:0},roof:createGableRoof(ctx.T,ctx.mesh),obstacles});
 const h=hall.h,front=h.front;
 assert.equal(hall.top.isGroup,true);assert.ok(hall.top.children.length>12);
 assert.equal(civicDoorTarget(h,0,front+1),true);assert.equal(civicDoorTarget(h,0,front+3),false);
 const closed=moveVillage(0,front+.8,0,-1.6,[...obstacles,...civicDoorObstacles(h)],26.4);assert.ok(closed.z>front);
 for(let i=0;i<10;i++)hall.updateDoor(0,front+.8,.05);
 assert.equal(h.progress,1);
 const entered=moveVillage(0,front+.8,0,-3,[...obstacles,...civicDoorObstacles(h)],26.4);assert.ok(entered.z<front-.8);
 assert.equal(civicDoorTarget(h,entered.x,entered.z),true);
 const exit=moveVillage(entered.x,entered.z,0,3,[...obstacles,...civicDoorObstacles(h)],26.4);assert.ok(exit.z>front);
 const side=moveVillage(0,0,5,0,obstacles,26.4);assert.ok(side.x<2.2);
 for(let i=0;i<10;i++)hall.updateDoor(0,front+3,.05);assert.equal(h.progress,0);
});

test("Civic Hall camera keeps character body in view across the lobby and phone rotation",()=>{const h={x:16.8,z:-20.4,w:6.2,d:4.8};for(const aspect of [.40,.55,1,2.2])for(const dx of [-2,0,2])for(const dz of [-1.8,0,1.8]){const x=h.x+dx,z=h.z+dz,c=civicHallCamera(h,x,z,aspect),camera=new T.PerspectiveCamera(49,aspect,.1,150);camera.zoom=1.08;camera.updateProjectionMatrix();camera.position.set(c.x,c.y,c.z+c.offsetZ);camera.lookAt(c.x,c.lookY,c.z);camera.updateMatrixWorld();for(const y of [.1,1.8]){const p=new T.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<.95&&Math.abs(p.y)<.95);}}});

import {buildLivestockExchange} from "../../../app/world/livestock-exchange.mjs";
import {LIVESTOCK_HALL,livestockStation,livestockApproach,livestockBounds,livestockPoint} from "../../../app/village/livestock-layout.mjs";
test("single livestock hall matches its collision, faces the customer path and has no display pens",()=>{
 const ctx=sceneFixture(),station=livestockStation({id:"assets"},2.4),g=ctx.group(18,12),obstacles=[];
 const result=buildLivestockExchange({...ctx,g,station,roof:createGableRoof(ctx.T,ctx.mesh),obstacles});
 assert.equal(g.userData.building,"livestock-trading-hall");assert.equal(result.counterCount,3);assert.equal(result.roofTiles,252);
 assert.deepEqual(obstacles,[livestockBounds(station,2.4)]);assert.equal(g.rotation.y,station.yaw);
 const p=livestockApproach(station,2.4),arrive=moveVillage(10.5,p.z,p.x-10.5,0,obstacles,26.4);
 assert.ok(Math.abs(arrive.x-p.x)<.01);
 const front=moveVillage(p.x-2,p.z,2,0,obstacles,26.4);assert.ok(Math.abs(front.x-p.x)<.01);
 const stop=moveVillage(p.x,p.z,5,0,obstacles,26.4);assert.ok(stop.x<=18-LIVESTOCK_HALL.depth/2);
 const face=livestockPoint(station,2.4,0,LIVESTOCK_HALL.depth/2);
 assert.ok(face.x<18&&p.x<face.x);assert.ok(Math.abs(face.z-p.z)<1e-8);
 g.updateMatrixWorld(true);const normal=new ctx.T.Vector3(0,0,1).transformDirection(g.matrixWorld);
 assert.ok(normal.x<-.999&&Math.abs(normal.z)<1e-8);
 assert.ok(Math.abs(stop.z-p.z)<1e-8);
 assert.ok(obstacles[0].maxX<26.4);
});

import {buildMarketHall} from "../../../app/world/market-hall.mjs";
import {marketRoom,marketStation,marketApproach,marketCollision,MARKET_STALLS,marketCamera} from "../../../app/village/market-layout.mjs";
import {inMarketDepartment,MARKET_DEPARTMENTS} from "../../../app/market/market-departments.mjs";
test("general market has six departments and a walkable entrance and central aisle",()=>{const ctx=sceneFixture(),station=marketStation({id:"market"},2.4),h=marketRoom(station),g=ctx.group(h.x,h.z),obstacles=[];const hall=buildMarketHall({...ctx,g,station,scale:2.4,roof:createGableRoof(ctx.T,ctx.mesh),obstacles});assert.equal(hall.stallCount,6);assert.equal(hall.roofTiles,400);assert.deepEqual(obstacles,marketCollision(h));const p=marketApproach(station);const enter=moveVillage(p.x,p.z,0,-7,obstacles,26.4);assert.ok(enter.z<h.z);const exit=moveVillage(enter.x,enter.z,0,7,obstacles,26.4);assert.ok(Math.abs(exit.z-p.z)<.01);const wall=moveVillage(h.x,h.z,8,0,obstacles,26.4);assert.ok(wall.x<h.x+h.w/2);assert.equal(MARKET_STALLS.length,6);for(const aspect of [.4,1,2]){const c=marketCamera(h,h.x,h.z,aspect);assert.ok(c.y>0&&c.offsetZ>0);}});
test("market department filters overlap without altering trade permissions",()=>{assert.equal(MARKET_DEPARTMENTS.length,5);for(const [item,group] of [["seed","farmer"],["corn","rancher"],["corn","chef"],["stone","craftsman"],["bread","daily"],["mineralWater","daily"]])assert.equal(inMarketDepartment(item,group),true);assert.equal(inMarketDepartment("stone","daily"),false);assert.equal(inMarketDepartment("unknown","all"),true);});

test("market arcade has seven structural arches and six separately dressed stalls",()=>{const ctx=sceneFixture(),s=marketStation({id:"market"},2.4),h=marketRoom(s),g=ctx.group(h.x,h.z),obstacles=[];const hall=buildMarketHall({...ctx,g,station:s,scale:2.4,roof:createGableRoof(ctx.T,ctx.mesh),obstacles});let arches=0;g.traverse(n=>{if(n.name==="market-arch"){arches++;assert.equal(n.geometry.type,"ExtrudeGeometry");}});assert.equal(arches,7);assert.ok(g.getObjectByName("market-entrance-gable"));assert.equal(hall.architecture,"arcade-market");assert.deepEqual(hall.stalls.map(p=>p.name),MARKET_STALLS.map(s=>"market-stall-"+s.id));for(const p of hall.stalls){const normal=new ctx.T.Vector3(0,0,1).applyQuaternion(p.quaternion);assert.ok(normal.x*p.position.x<0);}assert.deepEqual(obstacles,marketCollision(h));});


test("pickup separates ready work and never offers unfinished or blocked collection",()=>{
 const rows=[],calls=[],headings=[];
 const jobs=[{item:"parts",ready:10},{item:"plank",ready:100},{item:"fence",ready:0}];
 renderWorkshopPickup({jobs,tile:(...a)=>rows.push(a),now:20,button:(label,onclick,disabled)=>({label,onclick,disabled}),atStation:()=>"pickup",isAtRoom:()=>true,room:"workshop",submit:c=>calls.push(c),role:"Craftsman",d:{},locked:false,isNFT:()=>false,b:{used:20,capacity:20},line(){},heading:t=>headings.push(t),showChoice(){}});
 assert.deepEqual(headings,["Ready to collect","In production"]);
 assert.equal(rows.length,2);assert.equal(rows[0][0],"parts");assert.equal(rows[0][2].disabled,true);rows[0][2].onclick();assert.equal(calls.length,0);
 assert.equal(rows[1][0],"plank");assert.equal(rows[1][2],null);
});
