import test from "node:test";
import assert from "node:assert/strict";
import {outdoorMapMarkers,outdoorProductionPoints,outdoorWorkPoints,estateLandscape} from "../../../../app/world/estate-landscape.mjs";
test("outdoor minimap uses only actual placed work points",()=>{
 for(const role of ["Chef","Craftsman"]){
  const placed=estateLandscape(role),points=[...outdoorWorkPoints(role,placed),...outdoorProductionPoints(role,placed)],markers=outdoorMapMarkers(points);
  assert.equal(markers.length,points.length);assert.equal(new Set(markers.map(p=>p.id)).size,points.length);
  for(const p of markers){const point=points.find(x=>x.id===p.id);assert.equal(p.x,point.x);assert.equal(p.z,point.z);assert.ok(p.label.length<=8);}
  assert.deepEqual(outdoorMapMarkers([]),[]);
 }
});
