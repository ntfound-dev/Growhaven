import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,outdoorServicePoints,gardenSeatPoints,outdoorMapMarkers,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
test("outdoor storage and pickup reuse existing station IDs and only appear with their fixtures",()=>{
 for(const role of ["Chef","Craftsman"]){
  const scene=professionScene(true,true,role.toLowerCase()),placed=estateLandscape(role).filter(p=>fixtureClear(p,scene.roads,[]));
  const points=outdoorServicePoints(role,placed);
  assert.equal(points.length,role==="Chef"?1:2);
  assert.ok(points.some(p=>p.tab==="stock"));
  assert.equal(outdoorMapMarkers(points).length,points.length);
  assert.deepEqual(outdoorServicePoints(role,[]),[]);
  const seats=gardenSeatPoints(role,placed);
  assert.equal(seats.length,role==="Chef"?4:0);
  for(const s of seats){assert.equal(s.kind,"sit");assert.ok(Math.abs(s.x-s.seatX)>.8);}
 }
});
