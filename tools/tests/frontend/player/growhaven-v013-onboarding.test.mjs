import test from "node:test";
import assert from "node:assert/strict";
import {characterV012Call,validReferralCode,createCharacterV013Adapter} from "../../../../app/chain/character-v012.mjs";
import {WORLD_V012_REALM,WORLD_V013_REALM,MARKET_V013_REALM,MARKET_V013_ACTOR} from "../../../../app/chain/gno-rpc.mjs";
import {readMarketPageV013} from "../../../../app/chain/market-v012-reader.mjs";
import {parseReferralProfile,parseReferralHistory,inviteLink} from "../../../../app/chain/referral-v013.mjs";
const owner="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86";
const raw=s=>"("+JSON.stringify(s)+" string)";
test("referral registration uses only V013, supports optional invite",()=>{
 const c={action:"CreateCharacterWithReferral",args:["NewFarmer","female",1,"GH-1"]};
 assert.equal(characterV012Call(owner,WORLD_V013_REALM,c).messages[0].value.pkg_path,WORLD_V013_REALM);
 assert.throws(()=>characterV012Call(owner,WORLD_V012_REALM,c));
 assert.equal(validReferralCode("GH-01"),false);assert.equal(validReferralCode("GH-1000000001"),false);
 assert.equal(characterV012Call(owner,WORLD_V013_REALM,{action:"CreateCharacter",args:c.args.slice(0,3)}).messages[0].value.func,"CreateCharacter");
});
test("V013 onboarding connects without legacy realm",async()=>{
 const api=createCharacterV013Adapter({rpc:{status:async()=>({chainId:"onyx-1"})},wallet:{connect:async()=>owner},storage:{getItem:()=>null}});
 assert.equal((await api.connect()).realm,WORLD_V013_REALM);
});
test("referral history has bounded verified pagination",()=>{
 assert.equal(parseReferralProfile(raw("v1|2|GH-2|1|Pending|1")).code,"GH-2");
 assert.throws(()=>parseReferralProfile(raw("v1|2|GH-3|1|Pending|1")));
 const page=parseReferralHistory(raw("v1|1|0|3,Rewarded,100"),0);
 assert.equal(page.rows[0].status,"Rewarded");
 assert.equal(inviteLink("GH-2","https://growhaven-pi.vercel.app/?other=1"),"https://growhaven-pi.vercel.app/?ref=GH-2#account-setup");
});
test("market V013 reads only verified actor and realm",async()=>{
 const calls=[];const rpc={status:async()=>({chainId:"onyx-1"}),queryRealm:async(realm,fn)=>{calls.push([realm,fn]);return fn==="MarketActor"?raw(MARKET_V013_ACTOR):raw("v1|0");}};
 assert.deepEqual(await readMarketPageV013("nft",1,rpc),{next:0,rows:[]});
 assert.deepEqual(calls,[[MARKET_V013_REALM,"MarketActor"],[MARKET_V013_REALM,"NFTListings"]]);
});
