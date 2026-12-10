import test from "node:test";
import assert from "node:assert/strict";
import {canonicalPublicSearch} from "../script/public-release.mjs";
test("production build guard preserves explicit V013 and still rejects legacy destinations",()=>{
 assert.equal(new URLSearchParams(canonicalPublicSearch("gno3d/play.html","mode=world-v013&workspace=rancher")).get("mode"),"world-v013");
 assert.equal(new URLSearchParams(canonicalPublicSearch("gno3d/village.html","realm=v013&estate=chef")).get("realm"),"v013");
 assert.equal(new URLSearchParams(canonicalPublicSearch("gno3d/play.html","mode=world-full")).get("mode"),"world-v012");
});
