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
