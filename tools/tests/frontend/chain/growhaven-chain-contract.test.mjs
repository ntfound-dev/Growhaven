import test from "node:test";
import assert from "node:assert/strict";
import {chainScope,scopeKey,farmCommand,networkReceipt,validateAdapter} from "../../../../app/chain/contract.mjs";
import {createGnoAdapter} from "../../../../app/chain/gno.mjs";
import {fresh,load} from "../../fixtures/retired-frontend/farm-model.mjs";
test("chain, realm and account remain separate namespaces",()=>{
 const s=chainScope("test-a","realm-a","account-a");
 for(const other of [chainScope("test-b","realm-a","account-a"),chainScope("test-a","realm-b","account-a"),chainScope("test-a","realm-a","account-b")])assert.notEqual(scopeKey(s),scopeKey(other));
 assert.throws(()=>chainScope("","realm","account"));
});
test("draft realm commands cannot target expanded local plots",()=>{
 assert.deepEqual(farmCommand("plant",5),{action:"plant",plot:5});
 for(const n of [-1,6,1.5,NaN])assert.throws(()=>farmCommand("harvest",n));
 assert.throws(()=>farmCommand("claim",0));
 assert.throws(()=>farmCommand("mint"));
});
test("confirmation requires committed height",()=>{
 const s=chainScope("test-a","realm-a","account-a");
 assert.equal(networkReceipt(s,"hash","pending").status,"pending");
 assert.throws(()=>networkReceipt(s,"hash","confirmed"));
 assert.equal(networkReceipt(s,"hash","confirmed",10).height,10);
 assert.throws(()=>networkReceipt(s,"","pending"));
});
test("unconfigured Gno adapter fails closed without touching local save",async()=>{
 const state={...fresh(),coins:83,wheat:4};
 const serialized=JSON.stringify(state);
 const storage={getItem:key=>{assert.equal(key,"growhaven-3d-v1");return serialized;}};
 const adapter=validateAdapter(createGnoAdapter({realm:null}));
 assert.equal(adapter.available,false);
 for(const method of ["connect","readFarm","submit","getTransaction"])await assert.rejects(adapter[method](),/not connected/);
 assert.equal(load(storage).coins,83);
 assert.equal(load(storage).wheat,4);
});
