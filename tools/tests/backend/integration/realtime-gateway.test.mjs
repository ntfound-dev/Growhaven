import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import WebSocket from "ws";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {presenceNamespace,roomKeys} from "../../../../server/village-presence.mjs";
test("loopback WebSocket reuses Redis presence, chat isolation and rejects cross-origin/token changes",async()=>{
 const redis=await openLocalRedis(),keys=roomKeys(presenceNamespace("preview","v013"),0);let now=Date.now();
 const gateway=createLocalPresenceGateway({store:redis.command,roomCount:1,clock:()=>now,maxConnections:4});
 const sockets=[];
 try{
  await redis.command(["DEL",...keys]);
  const port=await gateway.listen(),url="ws://127.0.0.1:"+port+"/presence",origin="http://127.0.0.1:"+port;
  async function connect(from=origin){const ws=new WebSocket(url,{origin:from});sockets.push(ws);await once(ws,"open");return ws;}
  await assert.rejects(connect("http://evil.example"));
  const a=await connect(),b=await connect(),tokenA="a".repeat(64),tokenB="b".repeat(64);
  async function send(ws,body){const result=once(ws,"message");ws.send(JSON.stringify({world:"v013",...body}));return JSON.parse((await result)[0].toString());}
  assert.equal((await send(a,{op:"update",token:tokenA,x:0,z:0,chat:"Hello"})).status,200);
  const received=await send(b,{op:"update",token:tokenB,x:1,z:1});assert.equal(received.status,200);assert.equal(received.body.visitors.length,1);assert.deepEqual(received.body.visitors[0].chat,[now,"Hello"]);
  now+=13000;const expired=await send(b,{op:"update",token:tokenB,x:1,z:1});assert.equal(expired.body.visitors[0].chat,undefined);
  const closed=once(b,"close");b.send(JSON.stringify({world:"v013",op:"update",token:tokenA,x:1,z:1}));assert.equal((await closed)[0],1008);
  const left=await send(a,{op:"leave",token:tokenA});assert.equal(left.body.state,"left");
 }finally{for(const ws of sockets)ws.terminate();await gateway.close();try{await redis.command(["DEL",...keys]);}finally{redis.close();}}
});
