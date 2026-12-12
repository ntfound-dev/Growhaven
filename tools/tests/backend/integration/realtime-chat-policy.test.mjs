import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {randomBytes} from "node:crypto";
import WebSocket from "ws";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {presenceNamespace,roomKeys,presenceRoom} from "../../../../server/village-presence.mjs";
import {regionalPresenceNamespace} from "../../../../server/realtime/regional-scope.mjs";
import {readChatEvidence} from "../../../../server/chat-report.mjs";
import {listChatReports,reviewChatReport} from "../../../../server/chat-moderation.mjs";
import {reportBucket,chatMuteKeys} from "../../../../server/moderation-keys.mjs";
test("WebSocket reports use recipient-bound evidence and reviewed mute blocks only chat",async()=>{
 const redis=await openLocalRedis(),store=redis.command,secret=randomBytes(32).toString("hex"),region="europe",environment="preview";
 let now=Date.now();const day=Math.floor(now/86400000),namespace=regionalPresenceNamespace(presenceNamespace(environment,"v013"),region),keys=roomKeys(namespace,0);
 const first=randomBytes(32).toString("hex"),second=randomBytes(32).toString("hex"),third=randomBytes(32).toString("hex"),target=presenceRoom(first,1).id;
 const bucket=reportBucket(environment,day),mute=chatMuteKeys(environment,"v013",target,null);
 const gateway=createLocalPresenceGateway({store,region,roomCount:1,clock:()=>now,chatPolicy:{secret,store}}),sockets=[];
 try{
  await store(["DEL",...keys,bucket,...mute]);const port=await gateway.listen();
  async function connect(){const ws=new WebSocket("ws://127.0.0.1:"+port+"/presence",{origin:"http://127.0.0.1:"+port});sockets.push(ws);const messages=[];ws.on("message",raw=>messages.push(JSON.parse(raw.toString())));await once(ws,"open");return {ws,messages};}
  async function receive(peer,predicate){const end=Date.now()+5000;while(Date.now()<end){const i=peer.messages.findIndex(predicate);if(i>=0)return peer.messages.splice(i,1)[0];await new Promise(r=>setTimeout(r,10));}throw Error("Expected socket response missing");}
  async function send(peer,body){peer.ws.send(JSON.stringify(body));return receive(peer,v=>typeof v.status==="number");}
  const a=await connect(),b=await connect(),c=await connect();
  for(const [peer,token] of [[a,first],[b,second],[c,third]])assert.equal((await send(peer,{op:"update",world:"v013",token,x:0,z:0})).status,200);
  now+=5000;
  assert.equal((await send(a,{op:"update",world:"v013",token:first,x:2,z:3,chat:"Fixture message"})).status,200);
  const pushed=await receive(b,v=>v.type==="peer-update"&&v.visitor?.chat?.[1]==="Fixture message");
  const other=await receive(c,v=>v.type==="peer-update"&&v.visitor?.chat?.[1]==="Fixture message");
  const evidence=pushed.visitor.reportEvidence;assert.notEqual(evidence,other.visitor.reportEvidence);
  assert.equal(readChatEvidence({secret,evidence,reporter:presenceRoom(second,1).id,environment,now}).target,target);
  assert.equal((await send(c,{op:"report",token:third,evidence,reason:"spam"})).status,400);
  assert.deepEqual((await send(b,{op:"report",token:second,evidence,reason:"spam"})).body,{status:"reported"});
  const queue=await listChatReports({store,environment,day,now});assert.equal(queue.total,1);
  assert.equal((await reviewChatReport({store,environment,day,id:queue.reports[0].id,decision:"mute",seconds:600,now})).status,"reviewed");
  now+=5000;const blocked=await send(a,{op:"update",world:"v013",token:first,x:4,z:5,chat:"Must not be sent"});assert.equal(blocked.status,200);assert.equal(blocked.body.chatRejected,true);assert.equal(blocked.body.sentChat,undefined);
  const delta=await receive(b,v=>v.type==="peer-update"&&v.visitor?.id===target&&v.visitor.x===4);assert.equal(delta.visitor.chat,undefined);assert.equal(delta.visitor.z,5);
 }finally{for(const ws of sockets)ws.terminate();await gateway.close();try{await store(["DEL",...keys,bucket,...mute]);}finally{redis.close();}}
});
