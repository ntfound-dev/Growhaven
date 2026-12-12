// Manual-only loopback benchmark. No production endpoints or credentials.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {performance} from "node:perf_hooks";
import {randomBytes,createHash} from "node:crypto";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createPresenceHandler} from "../../../../api/village-presence.mjs";
import {presenceRoom,roomKeys,sourceRateKey,MAX_ROOMS,MAX_VISITORS} from "../../../../server/village-presence.mjs";
import {roomCandidates} from "../../../../server/village-room.mjs";
const n=Number(process.env.BENCHMARK_PLAYERS);
if(![1000,10000,100000,1000000].includes(n))throw Error("Select BENCHMARK_PLAYERS: 1000, 10000, 100000 or 1000000");
const count=Math.min(MAX_ROOMS,Math.max(64,Math.ceil(n/18))),workers=32;
const namespace="growhaven:presence:preview:v013",rateNamespace="growhaven:presence:preview",secret=randomBytes(32).toString("hex"),salt=randomBytes(16).toString("hex");
const client=await openLocalRedis(),redis=client.command,assignments=new Map(),tickets=new Array(n);
const token=i=>createHash("sha256").update(salt+":"+i).digest("hex");
// RFC 2544 benchmarking subnet; ten synthetic users per source.
function source(i){const group=Math.floor(i/10);return "198."+(18+Math.floor(group/65536))+"."+Math.floor(group%65536/256)+"."+(group%256);}
let now=Date.now();
const handler=createPresenceHandler({clock:()=>now,makeStore:()=>redis,getSource:req=>req.headers["x-test-source"],env:{VERCEL_ENV:"preview",VILLAGE_ROOM_COUNT:String(count),PRESENCE_RATE_SECRET:secret}});
const server=createServer(async(req,res)=>{
 try{let body="";for await(const chunk of req){body+=chunk;if(body.length>1024){res.writeHead(413).end();return;}}
  req.body=body;res.status=function(code){this.statusCode=code;return this;};res.json=function(value){this.setHeader("content-type","application/json");this.end(JSON.stringify(value));};await handler(req,res);
 }catch{if(!res.headersSent)res.writeHead(500);res.end();}
});
async function cleanup(){
 for(let i=0;i<count;i+=128){const keys=[];for(let j=i;j<Math.min(i+128,count);j++)keys.push(...roomKeys(namespace,j));await redis(["DEL",...keys]);}
 for(let i=0;i<Math.ceil(n/10);i+=128){const keys=[];for(let j=i;j<Math.min(i+128,Math.ceil(n/10));j++)keys.push(sourceRateKey(rateNamespace,source(j*10),secret));await redis(["DEL",...keys]);}
}
try{
 await cleanup();
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const host="127.0.0.1:"+server.address().port,url="http://"+host;
 async function phase(name){
  let next=0,errors=0;const samples=[],examples=[];const start=performance.now();
  await Promise.all(Array.from({length:workers},async()=>{
   while(true){const i=next++;if(i>=n)return;const t=token(i),id=presenceRoom(t,count).id,started=performance.now();
    try{
     const response=await fetch(url,{method:"POST",headers:{origin:"https://"+host,"content-type":"application/json","x-test-source":source(i)},body:JSON.stringify({op:"update",world:"v013",token:t,x:1,z:2,...(tickets[i]?{roomTicket:tickets[i]}:{})}),signal:AbortSignal.timeout(15000)});
     const value=await response.json();assert.equal(response.status,200,JSON.stringify(value));assert.equal(value.state,"ok");assert.ok(roomCandidates(t,count).includes(value.room));assert.ok(value.visitors.length<MAX_VISITORS);assert.ok(typeof value.roomTicket==="string");
     if(name==="heartbeat"){assert.equal(value.room,assignments.get(id));for(const peer of value.visitors){assert.notEqual(peer.id,id);assert.equal(assignments.get(peer.id),value.room);}}
     else {assignments.set(id,value.room);tickets[i]=value.roomTicket;for(const peer of value.visitors)assert.notEqual(peer.id,id);}
    }catch(e){errors++;if(examples.length<5)examples.push(String(e));}
    finally{samples.push(performance.now()-started);}
   }
  }));
  const elapsed=performance.now()-start;samples.sort((a,b)=>a-b);
  const q=p=>Math.round(samples[Math.ceil(p*samples.length)-1]*100)/100;
  console.log("BENCH "+JSON.stringify({phase:name,players:n,rooms:count,workers,errors,elapsedMs:Math.round(elapsed),requestsPerSecond:Math.round(n*1000/elapsed),p50Ms:q(.5),p95Ms:q(.95),p99Ms:q(.99),examples}));
  assert.equal(errors,0,"Request failures: "+examples.join("; "));
 }
 async function census(phase){let total=0,max=0;for(let i=0;i<count;i++){const residents=await redis(["ZCARD",roomKeys(namespace,i)[0]]);assert.ok(residents<=MAX_VISITORS);total+=residents;max=Math.max(max,residents);}
  console.log("BENCH "+JSON.stringify({phase,requested:n,resident:total,maxOccupancy:max,clock:"injected; Redis TTL is real"}));assert.equal(total,n,"Not all requested sessions remained resident");}
 await phase("join");assert.equal(assignments.size,n);await census("join census");now+=5000;await phase("heartbeat");await census("heartbeat census");
}finally{try{server.closeAllConnections();if(server.listening)await new Promise(resolve=>server.close(resolve));await cleanup();}finally{client.close();}}
