import test from "node:test";import assert from "node:assert/strict";
import {budget,buildRewardTree} from "../../script/models/grow-reward-tree.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",b="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",c="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5";
test("Merkle-sum builder matches Gno fixture and rejects invalid grants",()=>{
 const rows=[{player:b,amount:"200000000"},{player:a,amount:"100000000"}];
 const t=buildRewardTree(2,rows);
 assert.equal(t.root,"c07301c1af035e952bc59d44a0b28e12c49a3319d65775e959ef7802b31d7e32");
 assert.equal(t.total,"300000000");assert.equal(t.proofAt(0).proof,"R:200000000:a818746082293fc58316ecb7cd9b9f4c8d286db271827b21b441428751bc6cd0");
 assert.equal(t.proofAt(1).proof,"L:100000000:4946826e1622585b1d7347afae92521398cbeb3273cbb29926d446a4a33be702");
 assert.equal(buildRewardTree(2,rows.slice().reverse()).root,t.root);
 assert.notEqual(buildRewardTree(3,rows).root,t.root);
 assert.equal(buildRewardTree(2,[rows[0]]).proofAt(0).proof,"");
 const odd=buildRewardTree(2,[...rows,{player:c,amount:"1"}]);assert.equal(odd.count,3);assert.equal(odd.total,"300000001");assert.equal(odd.proofAt(2).proof.split(",").length,1);
 for(const bad of [[rows[0],rows[0]],[{player:a,amount:"500000001"}],[{player:a,amount:"01"}],[{player:a.slice(0,-1)+"q",amount:"1"}]])assert.throws(()=>buildRewardTree(2,bad));
 assert.throws(()=>t.proofAt(2));assert.throws(()=>budget(61));
 assert.equal(Array.from({length:60},(_,i)=>budget(i+1)).reduce((x,y)=>x+y,0n),40_000_000_000_000n);
});
