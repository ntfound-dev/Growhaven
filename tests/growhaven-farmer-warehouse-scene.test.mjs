import test from "node:test";
import assert from "node:assert/strict";
import {farmerRoads,workspaceRoads} from "../app/professions/farmer/farm-workspaces.mjs";
import {farmRoads} from "../app/world/layout.mjs";
import {FULL_FIELD_SLOTS} from "../app/professions/farmer/build.mjs";
import {ownedRackTools,createFarmerRackReader,carriedFarmerTool} from "../app/professions/farmer/farmer-warehouse-scene.mjs";
import {WORLD_V012_REALM} from "../app/chain/gno-rpc.mjs";
test("single starter plot has one connected branch and no reserve dead ends",()=>{const r=farmerRoads(farmRoads(true),[FULL_FIELD_SLOTS[0]]);assert.equal(r.filter(x=>x.id.startsWith("farmer-north")).length,1);assert.ok(r.every(x=>!x.id.includes("reserve")&&!x.id.includes("meadow")&&!x.id.includes("gate-field")));const branch=r.find(x=>x.id.startsWith("farmer-north"));assert.equal(branch.x,FULL_FIELD_SLOTS[0].x);assert.ok(r.some(x=>x.id==="warehouse"));assert.deepEqual(workspaceRoads("starter",farmRoads(true),[FULL_FIELD_SLOTS[0]]),r);});
test("only owned Farmer tool token IDs are shown, never Rancher equipment",()=>{const m=ownedRackTools([{kind:"hoe",id:7,uses:9},{kind:"milkBucket",id:9},{kind:"sickle",id:0}]);assert.deepEqual([...m.keys()],["hoe"]);assert.equal(m.get("hoe").id,7);});
test("scope changes discard stale equipment reads and reuse one successful snapshot",async()=>{let resolve;const calls=[],views=[];const rpc={queryRealm:(...args)=>{calls.push(args);return new Promise(r=>{resolve=r;});}};const reader=createFarmerRackReader({rpc,parse:x=>x});const p={starter:{state:"CLAIMED",role:"Farmer"},propertyId:4,height:5};const s={realm:WORLD_V012_REALM,account:"a"};const pending=reader.read(p,s,x=>views.push(x));reader.reset();resolve([{id:1}]);await pending;assert.deepEqual(views,[[]]);const current=reader.read(p,s,x=>views.push(x));resolve([{id:2}]);await current;await reader.read(p,s,x=>views.push(x));assert.equal(calls.length,2);assert.deepEqual(views.at(-1),[{id:2}]);});

test("carrying requires an owned usable unlisted NFT, not a fictional inventory item",()=>{const a={id:7,kind:"hoe",uses:9,listed:false};assert.equal(carriedFarmerTool([a],7),a);assert.equal(carriedFarmerTool([a],8),null);assert.equal(carriedFarmerTool([{...a,listed:true}],7),null);assert.equal(carriedFarmerTool([{...a,uses:0}],7),null);assert.equal(carriedFarmerTool([{...a,kind:"milkBucket"}],7),null);});
