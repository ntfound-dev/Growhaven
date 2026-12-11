import test from "node:test";
import assert from "node:assert/strict";
import {parseRankedLeaderboard} from "../../../../app/chain/ranking-v013.mjs";
import {parseReferralRewards} from "../../../../app/chain/referral-v013.mjs";
import {getReferralView} from "../../../../app/chain/referral-view.mjs";
import {WORLD_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86",raw=s=>"("+JSON.stringify(s)+" string)";
test("ranked cash flow is signed and integer exact",()=>{const p=parseRankedLeaderboard(raw("v1|1|"+a+",-10,1,GreenFarm,female,1,Chef"),"Weekly Earnings");assert.equal(p.rows[0].points,"-10");assert.equal(p.rows[0].name,"GreenFarm");assert.throws(()=>parseRankedLeaderboard(raw("v1|1|"+a+",-10,1,GreenFarm,female,1,Chef"),"Chef"));});
test("referral view reports only on-chain rewards",()=>{const w=parseReferralRewards(raw("v1|10|2|10|true|0|0|false|true|true"));const m=getReferralView({realm:WORLD_V013_REALM,account:a,referral:{profile:{code:"GH-2"},total:15,rows:[]},rewards:w,base:"https://growhaven-pi.vercel.app/"});assert.equal(m.invite.qualified,10);assert.equal(m.invite.registered,15);assert.equal(m.invite.pending,null);assert.equal(m.invite.link,"https://growhaven-pi.vercel.app/?ref=GH-2#account-setup");assert.equal(getReferralView().available,false);});
