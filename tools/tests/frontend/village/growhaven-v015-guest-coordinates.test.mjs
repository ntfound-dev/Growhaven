import test from "node:test";
import assert from "node:assert/strict";
import {estateWirePosition,estateGuestPosition} from "../../../../app/world/estate-visit-scene.mjs";
test("estate guest wire coordinates roundtrip within map bounds and reject invalid input",()=>{
 const edge=24.5;
 for(const position of [{x:0,z:0},{x:edge,z:-edge},{x:7,z:-12}]){
  const wire=estateWirePosition(position,edge),decoded=estateGuestPosition(wire,edge);
  assert.ok(Math.abs(position.x-decoded.x)<1e-8&&Math.abs(position.z-decoded.z)<1e-8);
  assert.ok(Math.abs(wire.x)<=11&&Math.abs(wire.z)<=11);
 }
 assert.deepEqual(estateWirePosition({x:99,z:-99},edge),{x:11,z:-11});
 assert.throws(()=>estateGuestPosition({x:12,z:0},edge));
 assert.throws(()=>estateWirePosition({x:NaN,z:0},edge));
});
