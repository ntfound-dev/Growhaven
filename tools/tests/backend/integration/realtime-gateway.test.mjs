import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {presenceRoom} from "../../../../server/village-presence.mjs";
import WebSocket from "ws";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {presenceNamespace,roomKeys} from "../../../../server/village-presence.mjs";
test("loopback WebSocket reuses Redis presence, chat isolation and rejects cross-origin/token changes",async()=>{
 const redis=await openLocalRedis(),keys=roomKeys(presenceNamespace("preview","v013"),0);let now=Date.now();
 const gateway=createLocalPresenceGateway({store:redis.command,roomCount:1,clock:()=>now,maxConnections:4});
 const sockets=[];
 function waitMessage(ws,predicate){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{cleanup();reject(Error("Expected WebSocket message not received"));},5000);function cleanup(){clearTimeout(timer);ws.off("message",onMessage);ws.off("close",onClose);}function onClose(){cleanup();reject(Error("Socket closed"));}function onMessage(raw){const v=JSON.parse(raw.toString());if(predicate(v)){cleanup();resolve(v);}}ws.on("message",onMessage);ws.on("close",onClose);});}
 try{
  await redis.command(["DEL",...keys]);
  const port=await gateway.listen(),url="ws://127.0.0.1:"+port+"/presence",origin="http://127.0.0.1:"+port;
  async function connect(from=origin){const ws=new WebSocket(url,{origin:from});sockets.push(ws);await once(ws,"open");return ws;}
  await assert.rejects(connect("http://evil.example"));
  const a=await connect(),b=await connect(),tokenA="a".repeat(64),tokenB="b".repeat(64);
  async function send(ws,body){const result=waitMessage(ws,v=>typeof v.status==="number");ws.send(JSON.stringify({world:"v013",...body}));return result;}
  assert.equal((await send(a,{op:"update",token:tokenA,x:0,z:0,chat:"Hello"})).status,200);
  const received=await send(b,{op:"update",token:tokenB,x:1,z:1});assert.equal(received.status,200);assert.equal(received.body.visitors.length,1);assert.deepEqual(received.body.visitors[0].chat,[now,"Hello"]);
  const pushed=waitMessage(b,v=>v.type==="peer-update"&&v.visitor.id===presenceRoom(tokenA,1).id);now+=3000;
  assert.equal((await send(a,{op:"update",token:tokenA,x:2,z:3,chat:"Push"})).status,200);assert.deepEqual((await pushed).visitor.chat,[now,"Push"]);
  now+=13000;const expired=await send(b,{op:"update",token:tokenB,x:1,z:1});assert.equal(expired.body.visitors[0].chat,undefined);
  const outsider=await connect(),otherToken="c".repeat(64);assert.equal((await send(outsider,{op:"update",world:"legacy",token:otherToken,x:0,z:0})).status,200);
  let leaked=false;outsider.on("message",raw=>{const v=JSON.parse(raw.toString());if(v.type?.startsWith("peer-")&&v.world==="v013")leaked=true;});
  now+=3000;const nextPush=waitMessage(b,v=>v.type==="peer-update");await send(a,{op:"update",token:tokenA,x:4,z:4});await nextPush;assert.equal(leaked,false);
  const closed=once(b,"close");b.send(JSON.stringify({world:"v013",op:"update",token:tokenA,x:1,z:1}));assert.equal((await closed)[0],1008);
  const c=await connect();await send(c,{op:"update",token:"d".repeat(64),x:1,z:0});const leftEvent=waitMessage(c,v=>v.type==="peer-left");const left=await send(a,{op:"leave",token:tokenA});assert.equal(left.body.state,"left");assert.equal((await leftEvent).id,presenceRoom(tokenA,1).id);assert.equal(leaked,false);await send(outsider,{op:"leave",world:"legacy",token:otherToken});
 }finally{for(const ws of sockets)ws.terminate();await gateway.close();try{await redis.command(["DEL",...keys]);}finally{redis.close();}}
});
