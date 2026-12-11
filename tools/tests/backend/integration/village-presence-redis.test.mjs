import test from "node:test";import assert from "node:assert/strict";import {execFileSync} from "node:child_process";import {presenceCommand,parsePresence,TTL,MAX_VISITORS,roomKeys,presenceRoom,sourceRateCommand,sourceRateKey,SOURCE_REQUEST_LIMIT,SOURCE_SESSION_LIMIT} from "../../../../server/village-presence.mjs";
const namespace="growhaven:ci:presence",a="a".repeat(64),b="b".repeat(64);
function run(body,now){const command=presenceCommand(body,{now,namespace,roomCount:1});const raw=execFileSync("redis-cli",["--json",...command.map(String)],{encoding:"utf8"});return parsePresence(JSON.parse(raw));}
test("real Redis atomically shares presence, rejects rapid repeat, expires and leaves",()=>{
 execFileSync("redis-cli",["DEL",...roomKeys(namespace,0)]);
 try{assert.deepEqual(run({op:"update",token:a,x:1,z:2},1000).visitors,[]);
 const second=run({op:"update",token:b,x:2,z:3},1000);assert.equal(second.visitors.length,1);assert.equal(second.visitors[0].x,1);
 assert.equal(run({op:"update",token:a,x:2,z:3},1001).state,"rate");
 assert.equal(run({op:"update",token:a,x:2,z:3},4000).visitors.length,1);
 assert.equal(run({op:"leave",token:b},4001).state,"left");
 assert.equal(run({op:"update",token:a,x:2,z:3},7000).visitors.length,0);
 const after=run({op:"update",token:b,x:0,z:0},7000+TTL+1);assert.equal(after.visitors.length,0);
 for(let i=0;i<MAX_VISITORS-1;i++)assert.equal(run({op:"update",token:i.toString(16).padStart(64,"0"),x:0,z:0},7000+TTL+1).state,"ok");
 assert.equal(run({op:"update",token:"c".repeat(64),x:0,z:0},7000+TTL+1).state,"full");
 }finally{execFileSync("redis-cli",["DEL",...roomKeys(namespace,0)]);}
});

test("real Redis admits 1000 simultaneous synthetic sessions across 64 rooms with isolated visibility",()=>{
 const count=64,ns="growhaven:ci:scale",keys=Array.from({length:count},(_,i)=>roomKeys(ns,i)).flat(),now=100000;
 const sessions=Array.from({length:1000},(_,i)=>i.toString(16).padStart(64,"0"));
 function send(token,op="update",at=now){const cmd=presenceCommand({token,op,x:0,z:0},{now:at,namespace:ns,roomCount:count});return parsePresence(JSON.parse(execFileSync("redis-cli",["--json",...cmd.map(String)],{encoding:"utf8"})));}
 const expected=Array.from({length:count},()=>new Set());
 execFileSync("redis-cli",["DEL",...keys]);
 try{
  for(const token of sessions){const {room,id}=presenceRoom(token,count);const result=send(token);assert.equal(result.state,"ok");assert.ok(result.visitors.length<=39);assert.deepEqual(new Set(result.visitors.map(v=>v.id)),expected[room]);expected[room].add(id);}
  const total=expected.reduce((sum,x)=>sum+x.size,0);assert.equal(total,1000);
  for(let room=0;room<count;room++){const n=Number(execFileSync("redis-cli",["ZCARD",roomKeys(ns,room)[0]],{encoding:"utf8"}));assert.equal(n,expected[room].size);assert.ok(n<=MAX_VISITORS);}
  const token=sessions[0],{room,id}=presenceRoom(token,count);assert.equal(send(token,"leave",now+1).state,"left");expected[room].delete(id);
  const neighbor=sessions.find(t=>t!==token&&presenceRoom(t,count).room===room);const update=send(neighbor,"update",now+5000);assert.equal(update.state,"ok");assert.ok(!update.visitors.some(v=>v.id===id));
  console.log("Real Redis fixture: 1000 concurrent resident sessions; rooms:",count,"max occupancy:",Math.max(...expected.map(s=>s.size)));
 }finally{execFileSync("redis-cli",["DEL",...keys]);}
});


test("real Redis source limiter blocks token rotation and request flooding with bounded expiring storage",()=>{
 const namespace="growhaven:presence:preview",secret="local-ci-anti-spam-secret",ip="198.51.100.7",other="198.51.100.8";
 const keys=[sourceRateKey(namespace,ip,secret),sourceRateKey(namespace,other,secret)];
 const run=(i,source=ip)=>JSON.parse(execFileSync("redis-cli",["--json",...sourceRateCommand({namespace,ip:source,secret,token:i.toString(16).padStart(64,"0")}).map(String)],{encoding:"utf8"}));
 execFileSync("redis-cli",["DEL",...keys]);
 try{
  for(let i=0;i<SOURCE_SESSION_LIMIT;i++)assert.equal(run(i),1);
  assert.equal(run(SOURCE_SESSION_LIMIT),0);assert.equal(run(0),1);
  for(let i=SOURCE_SESSION_LIMIT+1;i<SOURCE_REQUEST_LIMIT;i++)assert.equal(run(0),1);
  assert.equal(run(0),0);assert.equal(run(SOURCE_SESSION_LIMIT,other),1);
  assert.equal(Number(execFileSync("redis-cli",["HLEN",keys[0]],{encoding:"utf8"})),SOURCE_SESSION_LIMIT+2);
  const ttl=Number(execFileSync("redis-cli",["PTTL",keys[0]],{encoding:"utf8"}));assert.ok(ttl>0&&ttl<=60000);
 }finally{execFileSync("redis-cli",["DEL",...keys]);}
});

import {presenceNamespace} from "../../../../server/village-presence.mjs";
test("Redis V0.1.2 and legacy village visibility stays isolated",()=>{
 const legacy=presenceNamespace("preview","legacy"),current=presenceNamespace("preview","v012"),keys=[...roomKeys(legacy,0),...roomKeys(current,0)];
 const tok=["1".repeat(64),"2".repeat(64),"3".repeat(64)];
 const send=(namespace,token)=>parsePresence(JSON.parse(execFileSync("redis-cli",["--json",...presenceCommand({op:"update",token,x:0,z:0},{namespace,roomCount:1,now:1000}).map(String)],{encoding:"utf8"})));
 execFileSync("redis-cli",["DEL",...keys]);try{assert.equal(send(legacy,tok[0]).visitors.length,0);assert.equal(send(current,tok[1]).visitors.length,0);assert.deepEqual(send(current,tok[2]).visitors.map(v=>v.id),[presenceRoom(tok[1],1).id]);}finally{execFileSync("redis-cli",["DEL",...keys]);}
});
