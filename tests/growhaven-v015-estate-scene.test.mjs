import test from "node:test";
import assert from "node:assert/strict";
import {validVisitScene,visitCells,visitMove} from "../gno3d/assets/estate-visit-scene.mjs";
import {WORLD_V015_REALM} from "../gno3d/chain/onboarding-v015.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",owner="g1"+"a".repeat(38);
const view={realm:WORLD_V015_REALM,visitor:account,owner,access:"visitor",canProduce:false,role:"Farmer",height:123,visual:{plots:[{item:"wheat"},{item:"tomato"}]}};
test("visitor scene accepts only matching read-only scope",()=>{
 assert.equal(validVisitScene(view,account,owner),true);
 for(const patch of [{canProduce:true},{access:"owner"},{realm:"legacy"},{visitor:owner},{owner:account},{height:0},{role:"Chef"}])assert.equal(validVisitScene({...view,...patch},account,owner),false);
 assert.equal(validVisitScene(view,owner,owner),false);
});
test("snapshot layout contains only provided entries and movement is bounded",()=>{
 assert.deepEqual(visitCells(view).map(v=>v.entry.item),["wheat","tomato"]);
 assert.deepEqual(visitCells({...view,visual:{plots:[]}}),[]);
 assert.deepEqual(visitMove({x:12,z:0},{x:1,y:0},1,12),{x:12,z:0});
 assert.deepEqual(visitMove({x:0,z:0},{x:0,y:1},.05,12),{x:0,z:.2});
});
