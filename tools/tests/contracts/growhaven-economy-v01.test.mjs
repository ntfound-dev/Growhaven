import test from "node:test";
import assert from "node:assert/strict";
import {modelProfit,parity,materialBalance} from "../../script/models/economy-v01-model.mjs";

test("Illustrative equal-profit calibration preserves separate currency costs",()=>{
 const rows=modelProfit();
 assert.deepEqual(rows.map(r=>r.profit),[30000,30000,30000,30000]);
 assert.deepEqual(rows.map(r=>r.coinInputs),[84,0,0,0]);
 assert.deepEqual(rows.map(r=>r.growInputs),[0,90000,96000,48000]);
 assert.deepEqual(parity(rows),{median:30000,withinTarget:true});
});
test("Market stress exposes disparities instead of promising equal income",()=>{
 for(const settings of [{sellThroughBps:8000},{inputCostBps:12000},{coinShadow:3000}]){
  assert.equal(parity(modelProfit(settings)).withinTarget,false);
 }
 assert.ok(modelProfit({sellThroughBps:0}).every(r=>r.profit<0));
 assert.equal(parity(modelProfit({sellThroughBps:0})).withinTarget,false);
 assert.throws(()=>modelProfit({sellThroughBps:10001}),RangeError);
 assert.throws(()=>modelProfit({coinShadow:-1}),RangeError);
});

test("Equal profit fixture is not a closed material market",()=>{
 assert.deepEqual(materialBalance(),{bread:12,corn:21,eggs:30,henManure:15,parts:12,wheat:-24,wood:-24});
});
