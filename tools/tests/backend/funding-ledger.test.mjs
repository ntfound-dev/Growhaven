import test from "node:test";
import assert from "node:assert/strict";
import {FUND_BUDGET_BPS,replayFundingJournal} from "../../../server/funding-ledger.mjs";
const entry=(eventId,fields)=>({eventId,at:100,accountId:"account-a",approvedBy:"approver",verifiedBy:"verifier",evidence:"private-evidence",...fields});
const receipt=(fields={})=>entry("r1",{type:"receipt",source:"presale-release",asset:"chain:onyx-1:ugnot",decimals:6,testnet:true,terms:"agreement",movementRef:"onyx:tx:0",amount:"10001",...fields});
const reserve=(fields={})=>entry("o1",{type:"reserve",obligationId:"invoice-a",category:"development",amount:"1000",...fields});
const settle=(fields={})=>entry("s1",{type:"settle",obligationId:"invoice-a",movementRef:"payment:0",amount:"600",...fields});
test("fixed funding budgets and exact accounting",()=>{
  for(const policy of Object.values(FUND_BUDGET_BPS)) assert.equal(Object.values(policy).reduce((a,b)=>a+b,0),10000);
  const [a]=replayFundingJournal([receipt(),reserve(),settle(),entry("release",{type:"release",obligationId:"invoice-a",amount:"400"})]);
  assert.equal(a.received,"10001");assert.equal(a.cashBalance,"9401");assert.equal(a.reserved,"0");
  assert.equal(a.categories.development.allocated,"4000");assert.equal(a.categories.development.available,"3400");
  assert.equal(a.categories.rounding_reserve.allocated,"1");assert.equal(a.spent,"600");
});
test("no escrow, promises, game Coin or mainnet presale in receipt accounting",()=>{
  for(const source of ["presale-escrow","grant-promised","stake","user-lp","ecosystem-revenue","treasury"])
    assert.throws(()=>replayFundingJournal([receipt({source})]),/ineligible/);
  assert.throws(()=>replayFundingJournal([receipt({testnet:false})]),/testnet/);
  assert.throws(()=>replayFundingJournal([receipt({source:"investor-equity",asset:"chain:world:coin"})]),/Coin/);
  assert.throws(()=>replayFundingJournal([receipt({asset:"fiat:USD"})]),/mismatch/);
});
test("receipt, approval and payment replay protection",()=>{
  assert.throws(()=>replayFundingJournal([receipt({verifiedBy:"approver"})]),/independent/);
  assert.throws(()=>replayFundingJournal([receipt(),receipt({eventId:"r2",accountId:"b",source:"investor-equity"})]),/duplicate external/);
  assert.throws(()=>replayFundingJournal([receipt(),reserve(),settle(),settle({eventId:"s2",amount:"200"})]),/duplicate external/);
  assert.throws(()=>replayFundingJournal([receipt(),reserve(),reserve({eventId:"o2"})]),/duplicate obligation/);
  assert.throws(()=>replayFundingJournal([receipt(),reserve(),settle({amount:"1001"})]),/obligation unavailable/);
});
test("grant requires program-specific terms and approved categories",()=>{
  const g=receipt({source:"grant-tranche",asset:"fiat:IDR",testnet:false,decimals:0});
  assert.throws(()=>replayFundingJournal([g]),/explicit grant/);
  assert.throws(()=>replayFundingJournal([{...g,budgetBps:{buyback:10000}}]),/invalid grant/);
  assert.throws(()=>replayFundingJournal([{...g,budgetBps:{development:9000}}]),/sum/);
  const [a]=replayFundingJournal([{...g,budgetBps:{security:10000}}]);
  assert.equal(a.categories.security.allocated,"10001");
  assert.throws(()=>replayFundingJournal([{...g,budgetBps:{security:10000}},reserve()]),/not approved/);
});
test("restrictions and returns never consume committed amounts or another receipt",()=>{
  const b=receipt({eventId:"r2",accountId:"b",source:"investor-equity",movementRef:"bank:1",asset:"fiat:USD",testnet:false,decimals:2});
  const events=[receipt(),b,reserve()];
  assert.throws(()=>replayFundingJournal([...events,settle({accountId:"b"})]),/obligation unavailable/);
  const ret=entry("ret",{type:"return",amount:"3001",movementRef:"refund:1",parts:[{category:"development",amount:"3001"}]});
  assert.throws(()=>replayFundingJournal([...events,ret]),/return exceeds/);
  const [a,other]=replayFundingJournal([...events,{...ret,amount:"3001",parts:[{category:"development",amount:"3000"},{category:"rounding_reserve",amount:"1"}]}]);
  assert.equal(a.cashBalance,"7000");assert.equal(a.reserved,"1000");assert.equal(other.cashBalance,"10001");
  assert.equal(other.fund,"investor");
});
test("atomic integers, immutable input, and deterministic replay",()=>{
  const e=receipt({amount:"9007199254740993"});
  const before=JSON.stringify(e);
  assert.equal(replayFundingJournal([e])[0].received,e.amount);
  assert.equal(JSON.stringify(e),before);
  assert.deepEqual(replayFundingJournal([e]),replayFundingJournal([e]));
  for(const value of [1,"0","1.5","-1","01","9223372036854775808"])
    assert.throws(()=>replayFundingJournal([receipt({amount:value})]),/amount/);
  assert.throws(()=>replayFundingJournal([receipt(),reserve({category:"rounding_reserve"})]),/budget unavailable/);
});
