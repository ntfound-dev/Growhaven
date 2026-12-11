import test from "node:test";
import assert from "node:assert/strict";
import {visitLayout,visitObstacles,visitCollision} from "../../../../../app/world/estate-visit-layout.mjs";
import {RANCH_DISTRICTS,ranchFenceSegments,CHICKEN_GATE,HEN_HOUSE} from "../../../../../app/professions/rancher/ranch-layout.mjs";
test("visitor ranch uses real fence openings and fixture coordinates",()=>{
 const layout=visitLayout("Rancher"),obstacles=visitObstacles(layout);
 assert.deepEqual(layout.fences,RANCH_DISTRICTS.flatMap(ranchFenceSegments));
 assert.ok(layout.fixtures.some(f=>f.kind==="henHouse"&&f.x===HEN_HOUSE.x&&f.z===HEN_HOUSE.z));
 const start={x:CHICKEN_GATE.x,z:CHICKEN_GATE.z-.5},end={x:CHICKEN_GATE.x,z:CHICKEN_GATE.z+.5};
 assert.deepEqual(visitCollision(start,end,obstacles),end);
 const fence={x:CHICKEN_GATE.x+3,z:CHICKEN_GATE.z};
 assert.deepEqual(visitCollision({...fence,z:fence.z-.5},fence,obstacles),{...fence,z:fence.z-.5});
});
