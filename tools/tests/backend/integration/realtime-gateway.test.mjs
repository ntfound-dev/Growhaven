import {createRoomEventBus} from "../../../../server/realtime/room-event-bus.mjs";
import {randomBytes} from "node:crypto";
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

test("two real Redis-backed gateways relay room events without cross-world leakage",async()=>{
 const redis=await openLocalRedis(),store=redis.command,namespace="growhaven:realtime:local:"+randomBytes(8).toString("hex"),keys=roomKeys(presenceNamespace("preview","v013"),0);
 const secret=randomBytes(32).toString("hex");let now=Date.now();
 const make=()=>createLocalPresenceGateway({store,roomCount:1,clock:()=>now,sharedSecret:secret,eventBus:createRoomEventBus({store,namespace,interval:100})});
 const a=make(),b=make(),sockets=[],ports=new Map();
 const inbox=new Map();
 async function connect(gateway){let port=ports.get(gateway);if(!port){port=await gateway.listen();ports.set(gateway,port);}const ws=new WebSocket("ws://127.0.0.1:"+port+"/presence",{origin:"http://127.0.0.1:"+port});sockets.push(ws);const messages=[];inbox.set(ws,messages);ws.on("message",raw=>messages.push(JSON.parse(raw.toString())));await once(ws,"open");return ws;}
 async function receive(ws,match){const end=Date.now()+5000;while(Date.now()<end){const messages=inbox.get(ws),index=messages.findIndex(match);if(index>=0)return messages.splice(index,1)[0];await new Promise(resolve=>setTimeout(resolve,10));}throw Error("Expected event missing");}
 async function send(ws,body){ws.send(JSON.stringify({world:"v013",...body}));return receive(ws,v=>typeof v.status==="number");}
 const first="1".repeat(64),second="2".repeat(64);
 try{
  await store(["DEL",...keys]);const x=await connect(a),y=await connect(b);
  assert.equal((await send(x,{op:"update",token:first,x:0,z:0})).status,200);
  assert.equal((await send(y,{op:"update",token:second,x:1,z:1})).status,200);
  const duplicate=await connect(b),rejected=once(duplicate,"close");duplicate.send(JSON.stringify({world:"v013",op:"update",token:first,x:0,z:0}));assert.equal((await rejected)[0],1008);
  assert.equal((await receive(x,v=>v.type==="peer-update")).visitor.id,presenceRoom(second,1).id);
  now+=3000;assert.equal((await send(x,{op:"update",token:first,x:2,z:3,chat:"Across gateways"})).status,200);
  const event=await receive(y,v=>v.type==="peer-update"&&v.visitor.chat?.[1]==="Across gateways");
  assert.deepEqual(event.visitor.chat,[now,"Across gateways"]);assert.equal(event.visitor.id,presenceRoom(first,1).id);
  assert.equal((await send(x,{op:"leave",token:first})).body.state,"left");
  assert.equal((await receive(y,v=>v.type==="peer-left")).id,presenceRoom(first,1).id);
  assert.equal(inbox.get(x).some(v=>v.visitor?.id===presenceRoom(first,1).id),false);
  assert.ok(await store(["XLEN",namespace+":v013:0"])<=128);
 }finally{for(const ws of sockets)ws.terminate();await Promise.all([a.close(),b.close()]);try{await store(["DEL",...keys,namespace+":v013:0"]);}finally{redis.close();}}
});
