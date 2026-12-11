import test from "node:test";
import assert from "node:assert/strict";
import {createPresenceHandler,estateVisitAllowed} from "../../../api/village-presence.mjs";
import {estatePresenceNamespace} from "../../../server/village-presence.mjs";
import {createPresence} from "../../../app/village/village-presence.mjs";
import {WORLD_V015_REALM} from "../../../app/chain/onboarding-v015.mjs";
const owner="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",other="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",token="a".repeat(64);
test("estate guest presence is scoped to owner and gated by current permission",async()=>{
 const calls=[],checks=[];let allowed=true;
 const handler=createPresenceHandler({env:{VERCEL_ENV:"preview",PRESENCE_RATE_SECRET:"ci-test-secret-long"},getSource:()=>"192.0.2.10",checkEstate:async a=>{checks.push(a);return allowed;},makeStore:()=>async c=>{calls.push(c);return c[2]===1?1:c[7]==="leave"?["left"]:["ok"];}});
 async function invoke(patch={}){let code,value;const res={setHeader(){},status(n){code=n;return this;},json(v){value=v;return v;}};await handler({method:"POST",headers:{host:"example.test",origin:"https://example.test"},body:{op:"update",world:"v015",token,x:0,z:0,estateOwner:owner,...patch}},res);return {code,value};}
 const first=await invoke();assert.equal(first.code,200);assert.equal(first.value.roomCount,1);
 assert.equal((await invoke({estateOwner:other})).code,200);assert.notEqual(calls[1][3],calls[3][3]);assert.equal(calls[0][3],calls[2][3]);
 assert.deepEqual(checks,[owner,other]);allowed=false;
 assert.equal((await invoke()).code,403);assert.equal(calls.length,5);
 assert.equal((await invoke({op:"leave"})).code,200);assert.equal(checks.length,3);
 assert.equal((await invoke({world:"v013"})).code,400);
 assert.equal((await invoke({estateOwner:"arbitrary"})).code,400);
 assert.ok(!estatePresenceNamespace("preview","v015",owner).includes(owner));
});
test("estate permission checks candidate chain and exact typed response",async()=>{
 const rpc={status:async()=>({chainId:"onyx-1",height:10}),queryRealm:async(...args)=>{assert.deepEqual(args,[WORLD_V015_REALM,"CanVisit",owner]);return "(true bool)";}};
 assert.equal(await estateVisitAllowed(owner,rpc),true);
 assert.equal(await estateVisitAllowed(owner,{...rpc,queryRealm:async()=>"(false bool)"}),false);
 await assert.rejects(estateVisitAllowed(owner,{...rpc,status:async()=>({chainId:"wrong",height:10})}));
});
test("guest client preserves estate scope for update and leave",async()=>{
 const writes=[],p=createPresence({world:"v015",estateOwner:owner,makeToken:()=>token,send:async b=>{writes.push(b);return {state:"ok",visitors:[]};}});
 p.start();await p.tick(0,0,0);p.stop();await Promise.resolve();
 assert.deepEqual(writes.map(w=>[w.op,w.estateOwner]),[["update",owner],["leave",owner]]);
 assert.throws(()=>createPresence({world:"v013",estateOwner:owner}));
});
