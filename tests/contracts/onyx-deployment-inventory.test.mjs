import test from "node:test";
import assert from "node:assert/strict";
import {auditTarget,readInventoryRpc} from "../../release-tools/verify/audit-onyx-deployments.mjs";
import {assertGrowSource,assertGrowStage} from "../../release-tools/verify/check-grow-source.mjs";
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
  if(data.endsWith(".RegistryKey()"))return '("gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow.GROW" string)';
  throw Error("unexpected query");
 };
 const result=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","source"]]});
 assert.equal(result.source,"listed source bytes match");assert.equal(result.read,"verified");
 assert.equal(result.totalSupply,"(100000000000000 int64)");
 assert.equal(result.tokenReadiness,"ready");
 assertGrowSource(result,{requireInitialized:true});
 const mismatch=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","changed"]]});
 assert.deepEqual(mismatch.mismatches,["token.gno"]);
 assert.throws(()=>assertGrowSource(mismatch,{requireInitialized:true}),/proof unavailable/);
 await assert.rejects(auditTarget("other"),/Unknown/);
});

test("World Full rejects uninitialized, unregistered and inconsistent GROW dependency",async()=>{
 const realm="gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";
 const fixed="(100000000000000 int64)",zero="(0 int64)",empty='("" string)',key='("'+realm+'.GROW" string)';
 for(const [supply,registry,registered,expected] of [
  [zero,empty,null,"uninitialized"],
  [zero,"( string)",null,"uninitialized"],
  [fixed,"( string)",null,"unregistered"],
  ["(1 int64)","( string)",null,"inconsistent"],
  [zero,"(  string)",null,"inconsistent"],
  [fixed,"(nil string)",null,"inconsistent"],
  [fixed,empty,null,"unregistered"],
  [zero,key,null,"inconsistent"],
  ["(1 int64)",empty,null,"inconsistent"],
  [fixed,'("wrong.GROW" string)',null,"inconsistent"],
  [fixed,key,zero,"inconsistent"],
  [fixed,key,fixed,"ready"],
 ]){
  let registryReads=0;
  const queryFn=async(endpoint,data)=>{
   if(endpoint==="vm/qpkgmeta_json")return '{"status":"live"}';
   if(endpoint==="vm/qfile")return "source";
   if(data===realm+".TotalSupply()")return supply;
   if(data===realm+".RegistryKey()")return registry;
   if(data===realm+".PresaleState()")return '("v1|0|0|0|0" string)';
   if(data==='gno.land/r/nt/grc20reg/v0.Get("'+realm+'.GROW").TotalSupply()'){registryReads++;return registered;}
   throw Error("unexpected query");
  };
  const r=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","source"]]});
  assert.equal(r.tokenReadiness,expected);
  assert.equal(registryReads,registered===null?0:1);
  if(expected==="ready")assertGrowSource(r,{requireInitialized:true});
  else assert.throws(()=>assertGrowSource(r,{requireInitialized:true}));
  if(expected==="uninitialized"||expected==="unregistered")assertGrowSource(r);
  if(expected==="inconsistent")assert.throws(()=>assertGrowSource(r));
 }
});

test("live source mismatch and query failure retain distinct public diagnostics",async()=>{
 const queryFn=async(endpoint,data)=>{
  if(endpoint==="vm/qpkgmeta_json")return '{"status":"live"}';
  if(endpoint==="vm/qfile"){
   if(data.endsWith("/missing.gno"))throw Error("not found");
   return "different";
  }
  throw Error("read unavailable");
 };
 const r=await auditTarget("grow",{queryFn,sourceFiles:async()=>[["token.gno","source"],["missing.gno","source"]]});
 assert.equal(r.status,"live");
 assert.deepEqual(r.mismatches,["token.gno","missing.gno"]);
 assert.equal(r.sourceFailures[0].reason,"byte mismatch");
 assert.equal(r.sourceFailures[0].expectedBytes,6);
 assert.equal(r.sourceFailures[0].actualBytes,9);
 assert.equal(r.sourceFailures[1].reason,"qfile unavailable");
 assert.equal(r.readFailure,"TotalSupply()");
 assert.throws(()=>assertGrowSource(r),/source proof unavailable/);
 const inert={status:"inert",source:"not checked",read:"not checked"};
 assert.throws(()=>assertGrowSource(inert),/package not live: inert/);
});

test("controller pre/post stages cannot be skipped",()=>{
 for(const state of ["uninitialized","unregistered","ready","inconsistent"]){
  const r={status:"live",source:"listed source bytes match",read:"verified",tokenReadiness:state};
  for(const stage of ["uninitialized","unregistered","ready"]){
   if(stage===state)assertGrowStage(r,stage);else assert.throws(()=>assertGrowStage(r,stage));
  }
 }
});

test("World Full checks immutable historical manifest, never candidate source",async()=>{
 const files=[];
 const result=await auditTarget("world_full",{
  sourceFiles:()=>{throw Error("candidate source must not be used");},
  queryFn:async(endpoint,data)=>{
   if(endpoint==="vm/qpkgmeta_json")return '{"status":"live"}';
   if(endpoint==="vm/qfile"){files.push(data.split("/").at(-1));return "tampered";}
   if(data.endsWith(".TotalSupply()"))return "(0 int64)";
   return "(0 int)";
  }
 });
 assert.equal(result.sourceBaseline,"historical deployed World Full manifest");
 assert.equal(result.candidateSourceNotCompared,true);
 assert.equal(files.length,12);
 assert.ok(!files.some(f=>f.startsWith("v01-")));
 assert.equal(result.mismatches.length,12);
 assert.equal(result.sourceFailures[0].reason,"historical blob mismatch");
 assert.equal(result.source,"mismatch or unavailable");
});

test("inventory retries transient read failures once, never accepts missing proof",async()=>{
 let calls=0,delays=0;
 const reply={ok:true,json:async()=>({result:{height:"1"}})};
 const transient=await readInventoryRpc("status",{},{
  fetchFn:async()=>{if(++calls===1)throw new DOMException("timeout","TimeoutError");return reply;},
  delay:async()=>{delays++;}
 });
 assert.deepEqual(transient,{height:"1"});assert.equal(calls,2);assert.equal(delays,1);
 calls=0;
 await assert.rejects(readInventoryRpc("abci_query",{},{
  fetchFn:async()=>{calls++;return {ok:false,status:503};},delay:async()=>{}
 }),/HTTP 503/);assert.equal(calls,2);
 calls=0;
 await assert.rejects(readInventoryRpc("status",{},{
  fetchFn:async()=>{calls++;return {ok:false,status:403};},delay:async()=>{}
 }),/HTTP 403/);assert.equal(calls,1);
 calls=0;
 await assert.rejects(readInventoryRpc("broadcast_tx_commit",{},{
  fetchFn:async()=>{calls++;return reply;}
 }),/read-only/);assert.equal(calls,0);
});
