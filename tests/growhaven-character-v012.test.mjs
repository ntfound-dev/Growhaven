import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V012_REALM,WORLD_FULL_REALM,MARKET_V012_REALM,MARKET_V012_ACTOR} from "../gno3d/chain/gno-rpc.mjs";
import {characterV012Call,parseCharacter,parseStarter,validUsername} from "../gno3d/chain/character-v012.mjs";
import {createMarketV012Adapter} from "../gno3d/chain/market-v01-adapter.mjs";
import {marketCall,validateMarketQuote} from "../gno3d/chain/market-v01-contract.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86",b="g17nkc2nq88j7kg8rteg6n7sawjvkq09sqx5kn4s";
const raw=x=>'("'+x+'" string)';
test("V0.1.2 identity and starter scope",()=>{
 assert.equal(validUsername("GreenFarm"),true);assert.equal(validUsername("ADMIN"),false);
 assert.equal(parseCharacter(raw("v1|1|"+a+"|GreenFarm|female|1|100|2592100"),a).gender,"female");
 assert.throws(()=>parseCharacter(raw("v1|1|"+b+"|GreenFarm|female|1|100|2592100"),a));
 assert.equal(parseStarter(raw("v1|AVAILABLE|Chef")).role,"Chef");
 const c={action:"CreateCharacter",args:["GreenFarm","female",1]};
 assert.equal(characterV012Call(a,WORLD_V012_REALM,c).messages[0].value.pkg_path,WORLD_V012_REALM);
 assert.throws(()=>characterV012Call(a,WORLD_FULL_REALM,c));
 assert.throws(()=>characterV012Call(a,WORLD_V012_REALM,{action:"MarketDeliverNFT",args:[]}));
 assert.equal(characterV012Call(a,WORLD_V012_REALM,{action:"Plant",args:[0]}).messages[0].value.pkg_path,WORLD_V012_REALM);
});
test("V0.1.2 market exact actor and NFT nine field quote",async()=>{
 const api=createMarketV012Adapter({wallet:{connect:async()=>a},storage:{getItem:()=>null},rpc:{status:async()=>({chainId:"onyx-1"}),queryRealm:async(realm,method)=>{assert.equal(realm,MARKET_V012_REALM);assert.equal(method,"MarketActor");return raw(MARKET_V012_ACTOR);}}});
 assert.equal((await api.connect()).realm,MARKET_V012_REALM);
 const c={action:"BuyNFT",args:[1,b,"GH_PROPERTY",2,"land,0","100000","2000"]};
 assert.equal(marketCall(a,MARKET_V012_REALM,c).messages[0].value.pkg_path,MARKET_V012_REALM);
 assert.equal(validateMarketQuote(c,raw("v1|1|OPEN|"+b+"|GH_PROPERTY|2|land,0|100000|2000"),1000).action,"BuyNFT");
});
