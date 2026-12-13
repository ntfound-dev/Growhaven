import test from "node:test";
import assert from "node:assert/strict";
import {selectOnyxEndpoint} from "../../release/verify/select-onyx-rpc.mjs";
import {ONYX_ENDPOINTS} from "../../release/verify/read-onyx-rpc.mjs";
const response=(network,height,catching_up=false)=>({ok:true,json:async()=>({result:{node_info:{network},sync_info:{latest_block_height:height,catching_up}}})});
test("fallback to official alias on timeout",async()=>{
 assert.equal(await selectOnyxEndpoint({fetchFn:async url=>{if(url===ONYX_ENDPOINTS[0])throw new DOMException("timeout","TimeoutError");return response("onyx-1","123");}}),ONYX_ENDPOINTS[1]);
});
test("reject wrong chain and unsynced endpoints",async()=>{
 await assert.rejects(selectOnyxEndpoint({fetchFn:async url=>url===ONYX_ENDPOINTS[0]?response("gnoland-1","123"):response("onyx-1","123",true)}),/No approved endpoint/);
});
test("prefer highest confirmed status height",async()=>{
 assert.equal(await selectOnyxEndpoint({fetchFn:async url=>response("onyx-1",url===ONYX_ENDPOINTS[0]?"123":"124")}),ONYX_ENDPOINTS[1]);
});

test("prefer Onbloc when equally synced; both official nodes timeout",async()=>{
 assert.equal(ONYX_ENDPOINTS[0],"https://onyx.rpc.onbloc.xyz");
 assert.equal(await selectOnyxEndpoint({fetchFn:async url=>{if(url!==ONYX_ENDPOINTS[0])throw new DOMException("timeout","TimeoutError");return response("onyx-1","1831214");}}),ONYX_ENDPOINTS[0]);
 assert.equal(await selectOnyxEndpoint({fetchFn:async()=>response("onyx-1","1831214")}),ONYX_ENDPOINTS[0]);
});
