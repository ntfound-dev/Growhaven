import test from "node:test";
import assert from "node:assert/strict";
import {ECOSYSTEM_BUDGET_BPS,replayEcosystemJournal} from "../../../server/funding-ledger.mjs";
const asset="chain:example-mainnet:project-token-id";
const base=(eventId,extra)=>({eventId,at:200,custodyAccount:"platform-custody",asset,decimals:6,testnet:false,approvedBy:"finance",verifiedBy:"reviewer",evidence:"private-evidence",...extra});
const receipt=(extra={})=>base("r1",{type:"receipt",source:"platform-pack-sale",platformOwned:true,unrestricted:true,settled:true,terms:"sale-terms",receivedAt:100,movementRef:"chain:tx:1",amount:"10001",...extra});
const deductions={refunds:"100",liabilities:"200",taxes:"300",essentialCosts:"400",minimumReserve:"1000"};
const close=(extra={})=>base("c1",{type:"close",periodStart:90,periodEnd:150,receiptIds:["r1"],reconciliationRef:"close:1",deductions,...extra});
const funding={type:"receipt",eventId:"fund1",accountId:"investor",at:50,approvedBy:"finance",verifiedBy:"reviewer",evidence:"evidence",source:"investor-token",terms:"terms",movementRef:"chain:tx:1",asset,decimals:6,testnet:false,amount:"100"};
test("surplus allocation reconciles exact integer deductions and retained dust",()=>{
 assert.equal(Object.values(ECOSYSTEM_BUDGET_BPS).reduce((a,b)=>a+b,0),10000);
 const result=replayEcosystemJournal([],[receipt(),close()],{canonicalGrowAsset:asset});
 const p=result.closedPeriods[0];
 assert.equal(p.gross,"10001");assert.equal(p.deducted,"2000");assert.equal(p.netSurplus,"8001");
 assert.deepEqual(p.budgets,{buyback_burn:"4800",development_operations:"1600",liquidity:"800",community:"800"});
 assert.equal(p.roundingReserve,"1");assert.equal(p.directFounder,"0");assert.equal(p.burnMode,"direct-burn");
 assert.equal(result.executionAuthorized,false);assert.equal(p.executionAuthorized,false);assert.equal(result.unclosedReceipts,0);
});
test("fundraising, escrow, gross player volume, LP and testnet cannot become surplus",()=>{
 for(const source of ["presale-release","investor-token","grant-tranche","player-market-volume","stake","user-lp","escrow","treasury-release"])
  assert.throws(()=>replayEcosystemJournal([],[receipt({source})]),/ineligible/);
 for(const k of ["platformOwned","unrestricted","settled"])
  assert.throws(()=>replayEcosystemJournal([],[receipt({[k]:false})]),/ineligible/);
 assert.throws(()=>replayEcosystemJournal([],[receipt({testnet:true})]),/non-testnet/);
 assert.throws(()=>replayEcosystemJournal([],[receipt({asset:"chain:world:coin"})]),/Coin/);
 assert.throws(()=>replayEcosystemJournal([funding],[receipt()]),/duplicate external/);
});
test("close includes all receipts of one custody account, asset and period",()=>{
 const second=receipt({eventId:"r2",movementRef:"chain:tx:2"});
 assert.throws(()=>replayEcosystemJournal([],[receipt(),second,close()]),/complete receipt/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),second,close({receiptIds:["r1","r1"]})]),/duplicate receipt/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close({asset:"fiat:USD",decimals:2})]),/complete receipt/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close({custodyAccount:"player-escrow"})]),/complete receipt/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close({decimals:2})]),/decimal/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close(),second]),/closed period/);
 const result=replayEcosystemJournal([],[receipt(),second,close({receiptIds:["r1","r2"]})]);
 assert.equal(result.closedPeriods[0].gross,"20002");
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close(),close({eventId:"c2",reconciliationRef:"close:2"})]),/overlapping/);
});
test("no distribution if deficits, no inferred token identity or execution",()=>{
 const result=replayEcosystemJournal([],[receipt({amount:"1000"}),close()]);
 const p=result.closedPeriods[0];
 assert.equal(p.netSurplus,"0");assert.equal(p.deficit,"1000");assert.equal(p.budgets.buyback_burn,"0");assert.equal(p.burnMode,"identity-unverified");
 const market=replayEcosystemJournal([],[receipt(),close()],{canonicalGrowAsset:"chain:example-mainnet:canonical-grow"});
 assert.equal(market.closedPeriods[0].burnMode,"market-buyback-burn");assert.equal(market.executionAuthorized,false);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close({deductions:{refunds:"0"}})]),/deductions/);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),close({deductions:{...deductions,refunds:"-1"}})]),/amount/);
});
test("receipt replay, independent approval and exact amounts",()=>{
 assert.throws(()=>replayEcosystemJournal([],[receipt(),receipt({eventId:"r2"})]),/duplicate external/);
 assert.throws(()=>replayEcosystemJournal([],[receipt({verifiedBy:"finance"})]),/independent/);
 const events=[receipt({amount:"9007199254740993"}),close()];
 const copy=JSON.stringify(events);
 assert.equal(replayEcosystemJournal([],events).closedPeriods[0].gross,"9007199254740993");
 assert.deepEqual(replayEcosystemJournal([],events),replayEcosystemJournal([],events));
 assert.equal(JSON.stringify(events),copy);
 assert.equal(replayEcosystemJournal([],[receipt()]).unclosedReceipts,1);
 assert.throws(()=>replayEcosystemJournal([],[receipt(),base("buy",{type:"buyback"})]),/unknown ecosystem/);
});
