import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V012_REALM,WORLD_FULL_REALM,MARKET_V012_REALM,MARKET_V012_ACTOR} from "../../../../app/chain/gno-rpc.mjs";
import {characterV012Call,parseCharacter,parseStarter,validUsername} from "../../../../app/chain/character-v012.mjs";
import {createMarketV012Adapter} from "../../../../app/chain/market-v01-adapter.mjs";
import {marketCall,validateMarketQuote} from "../../../../app/chain/market-v01-contract.mjs";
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

import {createCharacterV012Adapter} from "../../../../app/chain/character-v012.mjs";
test("character onboarding recovers a committed transaction even if Adena never returns its hash",async()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const hash=btoa(String.fromCharCode(...Array(32).fill(9)));let calls=0,memo,scanCount=0;
 const rpc={status:async()=>({chainId:"onyx-1",height:100}),queryRealm:async(_realm,method)=>({CharacterProfile:raw("uncreated"),Snapshot:raw("unclaimed"),Inventory:raw("unclaimed"),StarterPackState:raw("unclaimed"),TutorialState:raw("unclaimed"),StarterPropertyID:"(0 int)",UsernameAvailable:"(true bool)"})[method],scanFarmRequest:async request=>{scanCount++;assert.equal(request.memo,memo);assert.equal(request.message.value.func,"CreateCharacter");assert.equal(request.message.value.caller,a);assert.equal(request.message.value.pkg_path,WORLD_V012_REALM);return {hash,height:101};},transaction:async h=>({hash:h,status:"confirmed",height:101})};
 const wallet={connect:async()=>a,account:async()=>a,supportsBeforeRequest:true,submit:(_a,_r,_c,o)=>{calls++;memo=o.memo;o.beforeRequest();return new Promise(()=>{});}};
 const api=createCharacterV012Adapter({rpc,wallet,storage});const scope=await api.connect();const result=await api.submit(scope,{action:"CreateCharacter",args:["GreenFarm","male",1]},true);assert.equal(result.hash,hash);assert.equal(result.status,"pending");assert.equal(calls,1);assert.equal(scanCount,1);assert.equal(api.pending(scope).state,"hash");assert.equal((await api.receipt(scope)).status,"confirmed");assert.equal(api.pending(scope),null);
});

test("onboarding preflight reads the account once and leaves final signing validation to Adena",async()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 let accountReads=0,statusReads=0,submits=0;
 const rpc={status:async()=>{statusReads++;return {chainId:"onyx-1",height:100};},queryRealm:async(_realm,method)=>({CharacterProfile:raw("uncreated"),Snapshot:raw("unclaimed"),Inventory:raw("unclaimed"),StarterPackState:raw("unclaimed"),TutorialState:raw("unclaimed"),StarterPropertyID:"(0 int)",UsernameAvailable:"(true bool)"})[method]};
 const wallet={connect:async()=>a,account:async()=>{accountReads++;return a;},supportsBeforeRequest:true,submit:async(_a,_r,_c,o)=>{submits++;o.beforeRequest();return btoa(String.fromCharCode(...Array(32).fill(9)));}};
 const api=createCharacterV012Adapter({rpc,wallet,storage});const scope=await api.connect();
 await api.profile(scope);assert.equal(accountReads,1);assert.equal(statusReads,2);
 await api.submit(scope,{action:"CreateCharacter",args:["GreenFarm","male",1]},true);assert.equal(accountReads,2);assert.equal(statusReads,4);assert.equal(submits,1);
 await assert.rejects(api.submit(scope,{action:"CreateCharacter",args:["GreenFarm","male",1]},true),/Resolve pending/);assert.equal(submits,1);
});
