import test from "node:test";
import assert from "node:assert/strict";
import {preflightGrowV013,nftQuoteV013} from "../../../app/chain/grow-market-preflight-v013.mjs";
import {WORLD_V013_REALM} from "../../../app/chain/gno-rpc.mjs";
const a="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",b="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",raw=s=>"("+JSON.stringify(s)+" string)";
test("fresh World NFT quote blocks protected and stale listings",async()=>{
 const cases=[["GH_ASSET","beeColony,0"],["GH_TOOL","hammer,0,8,1"],["GH_PROPERTY","fence,0"],["GH_VEHICLE","vehicle,0,5"]];
 for(const [collection,snapshot] of cases){const c={action:"BuyNFT",args:[1,b,collection,2,snapshot,"100000","2000"]};const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(method,"GrowNFTQuote");assert.deepEqual(arg,[b,collection,2]);return raw(snapshot);}};await preflightGrowV013(rpc,a,c);}
 const rpc={queryRealm:async()=>raw("unavailable")};await assert.rejects(preflightGrowV013(rpc,a,{action:"ListNFT",args:["GH_PROPERTY",2,"100000",3600]}));
 assert.throws(()=>nftQuoteV013(raw("starterLand,0"),"GH_PROPERTY"));
 await assert.rejects(preflightGrowV013({queryRealm:async()=>raw("hammer,0,7,1")},a,{action:"BuyNFT",args:[1,b,"GH_TOOL",2,"hammer,0,8,1","100000","2000"]}));
});
test("GROW trade preflight verifies actual stock and order terms",async()=>{
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(method,"GrowCommodityAvailable");assert.deepEqual(arg,[a,"honey",2]);return "(true bool)";}};
 await preflightGrowV013(rpc,a,{action:"ListCommodity",args:["honey",2,"100000",3600]});
 await assert.rejects(preflightGrowV013({queryRealm:async()=>"(false bool)"},a,{action:"ListCommodity",args:["honey",2,"100000",3600]}));
 await assert.rejects(preflightGrowV013(rpc,a,{action:"ListCommodity",args:["wateringCan",1,"100000",3600]}));
 await assert.rejects(preflightGrowV013({queryRealm:async()=>"(false bool)"},a,{action:"CreateGrowOrder",args:["plank",4,"100000",3600,true]}));
});
