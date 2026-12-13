import test from "node:test";
import assert from "node:assert/strict";
import {UNIFIED_WORLD_REALM,UNIFIED_MARKET_REALM,unifiedReleaseReady,unifiedProductionReady,parseDailyReward,parseDailyRequest,parseStakeState,parseUnifiedCustody,createUnifiedReader} from "../../../app/chain/unified-release.mjs";
import {GROW_REALM,WORLD_V013_REALM,MARKET_V013_REALM} from "../../../app/chain/gno-rpc.mjs";
const q=s=>'("'+s+'" string)';
const owner="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
test("one candidate realm remains inactive, independent of old production",()=>{
 assert.equal(UNIFIED_WORLD_REALM,UNIFIED_MARKET_REALM);
 assert.notEqual(UNIFIED_WORLD_REALM,WORLD_V013_REALM);
 assert.notEqual(UNIFIED_WORLD_REALM,MARKET_V013_REALM);
 assert.equal(unifiedProductionReady(),false);
 const proof={world:UNIFIED_WORLD_REALM,market:UNIFIED_WORLD_REALM,token:GROW_REALM,chain:"onyx-1",status:"live",sourceVerified:true,marketInitialized:true,migrationApproved:true,signingApproved:true,actor:owner,sourceCommit:"a".repeat(40)};
 assert.equal(unifiedReleaseReady(proof),true);
 for(const key of ["sourceVerified","marketInitialized","migrationApproved","signingApproved"])assert.equal(unifiedReleaseReady({...proof,[key]:false}),false);
 assert.equal(unifiedReleaseReady({...proof,market:MARKET_V013_REALM}),false);
 assert.equal(unifiedProductionReady(),false);
});
test("deferred reward distinguishes settled day from individual receipt",()=>{
 assert.deepEqual(parseDailyReward(q("v1|7400|settled|0"),7400),{day:"7400",status:"settled",amount:0,claimable:false,individualReceipt:false});
 assert.equal(parseDailyReward(q("v1|7400|closable|0"),7400).claimable,true);
 assert.equal(parseDailyReward(q("v1|7400|paid|3"),7400).individualReceipt,true);
 assert.throws(()=>parseDailyReward(q("v1|7400|pending|3"),7400));
 assert.throws(()=>parseDailyReward(q("v1|7400|ready|4"),7400));
 assert.throws(()=>parseDailyReward(q("v1|7400|ready|3"),7401));
 assert.equal(parseDailyRequest(q("v1|7400|bread|1|30|3|true|true|true|false")).ready,true);
 assert.throws(()=>parseDailyRequest(q("v1|7400|bread|1|30|3|false|true|true|false")));
});
test("stake and custody preserve exact atomic amounts",()=>{
 assert.equal(parseStakeState(q("v1|10000000|100|604900|true|false")).principal,"10000000");
 assert.throws(()=>parseStakeState(q("v1|10000000|100|604901|true|false")));
 assert.equal(parseUnifiedCustody(q("v1|5000000|2000000|10000000|17000000|0")).staked,"10000000");
 assert.throws(()=>parseUnifiedCustody(q("v1|5000000|2000000|10000000|16000000|0")));
});
test("reader never falls back or conceals failed RPC",async()=>{
 const calls=[];
 const reader=createUnifiedReader(async(...args)=>{calls.push(args);return q("v1|7400|ready|3")});
 assert.equal((await reader.dailyReward(owner,7400)).amount,3);
 assert.deepEqual(calls,[[UNIFIED_WORLD_REALM,"DailyRewardState",[owner,"7400"]]]);
 const failed=createUnifiedReader(async()=>{throw Error("RPC unavailable")});
 await assert.rejects(failed.stake(owner),/RPC unavailable/);
});
