import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createSessionLease} from "../../../../server/realtime/session-lease.mjs";
test("Redis lease prevents concurrent gateway ownership and releases only matching owner",async()=>{
 const client=await openLocalRedis(),store=client.command,visitor=randomBytes(32).toString("hex"),world="v013";
 const a=createSessionLease({store,world,visitor}),b=createSessionLease({store,world,visitor}),key="growhaven:realtime:local:lease:"+world+":"+visitor;
 try{const result=await Promise.all([a.refresh(),b.refresh()]);assert.equal(result.filter(Boolean).length,1);const winner=result[0]?a:b,loser=result[0]?b:a;await loser.release();assert.equal(await loser.refresh(),false);assert.equal(await winner.refresh(),true);const ttl=await store(["PTTL",key]);assert.ok(ttl>0&&ttl<=45000);await winner.release();assert.equal(await loser.refresh(),true);await winner.release();assert.equal(await loser.refresh(),true);}
 finally{await store(["DEL",key]);client.close();}
});
