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
 assert.deepEqual(farmShops(true).map(s=>s.id),["tools","poultry","cafe"]);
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
