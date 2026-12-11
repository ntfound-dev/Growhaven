import test from "node:test";
import assert from "node:assert/strict";
import {readOnyxRpc} from "../../release/verify/read-onyx-rpc.mjs";
const reply={ok:true,json:async()=>({result:{height:"1"}})};
test("read-only RPC retries a transient timeout once",async()=>{
 let calls=0;
 assert.deepEqual(await readOnyxRpc("tx",{hash:"example"},{fetchFn:async()=>{if(++calls===1)throw new DOMException("timeout","TimeoutError");return reply;},delay:async()=>{}}),{height:"1"});
 assert.equal(calls,2);
});
test("RPC rejects broadcast and permanent errors without retry",async()=>{
 let calls=0;
 const fetchFn=async()=>{calls++;return {ok:false,status:400};};
 await assert.rejects(readOnyxRpc("broadcast_tx_commit",{},{fetchFn}),/read-only/);
 assert.equal(calls,0);
 await assert.rejects(readOnyxRpc("status",{},{fetchFn}),/HTTP 400/);
 assert.equal(calls,1);
});
test("persistent timeout is a hard failure",async()=>{
 let calls=0;
 await assert.rejects(readOnyxRpc("block",{},{fetchFn:async()=>{calls++;throw new DOMException("timeout","TimeoutError");},delay:async()=>{}}),/timeout/);
 assert.equal(calls,2);
});
