import test from "node:test";import assert from "node:assert/strict";
import {presenceCommand,parsePresence,TTL,MAX_VISITORS,createRedisRest,presenceRoom,parseRoomCount,roomKeys,DEFAULT_ROOMS} from "../server/village-presence.mjs";import {createPresence} from "../gno3d/village-presence.mjs";
const token="a".repeat(64),other="b".repeat(64);
test("presence only stores hashed anonymous token and quantized scene position",()=>{
 const c=presenceCommand({op:"update",token,x:1.3,z:-4.2},{now:1000});assert.equal(c[0],"EVAL");assert.equal(c[5],1000);assert.notEqual(c[6],token);assert.equal(c.at(-1),"[1.5,-4]");assert.equal(c[8],TTL);
 assert.throws(()=>presenceCommand({op:"update",token,x:NaN,z:0}));assert.throws(()=>presenceCommand({op:"update",token:"wallet",x:0,z:0}));assert.throws(()=>presenceCommand({op:"update",token,x:12,z:0}));
 assert.equal(createRedisRest({}),null);assert.throws(()=>createRedisRest({url:"http://example.test",token:"x"}));
 assert.deepEqual(parsePresence(["ok",other,"[1,2]"]),{state:"ok",visitors:[{id:other,x:1,z:2}]});assert.throws(()=>parsePresence(["ok",other,"[12,2]"]));assert.throws(()=>parsePresence(["ok",other,"[1,2]",other,"[3,4]"]));assert.equal(MAX_VISITORS,40);
});
test("presence is opt-in, throttled, clears visitors and leaves on failure",async()=>{
 let calls=[],visitors=[],status="";const p=createPresence({makeToken:()=>token,send:async v=>{calls.push(v);if(v.op==="update"&&calls.length>1)throw Error("offline");return {state:"ok",visitors:[{id:other,x:1,z:2}]};},onVisitors:v=>visitors=v,onStatus:v=>status=v});
 await p.tick(1,2,0);assert.equal(calls.length,0);p.start();await p.tick(1,2,0);assert.equal(visitors.length,1);await p.tick(2,2,1000);assert.equal(calls.length,1);await p.tick(3,2,5000);await Promise.resolve();assert.equal(p.active(),false);assert.equal(visitors.length,0);assert.match(status,/offline/);assert.equal(calls.at(-1).op,"leave");
});

test("server assigned room is deterministic and client cannot override it",()=>{
 const {room,id}=presenceRoom(token,64),base={namespace:"test",roomCount:64,now:1};
 const update=presenceCommand({op:"update",token,x:0,z:0,room:9999},base),leave=presenceCommand({op:"leave",token},base);
 assert.deepEqual(update.slice(3,5),roomKeys("test",room));assert.deepEqual(leave.slice(3,5),update.slice(3,5));assert.equal(update[6],id);
 assert.equal(parseRoomCount(),DEFAULT_ROOMS);assert.equal(parseRoomCount("32768"),32768);
 for(const bad of ["0","65536","1.5"," 64",0,-1,Infinity,null])assert.throws(()=>parseRoomCount(bad));
 const counts=Array(64).fill(0);for(let i=0;i<1000;i++)counts[presenceRoom(i.toString(16).padStart(64,"0"),64).room]++;
 assert.equal(counts.reduce((a,b)=>a+b,0),1000);assert.ok(Math.max(...counts)<=40);assert.ok(counts.every(n=>n>0));
});
