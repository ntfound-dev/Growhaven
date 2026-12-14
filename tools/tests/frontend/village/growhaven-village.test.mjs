import {professionScene} from "../../../../app/world/profession-estates.mjs";
import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {VILLAGE_PORTAL,STATIONS,nearPortal,nearestStation,villageDestination} from "../../../../app/village/village-layout.mjs";
const file=p=>readFileSync(new URL("../../../../"+p,import.meta.url),"utf8");
test("World portal and distinct village stations resolve to scoped pages",()=>{
 assert.equal(nearPortal(VILLAGE_PORTAL.x,VILLAGE_PORTAL.z),true);assert.equal(nearPortal(0,0),false);
 assert.equal(nearestStation(0,-7).id,"quests");assert.equal(nearestStation(0,0),null);
 for(const s of STATIONS){const d=villageDestination(s.id);if(s.action)assert.ok(file("tools/tests/fixtures/retired-frontend/world-play.html").includes('id="'+s.action+'"'));else assert.equal(d,s.id==="ranch"?"./play.html?mode=world&workspace=rancher":"./play.html?mode=world");}
 assert.throws(()=>villageDestination("https://evil.example"));
});
test("public village uses real reads, separate scene and no wallet or local balance writes",()=>{
 const code=file("app/pages/village.mjs");assert.match(code,/reader.village\(\)/);assert.match(code,/new T.WebGLRenderer/);assert.doesNotMatch(code,/localStorage|\.submit\(|Math.random/);
 const game=file("app/pages/game.mjs");assert.match(game,/worldMode&&nearPortal/);assert.match(game,/\$\("village-travel"\)\.hidden=!worldMode/);assert.ok(game.includes('location.assign(fullMode?"./village.html?realm=full&v=village53"+(new URLSearchParams(location.search).get("session")==="1"?"&session=1":""):"./village.html?realm=legacy")'));const village=file("app/pages/village.mjs");assert.ok(village.includes('"./play.html?mode=world-full"+(params.get("session")==="1"?"&session=1":"")'));assert.equal(villageDestination("farm",true),"./play.html?mode=world-full");assert.equal(villageDestination("market",true),"./world-play.html?realm=full#trade-section");
 assert.match(game,/s\?\.scope&&!s.busy&&!s.pending\?"village"/);
});

import {FULL_VILLAGE_PORTAL,villagePortal} from "../../../../app/village/village-layout.mjs";
import {farmRoads,farmShops} from "../../../../app/world/layout.mjs";
import {boundaryRects,landscapeClear,BOUNDARY_CENTER} from "../../../../app/world/nature.mjs";
import {moveWithCollision,PLAYER_RADIUS} from "../../../../app/world/rooms.mjs";
test("World Full removes duplicate farm market shops and moves gate to reachable perimeter",()=>{
 assert.deepEqual(farmShops(true).map(s=>s.id),["poultry"]);
 assert.ok(farmShops(false).some(s=>s.id==="seed")&&farmShops(false).some(s=>s.id==="produce"));
 assert.equal(villagePortal(false),VILLAGE_PORTAL);assert.equal(villagePortal(true),FULL_VILLAGE_PORTAL);
 assert.equal(nearPortal(0,13.4,true),false);assert.equal(nearPortal(0,24,true),true);
 const roads=farmRoads(true),lane=roads.find(r=>r.id==="village-lane");
 assert.ok(!roads.some(r=>r.id==="seed"||r.id==="produce"));
 assert.ok(lane.z-lane.d/2<=2.3&&lane.z+lane.d/2>=BOUNDARY_CENTER-.1);
 assert.equal(landscapeClear(0,24,.38,true),false);
 const p=moveWithCollision(0,1,0,30,boundaryRects(),PLAYER_RADIUS);
 assert.ok(nearPortal(p.x,p.z,true));assert.ok(p.z<=25);
});

import {CITY_ROOMS,villageStations,cityRoom,cityWorkPoint,insideCityWorkArea,nearbyFacility} from "../../../../app/village/village-layout.mjs";
import {roomWalls,blocked} from "../../../../app/world/rooms.mjs";
test("Full town facilities are indoor-only and have a walkable entrance",()=>{assert.equal(villageStations(true).length,STATIONS.length+1);assert.equal(villageStations(false),STATIONS);for(const s of CITY_ROOMS){const h=cityRoom(s),p=cityWorkPoint(s);assert.equal(nearbyFacility(p.x,p.z,2.4,true)?.id,s.id);assert.equal(insideCityWorkArea(s,h.x,h.z+h.front+.6),false);assert.equal(insideCityWorkArea(s,h.x+h.w/2+.1,h.z),false);assert.equal(blocked(h.x,h.z+h.front,roomWalls(h),.38),false);assert.equal(blocked(h.x+h.w/2,h.z,roomWalls(h),.38),true);}});

test("Full café is a walk-in facility with a shared pantry; legacy café stays outdoors",()=>{
 const cafe=villageStations(true).find(s=>s.id==="well"),legacy=villageStations(false).find(s=>s.id==="well"),h=cityRoom(cafe);
 assert.equal(cafe.room,true);assert.equal(legacy.room,undefined);assert.equal(h.w,12);assert.equal(h.d,11.2);assert.equal(h.doorW,3.2);assert.ok(Math.abs(h.x)+h.w/2<26.4);assert.ok(Math.abs(h.z)+h.d/2<26.4);
 assert.equal(villageStations(true).some(s=>["kitchen","warehouse"].includes(s.id)),false);
 assert.equal(nearbyFacility(h.x,h.z,2.4,true)?.id,"well");assert.notEqual(nearbyFacility(h.x,h.z+h.front+.65,2.4,true)?.id,"well");
 assert.equal(blocked(h.x,h.z+h.front,roomWalls(h),.38),false);
 assert.match(file("app/professions/chef/cafe-panel.mjs"),/Café warehouse/);assert.match(file("app/professions/chef/cafe-panel.mjs"),/not available on the current realm/);
});

test("Chef routes each physical interaction to its own matching panel",()=>{
 const ui=file("app/world/estate-production-ui.mjs"),trade=file("app/village/village-trade.mjs"),scene=file("app/pages/village.mjs"),stations=file("app/professions/chef/chef-workstations.mjs");
 assert.match(ui,/renderChefWorkstation\(options\)/);assert.match(ui,/chefWorkstation\(chefStation\)/);assert.match(ui,/recipe\.station===workstation\.station/);
 assert.match(ui,/atChefStation\(\)===workstation\.id/);assert.match(trade,/atChefStation=\(\)=>null/);assert.match(scene,/atChefStation:\(\)=>cafeMode\?\.kind==="sit"/);
 assert.match(stations,/title:"Drinks Counter",kind:"recipe",station:"drink"/);assert.match(stations,/title:"Café",kind:"service"/);
 assert.doesNotMatch(ui,/workstation\.kind==="drinks"/);assert.doesNotMatch(ui,/chef-production-tabs/);
 assert.match(trade,/setChefStation\(id\)/);assert.match(scene,/trading\.setChefStation\(old\.id\)/);
});

import {cafeZone} from "../../../../app/village/village-layout.mjs";
test("Café has four physical interaction zones and a clear central aisle",()=>{
 const s=villageStations(true).find(s=>s.id==="well"),h=cityRoom(s);
 assert.equal(cafeZone(h.x-3,h.z-3),"cook");assert.equal(cafeZone(h.x+3,h.z-3),"drinks");assert.equal(cafeZone(h.x+3,h.z+1),"stock");assert.equal(cafeZone(h.x,h.z+3),"food");
 for(let dz=-4;dz<h.front+.7;dz+=.2)assert.equal(blocked(h.x,h.z+dz,roomWalls(h),.38),false);
 const scene=file("app/pages/village.mjs"),art=file("app/professions/chef/cafe-scene.mjs");assert.match(scene,/trading\.setChefStation\(cafeFocus\?\.id\?\?null\)/);assert.match(art,/WAREHOUSE/);assert.match(art,/KITCHEN/);
});

import {CAFE_DINING,CAFE_TERRACE} from "../../../../app/village/village-layout.mjs";
test("Café dining is separated from kitchen and terrace leaves entrance clear",()=>{
 const h=cityRoom(villageStations(true).find(s=>s.id==="well")),t=CAFE_TERRACE,d=CAFE_DINING;
 assert.ok(d.rows[0]-.76>d.divider.z+d.divider.d/2+.4);
 assert.ok(d.rows[1]+.76<h.front);assert.ok(h.z+h.front+t.centerZ+t.depth/2<26.4);
 const seating=t.tableX.map(x=>({minX:h.x+x-1.35,maxX:h.x+x+1.35,minZ:h.z+h.front+t.tableZ-.76,maxZ:h.z+h.front+t.tableZ+.76}));
 for(let dz=h.front;dz<=h.front+t.centerZ+t.depth/2;dz+=.1)assert.equal(blocked(h.x,h.z+dz,[...roomWalls(h),...seating],.38),false);
 const scene=file("app/pages/village.mjs");assert.match(scene,/fadeSceneObject\(r.top,inside\?0:1,dt\)/);assert.match(scene,/fadeSceneObject\(m,inside&&fade\?0:1,dt\)/);assert.doesNotMatch(scene,/r.top.visible=r.ceiling.visible/);
});

import {cafeCourt,villageRoads} from "../../../../app/village/village-layout.mjs";
test("Café court covers walls and terrace with an outer apron and no rear road",()=>{
 const s=villageStations(true).find(s=>s.id==="well"),h=cityRoom(s),c=cafeCourt(s),t=CAFE_TERRACE;
 for(const x of [-h.w/2,h.w/2])for(const z of [-h.d/2,h.front,h.front+t.centerZ+t.depth/2])assert.ok(Math.hypot(h.x+x-c.x,h.z+z-c.z)<c.r-.4);
 assert.ok(Math.abs(c.x)+c.r<26.4&&Math.abs(c.z)+c.r<26.4);
 const roads=villageRoads(true);assert.equal(roads.some(r=>r.bx===h.x&&r.bz===h.z||r.ax===h.x&&r.az===h.z),false);
 assert.ok(roads.some(r=>r.bx===h.x+8.3&&r.bz===h.z+h.front+t.centerZ));
 const legacy=villageStations(false).find(s=>s.id==="well");assert.ok(villageRoads(false).some(r=>r.bx===legacy.x*2.4&&r.bz===legacy.z*2.4));
});

import {cafeInteractions,nearestCafeInteraction,cafeConfirmedMotion,planCafeWalk,cafeSeatWalk} from "../../../../app/professions/chef/cafe-interactions.mjs";
test("Cafe appliances and all eight chairs have scoped local interactions",()=>{
 const h=cityRoom(villageStations(true).find(s=>s.id==="well")),p=cafeInteractions(h);
 assert.equal(p.filter(x=>x.kind==="sit").length,8);assert.equal(p.filter(x=>x.kind==="cook").length,3);
 for(const kind of ["bake","wash","chop","brew","serve","fridge","stock"])assert.ok(p.some(x=>x.kind===kind));
 for(const chair of p.filter(x=>x.kind==="sit")){assert.ok(Number.isFinite(chair.seatX));assert.equal(nearestCafeInteraction([chair],chair.x,chair.z,!chair.outside)?.id,chair.id);assert.equal(nearestCafeInteraction([chair],chair.x,chair.z,!!chair.outside),null);}
 assert.equal(cafeConfirmedMotion({action:"StartRecipe",args:[0,"bread"]}),"bake");assert.equal(cafeConfirmedMotion({action:"Recover",args:["milk"]}),"drink");assert.equal(cafeConfirmedMotion({action:"BuyNpc",args:[]}),null);
 const scene=file("app/pages/village.mjs");assert.match(scene,/if\(cafeMode\)cafePose/);assert.match(scene,/onConfirmed:\(command,previousData\)=>animateConfirmed\(command,previousData\)/);assert.match(scene,/onCafeOffers:\(\)=>openExchange\("well"\)/);
});

test("Confirmed cafe work walks around furniture instead of teleporting",()=>{
 const h={x:0,z:0,w:12,d:11.2},wall=[{minX:-.6,maxX:.6,minZ:-1,maxZ:1}],walkable=(x,z)=>!blocked(x,z,wall,.38);
 const path=planCafeWalk({x:-3,z:0},{x:3,z:0},h,walkable);assert.ok(path?.length>1);let a={x:-3,z:0};for(const b of path){const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.12);for(let i=1;i<=n;i++)assert.ok(walkable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n));a=b;}
 assert.equal(planCafeWalk({x:-3,z:0},{x:0,z:0},h,walkable),null);
});

import {buildCafe} from "../../../../app/professions/chef/cafe-scene.mjs";
import {rect} from "../../../../app/world/rooms.mjs";
test("All eight chairs and fourteen appliance approaches are reachable using actual generated furniture collisions",()=>{
 // Build the same collision geometry as production; lightweight mesh stand-ins
 // avoid requiring a GPU or DOM renderer for this navigation regression.
 const node=()=>({position:{set(){}},rotation:{},scale:{setScalar(){}},material:{clone(){return {...this};}},add(){}});
 class Obj{constructor(){Object.assign(this,node());}}
 class Geo{}
 const T={Group:Obj,Mesh:Obj,MeshBasicMaterial:Geo,CanvasTexture:Geo,PlaneGeometry:Geo,IcosahedronGeometry:Geo,ConeGeometry:Geo,CylinderGeometry:Geo};
 const previous=globalThis.document;
 const h=cityRoom(villageStations(true).find(s=>s.id==="well")),obstacles=roomWalls(h);
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 let built;
 try{built=buildCafe({T,g:node(),box:node,cyl:node,mesh:node,rect,obstacles,h,counter:(x,z,w,d=.95)=>obstacles.push(rect(h.x+x,h.z+z,w,d))});}
 finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 assert.ok(built.door);assert.equal(built.door.leaves.length,2);assert.ok(built.doorMeshes.length>=12);
 assert.ok(built.doorMeshes.every(m=>m.userData.facadeFade===true));
 built.door.update(h.x,h.z+h.front,.5);assert.equal(h.progress,1);assert.equal(built.door.open,true);
 assert.ok(Math.abs(built.door.leaves[0].hinge.rotation.y+Math.PI/2)<1e-8);
 assert.ok(Math.abs(built.door.leaves[1].hinge.rotation.y-Math.PI/2)<1e-8);
 built.door.update(h.x,h.z+h.front+8,.5);assert.equal(h.progress,0);assert.equal(built.door.open,false);
 const clear=(x,z)=>Math.abs(x)<26.4&&Math.abs(z)<26.4&&!blocked(x,z,obstacles,.38);
 const start={x:h.x,z:h.z},q=[[0,0]],seen=new Set(["0,0"]);
 for(let k=0;k<q.length;k++){const [i,j]=q[k];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const a=i+di,b=j+dj,key=a+","+b,x=start.x+a*.1,z=start.z+b*.1;
  if(seen.has(key)||Math.abs(x-h.x)>7.5||z<h.z-h.d/2||z>h.z+h.front+6||!clear(x,z)||!clear((x+start.x+i*.1)/2,(z+start.z+j*.1)/2))continue;
  seen.add(key);q.push([a,b]);
 }}
 for(const p of cafeInteractions(h)){assert.ok(clear(p.x,p.z),p.id+" approach blocked");assert.ok(q.some(([i,j])=>Math.hypot(start.x+i*.1-p.x,start.z+j*.1-p.z)<.16),p.id+" unreachable");if(p.kind==="sit"){const origin=p.outside?{x:h.x,z:h.z+h.front+3.2}:start;assert.ok(cafeSeatWalk(origin,p,h,clear),p.id+" actual seating route failed");}}
});

import {cafeCamera} from "../../../../app/village/village-layout.mjs";
test("Chef camera gently zooms and tracks movement within bounded room framing",()=>{
 const h=cityRoom(villageStations(true).find(s=>s.id==="well"));
 for(const aspect of [.55,1,1.78]){const a=cafeCamera(h,h.x,h.z,aspect),b=cafeCamera(h,h.x,h.z,aspect,49,true),c=cafeCamera(h,h.x+5,h.z-4,aspect);const fit=Math.max(19,(h.w+2)/(2*Math.tan(49*Math.PI/360)*Math.max(.32,aspect)));
 assert.ok(Math.abs(a.y-fit*.84*.82)<1e-8);assert.ok(b.y<a.y);assert.ok(c.x>a.x&&c.x<=h.x+2.1);assert.ok(c.z<a.z&&c.z>=h.z+.2-1.8);}
 assert.match(file("app/pages/village.mjs"),/cafeCamera\(h,avatar.position.x,avatar.position.z/);
});

test("Tapping a specific chair uses its seat ID and a collision-checked approach",()=>{
 const scene=file("app/pages/village.mjs"),art=file("app/professions/chef/cafe-scene.mjs");assert.match(art,/cafeSeatId:id/);assert.match(scene,/approachSeat\(seat\)/);assert.match(scene,/cafeSeatWalk\(/);assert.match(scene,/startCafeMotion\(m.target,m.confirmed\)/);
 const h=cityRoom(villageStations(true).find(s=>s.id==="well")),seat=cafeInteractions(h).find(p=>p.id==="dining0--1");assert.equal(nearestCafeInteraction([seat],seat.x+1.4,seat.z,true)?.id,seat.id);
});

import {workshopCourt} from "../../../../app/village/village-layout.mjs";
import {WORKSHOP_FIXTURES,workshopInteractions,workshopMotion} from "../../../../app/professions/craftsman/workshop-scene.mjs";
test("Expanded workshop has an independent apron, clear door and reachable tool stations",()=>{
 const s=CITY_ROOMS.find(s=>s.id==="workshop"),h=cityRoom(s),c=workshopCourt(s);assert.equal(h.w,10.6);assert.equal(h.d,9.2);assert.equal(h.doorW,3.2);assert.ok(c.x+c.w/2<26.4&&c.x-c.w/2>9.3);assert.ok(c.z+c.d/2<9.2&&c.z-c.d/2>-7.5);
 const obs=[...roomWalls(h),...WORKSHOP_FIXTURES.map(p=>rect(h.x+p.x,h.z+p.z,p.w,p.d)),...[-6.15,6.15].map(x=>rect(h.x+x,h.z+h.front+.55,1.35,1.15))];const walk=(x,z)=>!blocked(x,z,obs,.38);
 for(const p of workshopInteractions(h)){assert.ok(walk(p.x,p.z),p.id+" blocked");if(!p.outside)assert.ok(planCafeWalk({x:h.x,z:h.z},p,h,walk),p.id+" unreachable");}
 assert.deepEqual(workshopMotion({action:"StartCraft",args:[0,"fence"]}),{id:"saw",kind:"saw"});assert.equal(workshopMotion({action:"BuyNpc",args:[]}),null);
 const code=file("app/professions/craftsman/workshop-panel.mjs");assert.match(code,/Workshop warehouse/);assert.match(code,/Additional equipment requires the next contract release/);
});

test("Full Civic Hall is northeast of Workshop with a clear frontage and correct interaction",()=>{
 const old=STATIONS.find(s=>s.id==="ranks"),hall=villageStations(true).find(s=>s.id==="ranks"),h=cityRoom(CITY_ROOMS[0]);
 assert.ok(hall.x>old.x&&hall.z<old.z);assert.equal(villageStations(false).find(s=>s.id==="ranks"),old);
 const p=stationApproach(hall),court=workshopCourt(CITY_ROOMS[0]);
 assert.ok(p.z+2.65<court.z-court.d/2);assert.ok(hall.x*2.4+5.9<26.4&&hall.z*2.4-5.9>-26.4);
 assert.equal(nearbyFacility(p.x,p.z,2.4,true)?.id,"ranks");assert.notEqual(nearbyFacility(old.x*2.4,old.z*2.4+3.5,2.4,true)?.id,"ranks");
 const wall=rect(h.x,h.z,h.w,h.d);for(const r of villageRoads(true)){for(let i=0;i<=100;i++){const t=i/100,x=r.ax+(r.bx-r.ax)*t,z=r.az+(r.bz-r.az)*t;assert.equal(blocked(x,z,[wall],.1),false,"road center crosses workshop");}}
 assert.match(file("app/village/village-minimap.mjs"),/map-civic-hall/);assert.match(file("app/village.html"),/id="map-stations"/);
});

import {stationApproach} from "../../../../app/village/village-layout.mjs";

import {livestockCourt} from "../../../../app/village/village-layout.mjs";
test("World Full livestock exchange has a separate southern courtyard and reachable counter",()=>{
 const old=STATIONS.find(s=>s.id==="assets"),s=villageStations(true).find(s=>s.id==="assets"),c=livestockCourt(s),w=workshopCourt(CITY_ROOMS[0]),p=stationApproach(s);
 assert.equal(villageStations(false).find(s=>s.id==="assets"),old);
 assert.ok(s.z>old.z&&s.x>old.x);
 assert.ok(c.z-c.r-(w.z+w.d/2)>4);
 assert.ok(c.x+c.r<26.4&&c.z+c.r<26.4);
 assert.ok(Math.hypot(p.x-c.x,p.z-c.z)+2.65<c.r);
 assert.equal(nearbyFacility(p.x,p.z,2.4,true)?.id,"assets");
 assert.notEqual(nearbyFacility(old.x*2.4,old.z*2.4+3.5,2.4,true)?.id,"assets");
 const body=rect(s.x*2.4,s.z*2.4,5.6,3.95);assert.equal(blocked(p.x,p.z,[body],.38),false);
 assert.match(file("app/village/village-minimap.mjs"),/map-livestock/);assert.match(file("app/village.html"),/id="map-stations"/);
});

test("Workshop refresh keeps the measured work points and collision layout",()=>{
 const art=file("app/professions/craftsman/workshop-scene.mjs");assert.match(art,/TOOLMAKING/);assert.match(art,/WOODWORK/);assert.match(art,/const gear=/);assert.match(art,/const tool=/);assert.match(art,/obstacles.push\(rect\(h.x\+x,h.z\+z,w,d\)\)/);assert.equal(WORKSHOP_FIXTURES.length,10);
});

import {WORKSHOP_RECIPES,workshopCanCraft,workshopStationId} from "../../../../app/professions/craftsman/workshop-scene.mjs";
test("Workshop station recipe menus expose only the four deployed outputs and no future craft commands",()=>{
 assert.deepEqual(Object.values(WORKSHOP_RECIPES).flatMap(s=>s.live).sort(),["fence","furniture","parts","tool"]);
 for(const [station,item] of [["tools","tool"],["saw","fence"],["parts","parts"],["furniture","furniture"]]){assert.equal(workshopCanCraft("workshop-"+station,item),true);assert.equal(workshopCanCraft("forge",item),false);}
 assert.equal(workshopStationId("workshop-unknown"),null);assert.equal(workshopCanCraft("yard-fence","fence"),false);assert.equal(workshopCanCraft("tools","hoe"),false);
 const ui=file("app/professions/craftsman/workshop-panel.mjs"),scene=file("app/pages/village.mjs");assert.match(ui,/canUse\(current\)&&workshopCanCraft\(current,item\)/);assert.match(ui,/canUse\("pickup"\)/);assert.match(ui,/atWorkshopStation/);assert.match(scene,/trading.setWorkshopStation\(cafeFocus.id\)/);
});

import {workshopWalletMessage,questWalletMessage,isWalletLocked} from "../../../../app/village/village-trade.mjs";
test("Quest Board wallet lock copy never exposes provider error codes",()=>{
 for(const value of ["Unlock Adena and try again. [WALLET_LOCKED / 2000] Adena is Locked.","[UNKNOWN / 2000]",2000,{code:2000,message:"Provider locked"},{walletType:"WALLET_LOCKED",message:"Provider locked"}]){
  assert.equal(isWalletLocked(value),true);assert.deepEqual(questWalletMessage(value),{locked:true,title:"Your wallet is locked",text:"Unlock Adena to see village requests."});
 }
 assert.deepEqual(questWalletMessage("Network unavailable [NETWORK_TIMEOUT / 9000]"),{locked:false,text:"Network unavailable"});
});
test("Workshop wallet lock and shared production paper surface preserve routing",()=>{
 assert.deepEqual(workshopWalletMessage("Unlock Adena and try again. [WALLET_LOCKED / 2000] Adena is Locked."),{locked:true,text:"Open Adena and unlock your wallet, then reconnect."});assert.equal(workshopWalletMessage("Network unavailable").text,"Network unavailable");
 const css=file("app/styles/estate-production-ui.css"),wallet=file("app/styles/quest-trade-ui.css"),ui=file("app/village/village-trade.mjs"),scene=file("app/pages/village.mjs");
 const shell=css.match(/#station-panel:is\(\.chef-surface,\.workshop-surface\):not\(\.station-recovery\)\{([^}]*)\}/)?.[1]??"";
 assert.match(shell,/background:var\(--paper-paper\)/);assert.match(shell,/border:3px solid var\(--paper-wood\)/);assert.match(shell,/max-height:78dvh/);
 assert.match(css,/min-height:var\(--paper-primary-height\)/);assert.match(wallet,/\.workshop-wallet-locked/);assert.match(scene,/classList.toggle\("workshop-active",workshop&&actions\)/);assert.match(ui,/if\(!s.scope\)\{if\(workshop&&isAtRoom\("workshop"\)\)/);

});

import {villageFountain,villageMapStations,villageMapCoordinate,PLAZA_RADIUS} from "../../../../app/village/village-layout.mjs";
test("Full village fountain and minimap share a true center and all eight district markers",()=>{
 const f=villageFountain(true);assert.deepEqual([f.x,f.z],[0,0]);assert.equal(villageMapCoordinate(f.x),50);assert.equal(villageMapCoordinate(f.z),50);assert.ok(f.r<PLAZA_RADIUS);
 const full=villageStations(true),markers=villageMapStations(true);assert.equal(markers.length,8);
 for(const s of full){const m=markers.find(m=>m.id===s.id);assert.equal(m.x,villageMapCoordinate(s.x*2.4));assert.equal(m.y,villageMapCoordinate(s.z*2.4));assert.ok(m.x-m.w/2>1&&m.x+m.w/2<99&&m.y-m.d/2>1&&m.y+m.d/2+4.1<99);}
 for(const id of ["market","well"]){const old=STATIONS.find(s=>s.id===id),s=full.find(s=>s.id===id);assert.equal(s.x,old.x);assert.equal(s.z,id==="market"?-6.4:old.z);assert.equal(villageStations(false).find(s=>s.id===id),old);}
 const cafe=cafeCourt(full.find(s=>s.id==="well"));assert.ok(Math.abs(cafe.x)+cafe.r<26.4&&Math.abs(cafe.z)+cafe.r<26.4);
 const market=full.find(s=>s.id==="market"),approach=stationApproach(market);assert.equal(nearbyFacility(approach.x,approach.z,2.4,true)?.id,"market");
 assert.match(file("app/pages/village.mjs"),/fountain=group\(fountainPoint.x,fountainPoint.z\)/);assert.match(file("app/village/village-minimap.mjs"),/for\(const s of layout.map\)/);assert.deepEqual(professionScene(true,false,null).map,markers);assert.deepEqual(professionScene(true,false,null).fountain,f);
});

test("Village guide cancellation remains defined after minimap initialization",()=>{
 const code=file("app/pages/village.mjs");assert.match(code,/function clearGuide\(\)\{guide=null;ownGateGuide=false;guideLabel="";el\("map-guide"\)\.style\.display="none";updateDock\(\);\}/);assert.match(code,/el\("guide-cancel"\)\.onclick=clearGuide;/);
});

test("Market moves north without changing its lateral alignment or Cafe location",()=>{
 const old=STATIONS.find(s=>s.id==="market"),market=villageStations(true).find(s=>s.id==="market"),cafe=villageStations(true).find(s=>s.id==="well");
 assert.equal(market.x,old.x);assert.ok(Math.abs((old.z-market.z)*2.4-5.76)<1e-8);
 assert.equal(cafe.x,-6);assert.equal(cafe.z,5);assert.ok(Math.abs(market.z*2.4)+5.9<26.4);
 const approach=stationApproach(market);assert.equal(nearbyFacility(approach.x,approach.z,2.4,true)?.id,"market");
 assert.ok(villageRoads(true).some(r=>r.bx===market.x*2.4&&r.bz===market.z*2.4));
 const marker=villageMapStations(true).find(m=>m.id==="market");assert.equal(marker.y,villageMapCoordinate(market.z*2.4));
});


test("West ranch road and gate share the map, interaction and realm-preserving destination",()=>{for(const full of [false,true]){const s=villageStations(full).find(s=>s.id==="ranch"),p=stationApproach(s);assert.ok(s.x< -10&&s.z===0);assert.equal(nearbyFacility(p.x,p.z,2.4,full)?.id,"ranch");assert.notEqual(nearbyFacility(0,0,2.4,full)?.id,"ranch");assert.ok(villageRoads(full).some(r=>r.ax===0&&r.az===0&&r.bx<s.x*2.4&&r.bz===0));assert.ok(villageMapStations(full).some(m=>m.id==="ranch"));assert.equal(villageDestination("ranch",full),"./play.html?mode="+(full?"world-full":"world")+"&workspace=rancher");}const scene=file("app/pages/village.mjs");assert.match(scene,/if\(near==="ranch"\)\{location.assign/);assert.match(scene,/const fenceGaps=side=>/);assert.match(scene,/!estate&&!v012&&side===0/);assert.match(file("app/pages/game.mjs"),/ownedWorkspaces\(profile\).some\(w=>w.id==="rancher"\)/);});

test("V0.1.2 village routes never target legacy World",()=>{const game=file("app/pages/game.mjs"),village=file("app/pages/village.mjs");assert.match(game,/if\(v012Mode\)location.assign\("\.\/village.html\?realm=v012"\)/);assert.match(village,/realm=v012\?WORLD_V012_REALM:WORLD_FULL_REALM/);assert.match(village,/href=v012\?"\.\/play.html\?mode=world-v012&workspace=starter"/);});

test("bare village follows the current release and old worlds require an explicit route",async()=>{const code=file("app/pages/village.mjs");const {defaultRelease,releaseVersion,releaseVillage}=await import("../../../../app/chain/release-route.mjs");assert.equal(defaultRelease,"v013");assert.equal(releaseVersion(undefined),defaultRelease);assert.equal(releaseVillage(defaultRelease),"./village.html?realm=v013");assert.equal(releaseVillage("v012"),"./village.html?realm=v012");assert.match(code,/if\(!params\.has\("realm"\)\)\{params\.set\("realm",defaultRelease\)/);assert.match(code,/dataset\.worldVersion=v012\?"v012":full\?"full":"legacy"/);assert.match(file("tools/tests/fixtures/retired-frontend/launcher-fragment.html"),/village\.html\?realm=legacy/);assert.doesNotMatch(file("app/index.html"),/village\.html\?realm=legacy/);});

test("Navigation follows paved corridors and avoids the fountain",async()=>{
 const {createVillageRouter,onVillagePavement}=await import("../../../../app/village/village-routing.mjs");
 const {rect,blocked}=await import("../../../../app/world/rooms.mjs");
 const layout=professionScene(true,true,null),paving=[...layout.roads,{x:0,z:0,r:9.3}],obstacles=[rect(0,0,5.3,5.3)];
 const router=createVillageRouter({paving,obstacles,edge:layout.edge});
 for(const station of layout.stations){
  const start={x:0,z:6},goal=layout.approach(station),r=router.route(start,goal);
  assert.ok(r,station.id+" has a paved route");
  assert.ok(r.length>=Math.hypot(start.x-goal.x,start.z-goal.z)-.01);
  for(let i=1;i<r.path.length;i++){
   const a=r.path[i-1],b=r.path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.1);
   for(let j=0;j<=n;j++){const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};assert.ok(onVillagePavement(p,paving),"route stays on paving");assert.ok(!blocked(p.x,p.z,obstacles,.38),"route avoids collision");}
  }
 }
 const blockedRoad=createVillageRouter({paving:[{ax:0,az:0,bx:0,bz:10,w:2}],obstacles:[rect(0,5,4,1)],edge:12});
 assert.equal(blockedRoad.route({x:0,z:0},{x:0,z:10}),null);
});

test("Navigation recovers from a legal position inside the route clearance margin",async()=>{
 const {createVillageRouter}=await import("../../../../app/village/village-routing.mjs");
 const {rect,blocked}=await import("../../../../app/world/rooms.mjs");
 const obstacles=[rect(0,0,2,2)],paving=[{ax:1.5,az:0,bx:6,bz:0,w:2}];
 const router=createVillageRouter({paving,obstacles,edge:10});
 const start={x:1.42,z:0},destination={x:5,z:0};
 assert.equal(blocked(start.x,start.z,obstacles,.38),false);
 assert.equal(blocked(start.x,start.z,obstacles,.46),true);
 const route=router.route(start,destination);
 assert.ok(route,"a legally positioned avatar can rejoin the road");
 assert.equal(route.joinRoad,true);
 const first=route.path[0];
 for(let i=0;i<=20;i++){
  const t=i/20;
  assert.equal(blocked(start.x+(first.x-start.x)*t,start.z+(first.z-start.z)*t,obstacles,.38),false);
 }
 assert.equal(router.route({x:1.2,z:0},destination),null,"a blocked start must not cut through a collider");
});

 test("Chef workstation panel opens before any practice or action",()=>{
  const scene=file("app/pages/village.mjs"),start=scene.indexOf("function openNearby()"),end=scene.indexOf('el("station-toggle").onclick=openNearby',start),route=scene.slice(start,end);
  const panel=route.indexOf('estate?.role==="Chef"&&!cafeMode&&cafeFocus?.facility==="well"');
  assert.ok(panel>=0);assert.ok(panel<route.indexOf("activateCafe()"));
  assert.match(route.slice(panel,route.indexOf("activateCafe()")),/trading\.setChefStation\(point\.id\);setPanel\(true\)/);
 });

 test("Craftsman timber and workstations open a panel before work",()=>{
  const scene=file("app/pages/village.mjs"),trade=file("app/village/village-trade.mjs"),ui=file("app/world/estate-production-ui.mjs");
  const route=scene.slice(scene.indexOf("function openNearby()"),scene.indexOf('el("station-toggle").onclick=openNearby'));
  const panel=route.indexOf('estate?.role==="Craftsman"&&!cafeMode&&cafeFocus?.facility==="workshop"');
  assert.ok(panel>=0&&panel<route.indexOf("activateCafe()"));
  assert.match(route.slice(panel,route.indexOf("activateCafe()")),/trading\.setWorkshopStation\(cafeFocus\.id\);setPanel\(true\)/);
  assert.match(trade,/id==="estate-timber"\?id:workshopStationId\(id\)/);
  assert.match(ui,/if\(!workshopStation\)section\.append\(nav\)/);
  assert.match(ui,/if\(!locked&&canUseTimber\(\)&&canGatherTimber\(b\)\)submit\(\{action:"GatherWood",args:\[\]\}\)/);
 });

 test("Chef keeps café management and dining choices local to the right panel",()=>{
  const ui=file("app/world/estate-production-ui.mjs"),manage=file("app/world/estate-management-ui.mjs"),scene=file("app/pages/village.mjs");
  assert.match(ui,/panelTabs\(\[\["orders","Orders"\],\["menu","Menu"\],\["manage","Manage"\]\],active\)/);
  assert.match(ui,/renderChefPantry\(\{tab:diningTab/);
  for(const name of ["orders","menu","manage"])assert.ok(manage.includes('show("'+name+'")'));
  assert.match(scene,/service\.hidden=.*estate\?\.role==="Chef"&&selected\?\.id==="well"/);
 });
