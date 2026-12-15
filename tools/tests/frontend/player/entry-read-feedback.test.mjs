import test from "node:test";
import assert from "node:assert/strict";
import {entryReadFeedback} from "../../../../app/ui/wallet-feedback.mjs";
test("chain failures never request a second approval",()=>{
 for(const stage of ["network","profile"]){
  const result=entryReadFeedback(Object.assign(Error("private provider response"),{code:"RPC_READ_FAILED"}),stage);
  assert.equal(result.readOnly,true);assert.match(result.code,/^ONYX-/);assert.doesNotMatch(result.text,/private provider/);
 }
 assert.equal(entryReadFeedback(Error("Invalid farm overview"),"profile").code,"ONYX-PROFILE-VERIFY");
});
test("wallet read and uncertain approvals use read-only recovery",()=>{
 for(const message of ["Adena network read timed out","Adena account read timed out","Adena did not return a connection decision"]){
  assert.equal(entryReadFeedback(Error(message),"wallet").readOnly,true);
 }
 assert.equal(entryReadFeedback(Error("Adena browser wallet is required"),"wallet").readOnly,false);
});
