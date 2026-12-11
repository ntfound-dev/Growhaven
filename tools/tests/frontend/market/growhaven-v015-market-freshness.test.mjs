import test from "node:test";
import assert from "node:assert/strict";
import {MARKET_V015_REALM,WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
import {assertFreshConversion} from "../../../../app/chain/market-v012-reader.mjs";
import {marketCommand} from "../../../../app/chain/market-v01-contract.mjs";
import {readCoinCafe} from "../../../../app/market/coin-services-v013-ui.mjs";
const command=marketCommand({action:"ConvertCoinV01",args:[1000,"100000","691","0"]},MARKET_V015_REALM);
test("V015 conversion rejects a depleted reserve or changed epoch or used quota",()=>{
 assert.deepEqual(assertFreshConversion(command,{command},MARKET_V015_REALM),command);
 for(const fresh of [null,{command:null},{command:{...command,args:["1000","100000","692","0"]}},{command:{...command,args:["1000","100000","691","100000"]}}])assert.throws(()=>assertFreshConversion(command,fresh,MARKET_V015_REALM),/quote changed/);
});
test("V015 Coin cafe uses candidate realm only",async()=>{
 const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",provider="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",calls=[];
 const data={CafeState:"v1|true|5|100|2|0|0|100",CafeMenu:"v1|bread,5,2,10",CafeQueue:"v1|6|0|100"};
 const rpc={queryRealm:async(realm,method,owner)=>{assert.equal(realm,WORLD_V015_REALM);assert.equal(owner,provider);calls.push(method);return '("'+data[method]+'" string)';}};
 await assert.rejects(readCoinCafe({realm:WORLD_V015_REALM,account},"g1"+"b".repeat(38),rpc),/valid address/);
 assert.equal(calls.length,0);
 const cafe=await readCoinCafe({realm:WORLD_V015_REALM,account},provider,rpc);assert.equal(cafe.menu[0].price,5);assert.equal(cafe.state.open,true);assert.equal(calls.length,3);
});
