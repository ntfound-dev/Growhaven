import test from "node:test";
import assert from "node:assert/strict";
import {diagnostics} from "../../release-tools/verify/onyx-diagnostics.mjs";
test("numeric diagnostics never echo arbitrary signer strings",()=>{
 const secret="sensitive-phrase-do-not-print";
 const result=diagnostics("failure","out of gas\nGAS USED: 123456\n"+secret);
 assert.deepEqual(result,["Gas used: 123456","Cause: gas execution or network gas limit."]);
 assert.ok(!result.join("").includes(secret));
 assert.deepEqual(diagnostics("failure","insufficient fees; got: 20ugnot required: 40ugnot"),["Required fee (ugnot): 40","Cause: minimum gas fee not met."]);
 assert.deepEqual(diagnostics("failure","max-deposit exceeded"),["Cause: storage deposit ceiling or deposit funding."]);
 assert.deepEqual(diagnostics("balance","data: 123456ugnot"),["Public wallet balance: 123456ugnot"]);
 assert.deepEqual(diagnostics("balance",'data: [{"denom":"ugnot","amount":"42"}]'),["Public wallet balance: 42ugnot"]);
 assert.deepEqual(diagnostics("success","STORAGE FEE: 5000001ugnot\nTOTAL TX COST: 6000001ugnot"),["Storage deposit (ugnot): 5000001","Total cost (ugnot): 6000001"]);
});
