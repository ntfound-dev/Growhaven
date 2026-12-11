import test from "node:test";
import assert from "node:assert/strict";
import {visitLayout} from "../gno3d/assets/estate-visit-layout.mjs";
import {professionScene} from "../gno3d/profession-estates.mjs";
import {estateLandscape,fixtureClear} from "../gno3d/estate-landscape.mjs";
test("visitor uses the owner's outdoor estate and paving coordinates",()=>{
 for(const role of ["Chef","Craftsman"]){
  const v=visitLayout(role),owner=professionScene(true,true,role.toLowerCase());
  assert.deepEqual(v.estate,owner.estate);assert.deepEqual(v.paved.slice(0,owner.roads.length),owner.roads);
  assert.deepEqual(v.fountain,owner.fountain);
  assert.ok(estateLandscape(role).filter(f=>fixtureClear(f,v.paved,[])).some(f=>f.kind.endsWith("Shelter")));
 }
 assert.equal(visitLayout("Farmer").estate,undefined);
});
