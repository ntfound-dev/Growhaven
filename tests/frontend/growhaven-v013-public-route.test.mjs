import test from "node:test";
import assert from "node:assert/strict";
import {canonicalPublicSearch} from "../../script/frontend/public-release.mjs";
test("production build guard enforces V013 and rejects legacy destinations",()=>{
 assert.equal(new URLSearchParams(canonicalPublicSearch("app/play.html","mode=world-v013&workspace=rancher")).get("mode"),"world-v013");
 assert.equal(new URLSearchParams(canonicalPublicSearch("app/village.html","realm=v013&estate=chef")).get("realm"),"v013");
 assert.equal(new URLSearchParams(canonicalPublicSearch("app/play.html","mode=world-full")).get("mode"),"world-v013");
});

test("historical regression build explicitly isolates V012",()=>{assert.equal(new URLSearchParams(canonicalPublicSearch("app/play.html","mode=world-full","v012")).get("mode"),"world-v012");});
