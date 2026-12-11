import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
import {rect} from "../../../../app/world/rooms.mjs";
test("estate decoration avoids walking routes, existing furniture and boundary",()=>{for(const id of ["chef","craftsman"]){const s=professionScene(true,true,id),items=estateLandscape(s.estate.role),kept=items.filter(p=>fixtureClear(p,s.roads,[]));assert.ok(kept.length>=5);assert.ok(s.roads.some(r=>r.az===25&&r.ax===0));assert.equal(fixtureClear({x:0,z:17,r:.4},s.roads,[]),false);assert.equal(fixtureClear({x:24.9,z:0,r:1},s.roads,[]),false);const item=kept[0];assert.equal(fixtureClear(item,s.roads,[rect(item.x,item.z,1,1)]),false);}});
