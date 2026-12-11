import test from "node:test";
import assert from "node:assert/strict";
import {parseMarketPageV012,formatMicro} from "../../../../app/chain/market-v012-reader.mjs";
const a="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86";
const raw=s=>"("+JSON.stringify(s)+" string)";
test("GROW pages preserve exact quotes and reject malformed data",()=>{
 const page=parseMarketPageV012(raw("v1|2\nv1|1|OPEN|"+a+"|wheat|2|100000|2000"),"goods");
 assert.equal(page.rows[0].command.args[4],"100000");assert.equal(page.next,2);
 assert.equal(formatMicro("100000"),"0.1");
 assert.equal(parseMarketPageV012(raw("v1|0"),"nft").rows.length,0);
 assert.throws(()=>parseMarketPageV012(raw("v1|0\nv1|1|SOLD|"+a+"|wheat|2|100000|2000"),"goods"));
});
