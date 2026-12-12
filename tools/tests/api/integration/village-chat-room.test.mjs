import test from "node:test";
import assert from "node:assert/strict";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createPresenceHandler} from "../../../../api/village-presence.mjs";
import {presenceCommand,presenceRoom,roomKeys,sourceRateKey,estatePresenceNamespace} from "../../../../server/village-presence.mjs";

test("real Redis: overflow room, signed assignment, chat isolation, expiry and estate permission", {timeout:30000}, async()=>{
 const local=await openLocalRedis(),redis=local.command;
 const secret="integration-room-chat-secret",base="growhaven:presence:preview",world="v013",ns=base+":"+world,count=2;
 const owner="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",estate=estatePresenceNamespace("preview","v015",owner);
 const ip="198.51.100.97",keys=[...roomKeys(ns,0),...roomKeys(ns,1),...roomKeys(estate,0),sourceRateKey(base,ip,secret)];
 let now=100000,allowed=true;
 const handler=createPresenceHandler({env:{VERCEL_ENV:"preview",VILLAGE_ROOM_COUNT:String(count),PRESENCE_RATE_SECRET:secret},clock:()=>now,getSource:()=>ip,makeStore:()=>redis,checkEstate:async a=>{assert.equal(a,owner);return allowed;}});
 const token=i=>i.toString(16).padStart(64,"0");
 const candidates=[];
 for(let i=1;candidates.length<43;i++){const t=token(i);if(presenceRoom(t,count).room===0)candidates.push(t);}
 const a=candidates[40],b=candidates[41], outsider=candidates[0];
 async function request(body){
  let code,value;const res={setHeader(){},status(n){code=n;return this;},json(v){value=v;return v;}};
  await handler({method:"POST",headers:{host:"fixture.test",origin:"https://fixture.test"},body:{world,op:"update",x:0,z:0,...body}},res);
  return {code,value};
 }
 try{
  await redis(["DEL",...keys]);
  for(const t of candidates.slice(0,40))assert.equal((await redis(presenceCommand({op:"update",token:t,x:0,z:0},{namespace:ns,roomCount:count,now})))[0],"ok");
  const first=await request({token:a,chat:"Hello from the overflow room"});
  assert.equal(first.code,200);assert.equal(first.value.room,1);assert.equal(first.value.visitors.length,0);
  const second=await request({token:b});assert.equal(second.code,200);assert.equal(second.value.room,1);
  assert.equal(second.value.visitors[0].id,presenceRoom(a,count).id);
  assert.deepEqual(second.value.visitors[0].chat,[now,"Hello from the overflow room"]);
  const forged=await request({token:b,roomTicket:first.value.roomTicket});assert.equal(forged.code,400);
  now+=5000;
  const outside=await request({token:outsider});assert.equal(outside.code,200);assert.equal(outside.value.room,0);assert.ok(outside.value.visitors.every(v=>!v.chat));
  const heartbeat=await request({token:a,roomTicket:first.value.roomTicket,x:2});assert.equal(heartbeat.code,200);assert.equal(heartbeat.value.room,1);
  const refreshed=await request({token:b,roomTicket:second.value.roomTicket});assert.deepEqual(refreshed.value.visitors[0].chat,[100000,"Hello from the overflow room"]);
  now+=8000;
  const expired=await request({token:b,roomTicket:second.value.roomTicket});assert.equal(expired.code,200);assert.equal(expired.value.visitors[0].chat,undefined);
  const leave=await request({op:"leave",token:a,roomTicket:first.value.roomTicket});assert.equal(leave.code,200);assert.equal(await redis(["ZCARD",roomKeys(ns,1)[0]]),1);
  const estateRequest=(t,patch={})=>request({token:t,world:"v015",estateOwner:owner,...patch});
  assert.equal((await estateRequest(a,{chat:"Welcome to my farm"})).code,200);
  const guest=await estateRequest(b);assert.equal(guest.code,200);assert.deepEqual(guest.value.visitors[0].chat,[now,"Welcome to my farm"]);
  allowed=false;now+=5000;assert.equal((await estateRequest(b)).code,403);
  assert.equal((await estateRequest(b,{op:"leave"})).code,200);
 }finally{try{await redis(["DEL",...keys]);}finally{local.close();}}
});
