import test from "node:test";
import assert from "node:assert/strict";
import {UNIFIED_WORLD_REALM,UNIFIED_MARKET_REALM,unifiedReleaseReady,unifiedProductionReady,parseDailyReward,parseDailyRequest,parseStakeState,parseUnifiedCustody,createUnifiedReader} from "../../../app/chain/unified-release.mjs";
import {GROW_REALM,WORLD_V013_REALM,MARKET_V013_REALM,createRpc} from "../../../app/chain/gno-rpc.mjs";
import {TOKENOMICS_CANDIDATE_REALM,createTokenomicsReader,parseStakeBonus,parseLampState,parseCoinSupply,parseRewardLifetime,parseSeasonPolicy,parseAirdropCategory,parseInvestorGrant,parseClosedConversion,parseUnifiedCatalog} from "../../../app/chain/unified-release.mjs";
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

test("mature stake stays withdrawable without active bonus",()=>{
 assert.equal(parseStakeState(q("v1|10000000|100|604900|false|true")).withdrawable,true);
 assert.throws(()=>parseStakeState(q("v1|10000000|100|604900|true|true")));
 assert.equal(parseStakeBonus(q("v1|7400|1|false|true")).paid,"1");
 assert.throws(()=>parseStakeBonus(q("v1|7400|1|true|true")));
});
test("lamp and coin state distinguish missing from malformed",()=>{
 assert.equal(parseLampState(q("missing")),null);
 assert.deepEqual(parseLampState(q("v1|1|Farmer||-1|false")),{id:"1",role:"Farmer",area:null,slot:null,active:false});
 assert.equal(parseLampState(q("v1|2|Rancher|barn|2|true")).active,true);
 assert.throws(()=>parseLampState(q("v1|2|Chef|barn|2|true")));
 assert.throws(()=>parseLampState(q("v1|2|Chef||-1|true")));
 assert.equal(parseCoinSupply(q("v1|9007199254740993|1|9007199254740992")).circulating,"9007199254740992");
 assert.throws(()=>parseCoinSupply(q("v1|10|4|5")));
 assert.equal(parseClosedConversion("(false bool)"),false);
});
test("tokenomics reads do not invent claims or exceed policy",()=>{
 assert.equal(parseRewardLifetime(q("v1|40000000000000|100|80|50|30")).outstanding,"30");
 assert.throws(()=>parseRewardLifetime(q("v1|40000000000000|100|101|50|51")));
 assert.equal(parseSeasonPolicy(q("unconfigured")).status,"unconfigured");
 assert.equal(parseSeasonPolicy(q("v1|1|1000|100|10|50|100|"+ "a".repeat(64))).cap,"100");
 assert.throws(()=>parseSeasonPolicy(q("v1|1|1000|1001|0|50|100|"+ "a".repeat(64))));
 assert.equal(parseAirdropCategory(q("v1|1000|800|300")).paid,"300");
 assert.throws(()=>parseAirdropCategory(q("v1|1000|800|900")));
 assert.equal(parseInvestorGrant(q("missing")),null);
 assert.equal(parseInvestorGrant(q("v1|100|100|31104000|93312000|50|25")).available,"25");
 assert.throws(()=>parseInvestorGrant(q("v1|100|100|31104000|93312000|50|51")));
});
test("candidate catalogue version separate from wire version and never signs",()=>{
 const rows=["village-style","adventurer","founder"].map(id=>[id,"cosmetic","",id,5000000,1,"strawHat,1",""].join("|"));
 for(const role of ["Farmer","Rancher","Chef","Craftsman"])for(const tier of ["basic","plus","pro"])rows.push([role.toLowerCase()+"-"+tier,"productive",role,role+" "+tier,15000000,1,"lamp,1",""].join("|"));
 const raw="("+JSON.stringify(["v1|COMING_SOON",...rows].join("\n"))+" string)";
 assert.equal(parseUnifiedCatalog(raw,"(2 int)").version,2);
 assert.equal(parseUnifiedCatalog(raw,"(2 int)").checkoutEnabled,false);
 assert.throws(()=>parseUnifiedCatalog(raw,"(1 int)"));
});
test("actual RPC allowlist isolates unsigned token and world reads",async()=>{
 const expressions=[];
 const rpc=createRpc(async(url,options)=>{
  assert.equal(options.cache,"no-store");
  assert.equal(url.pathname,"/abci_query");
  assert.equal(url.searchParams.get("path"),JSON.stringify("vm/qeval"));
  const data=url.searchParams.get("data");
  assert.match(data,/^0x[0-9a-f]+$/);
  const expr=Buffer.from(data.slice(2),"hex").toString();
  expressions.push(expr);
  return {ok:true,json:async()=>({result:{response:{ResponseBase:{Error:null,Data:Buffer.from(q("missing")).toString("base64")}}}})};
 });
 const token=createTokenomicsReader(rpc.queryRealm);
 assert.equal(await token.airdrop(1,owner),null);
 assert.equal(await createUnifiedReader(rpc.queryRealm).lamp(owner),null);
 assert.deepEqual(expressions,[TOKENOMICS_CANDIDATE_REALM+'.AirdropGrant(1,"'+owner+'")',UNIFIED_WORLD_REALM+'.LampState("'+owner+'")']);
 await assert.rejects(rpc.queryRealm(TOKENOMICS_CANDIDATE_REALM,"ClaimAirdrop",1),/Unsupported/);
 await assert.rejects(rpc.queryRealm(GROW_REALM,"SeasonPolicyState",1),/Unsupported/);
 await assert.rejects(token.airdrop(257,owner));
});
