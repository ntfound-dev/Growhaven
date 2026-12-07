import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
import {VILLAGE_PORTAL,STATIONS,nearPortal,nearestStation,villageDestination} from "../gno3d/village-layout.mjs";
const file=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("World portal and distinct village stations resolve to scoped pages",()=>{
 assert.equal(nearPortal(VILLAGE_PORTAL.x,VILLAGE_PORTAL.z),true);assert.equal(nearPortal(0,0),false);
 assert.equal(nearestStation(0,-7).id,"quests");assert.equal(nearestStation(0,0),null);
 for(const s of STATIONS){const d=villageDestination(s.id);if(s.action)assert.ok(file("gno3d/world-play.html").includes('id="'+s.action+'"'));else assert.equal(d,"./play.html?mode=world");}
 assert.throws(()=>villageDestination("https://evil.example"));
});
test("public village uses real reads, separate scene and no wallet or local balance writes",()=>{
 const code=file("gno3d/village.mjs");assert.match(code,/reader.village\(\)/);assert.match(code,/new T.WebGLRenderer/);assert.doesNotMatch(code,/localStorage|\.submit\(|Math.random/);
 const game=file("gno3d/game.mjs");assert.match(game,/worldMode&&nearPortal/);assert.match(game,/\$\("village-travel"\)\.hidden=!worldMode/);assert.ok(game.includes('location.assign(fullMode?"./village.html?realm=full"+(new URLSearchParams(location.search).get("session")==="1"?"&session=1":""):"./village.html")'));const village=file("gno3d/village.mjs");assert.ok(village.includes('"./play.html?mode=world-full"+(params.get("session")==="1"?"&session=1":"")'));assert.equal(villageDestination("farm",true),"./play.html?mode=world-full");assert.equal(villageDestination("market",true),"./world-play.html?realm=full#trade-section");
 assert.match(game,/s\?\.scope&&!s.busy&&!s.pending\?"village"/);
});

import {FULL_VILLAGE_PORTAL,villagePortal} from "../gno3d/village-layout.mjs";
import {farmRoads,farmShops} from "../gno3d/layout.mjs";
import {boundaryRects,landscapeClear,BOUNDARY_CENTER} from "../gno3d/nature.mjs";
import {moveWithCollision,PLAYER_RADIUS} from "../gno3d/rooms.mjs";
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

import {CITY_ROOMS,villageStations,cityRoom,cityWorkPoint,insideCityWorkArea,nearbyFacility} from "../gno3d/village-layout.mjs";
import {roomWalls,blocked} from "../gno3d/rooms.mjs";
test("Full town facilities are indoor-only and have a walkable entrance",()=>{assert.equal(villageStations(true).length,STATIONS.length+3);assert.equal(villageStations(false),STATIONS);for(const s of CITY_ROOMS){const h=cityRoom(s),p=cityWorkPoint(s);assert.equal(nearbyFacility(p.x,p.z,2.4,true)?.id,s.id);assert.equal(insideCityWorkArea(s,h.x,h.z+h.front+.6),false);assert.equal(insideCityWorkArea(s,h.x+h.w/2+.1,h.z),false);assert.equal(blocked(h.x,h.z+h.front,roomWalls(h),.38),false);assert.equal(blocked(h.x+h.w/2,h.z,roomWalls(h),.38),true);}});

test("Chef kitchen has a wider entrance and usable production aisle inside village bounds",()=>{
 const s=CITY_ROOMS.find(x=>x.id==="kitchen"),h=cityRoom(s),p=cityWorkPoint(s),walls=roomWalls(h);
 assert.equal(h.w,8);assert.equal(h.d,7.2);assert.equal(h.front,h.d/2);assert.equal(h.doorW,2.8);
 assert.ok(Math.abs(h.x)+h.w/2<26.4);assert.ok(Math.abs(h.z)+h.d/2<26.4);
 for(let z=h.z+h.front+.6;z>=p.z;z-=.1)assert.equal(blocked(h.x,z,walls,.38),false);
 assert.equal(insideCityWorkArea(s,p.x,p.z),true);assert.equal(insideCityWorkArea(s,h.x,h.z+h.front+.1),false);
 assert.match(file("gno3d/village.mjs"),/interior!==room/);
});

test("Full café is a walk-in facility with a shared pantry; legacy café stays outdoors",()=>{
 const cafe=villageStations(true).find(s=>s.id==="well"),legacy=villageStations(false).find(s=>s.id==="well"),h=cityRoom(cafe);
 assert.equal(cafe.room,true);assert.equal(legacy.room,undefined);assert.equal(h.w,9.2);assert.equal(h.d,8.4);
 assert.equal(nearbyFacility(h.x,h.z,2.4,true)?.id,"well");assert.notEqual(nearbyFacility(h.x,h.z+h.front+.65,2.4,true)?.id,"well");
 assert.equal(blocked(h.x,h.z+h.front,roomWalls(h),.38),false);
 assert.match(file("gno3d/village-trade.mjs"),/Café pantry/);assert.match(file("gno3d/village-trade.mjs"),/not available on the current realm/);
});
