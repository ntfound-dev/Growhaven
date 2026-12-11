import test from "node:test";import assert from "node:assert/strict";
import {landscapeDetailSites} from "../../../app/world/landscape-detail.mjs";
import {LANDSCAPES,shoreRadius,angularDistance} from "../../../app/world/landscape-profile.mjs";
test("regional scenery is distinct, deterministic, and outside playable land",()=>{
 for(const role of Object.keys(LANDSCAPES)){const p=LANDSCAPES[role],sites=landscapeDetailSites(role,26);
  assert.deepEqual(sites,landscapeDetailSites(role,26));assert.ok(sites.length>20&&sites.length<=72);
  for(const s of sites){assert.ok(Math.max(Math.abs(s.x),Math.abs(s.z))>27.7);if(p.water&&angularDistance(Math.atan2(s.z,s.x),p.water.angle)<p.water.half)assert.ok(Math.hypot(s.x,s.z)<=shoreRadius(p.water,Math.atan2(s.z,s.x))-1.5);}
 }
 for(const [role,kind] of [["farmer","crop"],["rancher","brush"],["chef","flower"],["craftsman","rock"],["village","flower"]])assert.ok(landscapeDetailSites(role,26).some(s=>s.kind===kind));
});
