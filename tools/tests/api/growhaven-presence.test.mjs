import test from "node:test";import assert from "node:assert/strict";
import {presenceCommand,parsePresence,TTL,MAX_VISITORS,createRedisRest,presenceRoom,parseRoomCount,roomKeys,DEFAULT_ROOMS,presenceSourceBucket,sourceRateKey,sourceRateCommand} from "../../../server/village-presence.mjs";import {createPresence} from "../../../app/village/village-presence.mjs";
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


test("source limiter groups IPv6 addresses, hides raw addresses and ignores malformed forwarding chains",()=>{
 const namespace="growhaven:presence:production",secret="test-secret-not-production";
 assert.equal(presenceSourceBucket("2001:db8:1:2::3"),presenceSourceBucket("2001:0db8:0001:0002:ffff:ffff:ffff:ffff"));
 assert.equal(presenceSourceBucket("::ffff:192.0.2.1"),"192.0.2.1");
 assert.notEqual(presenceSourceBucket("2001:db8:1:2::3"),presenceSourceBucket("2001:db8:1:3::3"));
 for(const bad of ["192.0.2.1, 192.0.2.2","unknown",undefined,"fe80::1%eth0"])assert.throws(()=>presenceSourceBucket(bad));
 const k=sourceRateKey(namespace,"192.0.2.1",secret);
 assert.ok(!k.includes("192.0.2.1"));assert.notEqual(k,sourceRateKey("growhaven:presence:preview","192.0.2.1",secret));
 assert.throws(()=>sourceRateKey(namespace,"192.0.2.1","short"));
 const c=sourceRateCommand({namespace,ip:"192.0.2.1",secret,token});
 assert.equal(c[3],k);assert.notEqual(c[4],token);assert.equal(c.at(-1),60000);
});

import {presenceNamespace} from "../../../server/village-presence.mjs";
import {createPresenceHandler} from "../../../api/village-presence.mjs";
test("V0.1.2 presence uses fixed isolated room keys, shared source limiter, rejects arbitrary namespaces",async()=>{
 const calls=[];const handler=createPresenceHandler({env:{VERCEL_ENV:"production",VILLAGE_ROOM_COUNT:"1",PRESENCE_RATE_SECRET:"ci-test-secret-long"},getSource:()=>"192.0.2.10",makeStore:()=>async c=>{calls.push(c);return c[2]===1?1:["ok"];}});
 async function invoke(world){let code,value;const res={setHeader(){},status(n){code=n;return this;},json(v){value=v;return v;}};await handler({method:"POST",headers:{host:"example.test",origin:"https://example.test"},body:{op:"update",token,x:0,z:0,...(world===undefined?{}:{world})}},res);return {code,value};}
 assert.equal((await invoke(undefined)).code,200);assert.equal((await invoke("v012")).code,200);assert.equal(calls[0][3],calls[2][3]);assert.notEqual(calls[1][3],calls[3][3]);assert.equal((await invoke("arbitrary")).code,400);assert.equal(calls.length,4);
 assert.notEqual(presenceNamespace("preview","v012"),presenceNamespace("production","v012"));
 const writes=[];const p=createPresence({world:"v012",makeToken:()=>token,send:async b=>{writes.push(b);return {state:"ok",visitors:[]};}});p.start();await p.tick(0,0,0);p.stop();await Promise.resolve();assert.equal(writes[0].world,"v012");assert.equal(writes[1].world,"v012");assert.equal(writes[1].op,"leave");
});

import {chatText,characterPlayerId} from "../../../app/village/chat-protocol.mjs";
import {issueRoomTicket,verifyRoomTicket,roomCandidates} from "../../../server/village-room.mjs";
test("chat wire is bounded and anonymous; existing chain IDs stay realm-scoped",()=>{
 assert.equal(chatText("  hello   valley  "),"hello valley");assert.equal(chatText("x".repeat(101)),null);
 assert.equal(chatText("a\u0000b"),null);assert.equal(characterPlayerId("v013",1),"v013:GH-1");
 assert.notEqual(characterPlayerId("v013",1),characterPlayerId("v015",1));
 const cmd=presenceCommand({op:"update",token,x:1,z:2,chat:"Hi!"},{now:1000});
 assert.deepEqual(JSON.parse(cmd.at(-1)),[1,2,null,[1000,"Hi!"]]);
 assert.deepEqual(parsePresence(["ok",other,cmd.at(-1)]).visitors[0].chat,[1000,"Hi!"]);
 assert.throws(()=>presenceCommand({op:"update",token,x:1,z:2,chat:"x".repeat(101)}));
});
test("room assignment tickets cannot be forged or replayed across namespaces",()=>{
 const scope={secret:"test-secret-long-enough",namespace:"test",token,count:64,room:12};
 const ticket=issueRoomTicket(scope);assert.equal(verifyRoomTicket(ticket,scope),12);
 assert.throws(()=>verifyRoomTicket(ticket,{...scope,namespace:"another"}));assert.throws(()=>verifyRoomTicket(ticket,{...scope,token:other}));
 assert.throws(()=>verifyRoomTicket(ticket.replace(/^12/,"13"),scope));
 assert.equal(new Set(roomCandidates(token,64)).size,8);assert.equal(roomCandidates(token,1).length,1);
});
test("client queues one message, sends it once and clears chat on leave",async()=>{
 const writes=[],seen=[];const p=createPresence({makeToken:()=>token,send:async b=>{writes.push(b);return {state:"ok",visitors:[]};},onChat:v=>seen.push(v)});
 assert.equal(p.say("hi"),false);p.start();assert.equal(p.say("hi"),true);assert.equal(p.say("second"),false);
 await p.tick(0,0,0);await p.tick(0,0,5000);assert.equal(writes[0].chat,"hi");assert.equal(writes[1].chat,undefined);
 assert.equal(seen[0][1],"hi");p.stop();assert.equal(seen.at(-1),null);
});

test("presence decoder accepts equivalent JSON REST tuples without relaxing validation",()=>{
 const chat=[1797055000123,"Hello 🌱",[7,"FarmerSeven"]],row=[1,2,null,chat];
 const expected={state:"ok",visitors:[{id:other,x:1,z:2,chat}]};
 assert.deepEqual(parsePresence(["ok",other,JSON.stringify(row)]),expected);
 assert.deepEqual(parsePresence(["ok",other,row]),expected);
 assert.deepEqual(parsePresence(["ok",other,[1,2,false,chat]]),expected);
 for(const bad of [[1,2,{} ,chat],[1,2,null,[chat[0],"bad",[0,"name"]]],[12,2,null,chat],[1,2,false],[1,2,null,chat,"extra"],{x:1,z:2,chat}]){
  assert.throws(()=>parsePresence(["ok",other,bad]),e=>e.message==="Invalid presence store response"&&e.redisCode.startsWith("snapshot-"));
 }
});
