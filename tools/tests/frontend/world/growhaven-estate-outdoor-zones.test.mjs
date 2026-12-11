import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene,estateHomeRoom} from "../../../../app/world/profession-estates.mjs";
import {cityRoom} from "../../../../app/village/village-layout.mjs";
import {rect} from "../../../../app/world/rooms.mjs";
test("distinct outdoor estate landmarks stay clear of main buildings, roads and fountain",()=>{
 for(const [id,kinds] of [["chef",["teaShelter","gardenTable"]],["craftsman",["timberShelter","displayShelter"]]]){
  const scene=professionScene(true,true,id),f=scene.fountain,obstacles=[rect(f.x,f.z,f.r*2,f.r*2),...scene.stations.filter(s=>s.room).map(s=>{const h=s.home?estateHomeRoom(s):cityRoom(s);return rect(h.x,h.z,h.w,h.d);})];
  for(const kind of kinds){const items=estateLandscape(scene.estate.role).filter(p=>p.kind===kind);assert.ok(items.length);for(const p of items)assert.ok(fixtureClear(p,scene.roads,obstacles),id+" "+kind+" "+JSON.stringify(p));}
 }
});
