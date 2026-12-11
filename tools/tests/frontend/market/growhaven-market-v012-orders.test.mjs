import test from "node:test";
import assert from "node:assert/strict";
import {activeOrderActions} from "../../../../app/chain/market-v012-reader.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86",b="g17nkc2nq88j7kg8rteg6n7sawjvkq09sqx5kn4s";
const raw=s=>"("+JSON.stringify(s)+" string)";
test("accepted request recovery exposes only participant actions",()=>{const r=raw("v1|1|ACCEPTED|"+a+"|"+b+"|parts|2|100000|2000|true");assert.deepEqual(activeOrderActions(r,b,1000).actions.map(x=>x.action),["DeliverGrowOrder","ReleaseGrowOrder"]);assert.equal(activeOrderActions(r,a,1000).actions.length,0);assert.equal(activeOrderActions(r,a,2000).actions[0].action,"ExpireGrowOrder");});
