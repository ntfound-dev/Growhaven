import test from "node:test";
import assert from "node:assert/strict";
import {GROW_REALM,GROW_MAX,parseGrowAmount,parsePresaleState,parsePresaleDecision,parseSaleGrant,growCall,validatePresaleQuote} from "../../../../app/chain/grow-contract.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
test("exact GROW and native int64 reads",()=>{
 assert.equal(parseGrowAmount("(100000000000000 int64)",GROW_MAX),GROW_MAX);
 assert.equal(parseGrowAmount("(9223372036854775807 int64)"),9223372036854775807n);
 for(const bad of ["(9223372036854775808 int64)","(-1 int64)","(01 int64)","(1 int)"])assert.throws(()=>parseGrowAmount(bad));
});
test("strict versioned presale and vesting accounting",()=>{
 const s=parsePresaleState('("v1|100|100|2000000000|1700" string)');
 assert.equal(validatePresaleQuote(s,"7",700n),"700");
 for(const q of [0n,699n,701n,700])assert.throws(()=>validatePresaleQuote(s,"7",q));
 assert.throws(()=>validatePresaleQuote(s,"101",10100n));
 assert.equal(parsePresaleDecision("(2 int)"),"canceled");
 assert.throws(()=>parsePresaleDecision("(3 int)"));
 assert.equal(parseSaleGrant('("missing" string)'),null);
 assert.deepEqual(parseSaleGrant('("v1|10000000|1000000|2000000" string)'),{total:10000000n,released:1000000n,available:2000000n});
 assert.throws(()=>parseSaleGrant('("v1|10|8|3" string)'));
 assert.throws(()=>parsePresaleState('("v1|0|1|0|0" string)'));
});
test("candidate payload binds the exact native send to quoted payment",()=>{
 const v=growCall(a,GROW_REALM,{action:"BuyPresale",args:["7","700"]}).messages[0].value;
 assert.deepEqual(v,{caller:a,send:"700ugnot",pkg_path:GROW_REALM,func:"BuyPresale",args:["7","700"]});
 assert.equal(growCall(a,GROW_REALM,{action:"RefundPresale",args:[]}).messages[0].value.send,"");
 assert.equal(growCall(a,GROW_REALM,{action:"ClaimSale",args:["public_presale"]}).messages[0].value.send,"");
 for(const c of [{action:"BuyPresale",args:["7","700ugnot"]},{action:"BuyPresale",args:["7",700]},{action:"BuyPresale",args:["0","700"]},{action:"BuyPresale",args:["7","700","extra"]},{action:"ReleasePresaleProceeds",args:[]},{action:"ClaimSale",args:["private_investor"]},{action:"RefundPresale",args:["1"]}])assert.throws(()=>growCall(a,GROW_REALM,c));
 assert.throws(()=>growCall(a,GROW_REALM+"/fake",{action:"RefundPresale",args:[]}));
});
