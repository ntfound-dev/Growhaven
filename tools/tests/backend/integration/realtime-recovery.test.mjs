import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {randomBytes} from "node:crypto";
import WebSocket from "ws";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {roomKeys,presenceRoom,presenceNamespace} from "../../../../server/village-presence.mjs";
import {regionalPresenceNamespace} from "../../../../server/realtime/regional-scope.mjs";
test("local readiness and signed room resume after disconnect",async()=>{
 const redis=await openLocalRedis(),token=randomBytes(32).toString("hex"),region="apac",count=4;
 const keys=Array.from({length:count},(_,i)=>roomKeys(regionalPresenceNamespace(presenceNamespace("preview","v013"),region),i)).flat();
 let now=Date.now(),unhealthy=false;const store=cmd=>unhealthy&&cmd[0]==="PING"?Promise.reject(Error("private error")):redis.command(cmd);
 const gateway=createLocalPresenceGateway({store,region,roomCount:count,clock:()=>now}),sockets=[];
 try{
  await redis.command(["DEL",...keys]);const port=await gateway.listen(),base="http://127.0.0.1:"+port;
  const ready=await fetch(base+"/health");assert.equal(ready.status,200);assert.deepEqual(await ready.json(),{status:"ready",connections:0,rooms:0,region});
  assert.equal((await fetch(base+"/health",{headers:{origin:"https://evil.example"}})).status,404);
  async function connect(){const ws=new WebSocket("ws://127.0.0.1:"+port+"/presence",{origin:base});sockets.push(ws);await once(ws,"open");return ws;}
  async function send(ws,body){const reply=once(ws,"message");ws.send(JSON.stringify({world:"v013",op:"update",token,x:0,z:0,...body}));return JSON.parse((await reply)[0].toString());}
  const first=await connect(),joined=await send(first,{});assert.equal(joined.status,200);const roomTicket=joined.body.roomTicket;assert.equal(typeof roomTicket,"string");
  const closed=once(first,"close");first.close();await closed;now+=5000;
  const second=await connect(),resumed=await send(second,{roomTicket});assert.equal(resumed.status,200);assert.equal(resumed.body.room,joined.body.room);
  assert.equal(await redis.command(["ZCARD",roomKeys(regionalPresenceNamespace(presenceNamespace("preview","v013"),region),resumed.body.room)[0]]),1);
  const forged=await connect();assert.equal((await send(forged,{token:randomBytes(32).toString("hex"),roomTicket})).status,400);
  unhealthy=true;await new Promise(r=>setTimeout(r,2100));const down=await fetch(base+"/health");assert.equal(down.status,503);assert.equal((await down.json()).status,"unavailable");
 }finally{for(const ws of sockets)ws.terminate();await gateway.close();try{await redis.command(["DEL",...keys]);}finally{redis.close();}}
});
