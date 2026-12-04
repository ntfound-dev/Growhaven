import test from "node:test";
import assert from "node:assert/strict";
import {auditTarget} from "../script/audit-onyx-deployments.mjs";
test("absent and inert do not execute realm or read source",async()=>{
 for(const status of ["absent","inert"]){
  const result=await auditTarget("grow",{queryFn:async(endpoint)=>{assert.equal(endpoint,"vm/qpkgmeta_json");return JSON.stringify({status});},sourceFiles:()=>{throw Error("unexpected source read");}});
  assert.equal(result.status,status);assert.equal(result.source,"not checked");
 }
});
test("live GROW inventory verifies known bytes and supply without signing",async()=>{
 const queryFn=async(endpoint,data)=>{
  if(endpoint==="vm/qpkgmeta_json")return '{"status":"live"}';
  if(endpoint==="vm/qfile")return "source";
  if(data.endsWith(".TotalSupply()"))return "(100000000000000 int64)";
  if(data.endsWith(".PresaleState()"))return '("v1|0|0|0|0" string)';
  throw Error("unexpected query");
 };
 const result=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","source"]]});
 assert.equal(result.source,"listed source bytes match");assert.equal(result.read,"verified");
 assert.equal(result.totalSupply,"(100000000000000 int64)");
 const mismatch=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","changed"]]});
 assert.deepEqual(mismatch.mismatches,["token.gno"]);
 await assert.rejects(auditTarget("other"),/Unknown/);
});
