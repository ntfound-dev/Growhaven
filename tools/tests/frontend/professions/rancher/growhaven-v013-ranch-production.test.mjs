import test from "node:test";
import assert from "node:assert/strict";
import {parseRanchFeed,parseCompost,readRanchProduction,ranchFeedLimit,livestockFeeds} from "../../../../../app/chain/ranch-production-v013.mjs";
import {WORLD_V013_REALM,createRpc} from "../../../../../app/chain/gno-rpc.mjs";
import {worldCall} from "../../../../../app/chain/world-contract.mjs";
const raw=s=>"("+JSON.stringify(s)+" string)",owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
test("feed recipes use exact contract quantities and reject malformed jobs",()=>{
 const f=parseRanchFeed(raw("v1|poultryFeed,6,999|hay,2|poultryFeed,1|cattleFeed,0"));
 assert.equal(f.amount,6);assert.equal(f.stock.hay,2);assert.equal(ranchFeedLimit("poultryFeed",{corn:5,wheat:2}),2);assert.equal(ranchFeedLimit("cattleFeed",{hay:1,corn:4}),0);
 assert.deepEqual(livestockFeeds.cow,{corn:2,grass:2,straw:3,hay:2,cattleFeed:1});
 assert.equal(parseRanchFeed(raw("v1|,0,0|hay,0|poultryFeed,0|cattleFeed,0")).ready,0);
 assert.throws(()=>parseRanchFeed(raw("v1|hay,3,999|hay,0|poultryFeed,0|cattleFeed,0")));
 assert.throws(()=>parseRanchFeed(raw("v1|hay,0,0|hay,0|poultryFeed,0|cattleFeed,0")));
});
test("compost state and scoped reads preserve job and stock",async()=>{
 const c=raw("v1|24|0|2|3|123|4|5"),f=raw("v1|,0,0|hay,0|poultryFeed,0|cattleFeed,0");
 assert.deepEqual(parseCompost(c),{pendingHen:24,pendingCow:0,hen:2,cow:3,ready:123,amount:4,fertilizer:5});assert.throws(()=>parseCompost(raw("v1|25|0|2|3|123|4|5")));assert.throws(()=>parseCompost(raw("v1|0|0|0|0|0|1|0")));
 const p=await readRanchProduction({realm:WORLD_V013_REALM,account:owner},{queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(arg,owner);return method==="CompostState"?c:f;}});assert.equal(p.compost.amount,4);
 assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action:"StartRanchFeed",args:["hay",3]}).messages[0].value.args,["hay","3"]);
 assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action:"StartCompost",args:[2,3]}).messages[0].value.args,["2","3"]);
 assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"StartCompost",args:[4,3]}));
});
