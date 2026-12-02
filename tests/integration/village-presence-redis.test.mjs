import test from "node:test";import assert from "node:assert/strict";import {execFileSync} from "node:child_process";import {presenceCommand,parsePresence,TTL,MAX_VISITORS} from "../../server/village-presence.mjs";
const namespace="growhaven:ci:presence",a="a".repeat(64),b="b".repeat(64);
function run(body,now){const command=presenceCommand(body,{now,namespace});const raw=execFileSync("redis-cli",["--json",...command.map(String)],{encoding:"utf8"});return parsePresence(JSON.parse(raw));}
test("real Redis atomically shares presence, rejects rapid repeat, expires and leaves",()=>{
 execFileSync("redis-cli",["DEL",namespace+":expiry",namespace+":position"]);
 try{assert.deepEqual(run({op:"update",token:a,x:1,z:2},1000).visitors,[]);
 const second=run({op:"update",token:b,x:2,z:3},1000);assert.equal(second.visitors.length,1);assert.equal(second.visitors[0].x,1);
 assert.equal(run({op:"update",token:a,x:2,z:3},1001).state,"rate");
 assert.equal(run({op:"update",token:a,x:2,z:3},4000).visitors.length,1);
 assert.equal(run({op:"leave",token:b},4001).state,"left");
 assert.equal(run({op:"update",token:a,x:2,z:3},7000).visitors.length,0);
 const after=run({op:"update",token:b,x:0,z:0},7000+TTL+1);assert.equal(after.visitors.length,0);
 for(let i=0;i<MAX_VISITORS-1;i++)assert.equal(run({op:"update",token:i.toString(16).padStart(64,"0"),x:0,z:0},7000+TTL+1).state,"ok");
 assert.equal(run({op:"update",token:"c".repeat(64),x:0,z:0},7000+TTL+1).state,"full");
 }finally{execFileSync("redis-cli",["DEL",namespace+":expiry",namespace+":position"]);}
});
