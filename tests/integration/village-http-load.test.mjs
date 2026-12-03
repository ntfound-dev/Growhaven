// Loopback-only HTTP benchmark using the actual API handler and real CI Redis.
// A bounded concurrent client pool, never public RPC, Vercel or production Redis.
import test from "node:test";import assert from "node:assert/strict";
import {createServer} from "node:http";import {execFile} from "node:child_process";import {promisify} from "node:util";import {performance} from "node:perf_hooks";
import {createPresenceHandler} from "../../api/village-presence.mjs";
import {roomKeys,presenceRoom,sourceRateKey} from "../../server/village-presence.mjs";
const run=promisify(execFile);
const redis=async cmd=>{const {stdout}=await run("redis-cli",["-h","127.0.0.1","-p","6379","--json",...cmd.map(String)],{timeout:5000,maxBuffer:1024*1024});if(stdout.startsWith("error:"))throw Error(stdout.trim());return JSON.parse(stdout);};
const namespace="growhaven:presence:preview",secret="local-ci-presence-rate-secret";
test("loopback API with real Redis admits and refreshes 1000 sessions at 32 concurrent HTTP requests", {timeout:120000}, async()=>{
 const count=64,n=1000,workers=32,keys=Array.from({length:count},(_,i)=>roomKeys(namespace,i)).flat();
 const tokens=Array.from({length:n},(_,i)=>i.toString(16).padStart(64,"0"));
 // Ten test sessions per synthetic source; never trust this header in production.
 const source=i=>"192.0.2."+(Math.floor(i/10)+1);
 keys.push(...Array.from({length:100},(_,i)=>sourceRateKey(namespace,source(i*10),secret)));
 let now=100000;
 // Clock advances between phases, so this measures HTTP request latency,
 // not wall-clock TTL survival or a sustained five-second polling rate.
 const handler=createPresenceHandler({clock:()=>now,makeStore:()=>redis,getSource:req=>req.headers["x-test-source"],env:{VERCEL_ENV:"preview",VILLAGE_ROOM_COUNT:String(count),PRESENCE_RATE_SECRET:secret}});
 const server=createServer(async(req,res)=>{
  try{
   let body="";for await(const chunk of req){body+=chunk;if(body.length>1024){res.writeHead(413);res.end();return;}}
   req.body=body;
   res.status=function(code){this.statusCode=code;return this;};
   res.json=function(value){this.setHeader("content-type","application/json");this.end(JSON.stringify(value));};
   await handler(req,res);
  }catch{if(!res.headersSent)res.writeHead(500);res.end();}
 });
 await redis(["DEL",...keys]);
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 try{
  const host="127.0.0.1:"+server.address().port,url="http://"+host;
  const expected=new Map(tokens.map(token=>{const r=presenceRoom(token,count);return [r.id,r.room];}));
  async function phase(name){
   let next=0;const latencies=[],errors=[];const started=performance.now();
   await Promise.all(Array.from({length:workers},async()=>{
    while(true){const i=next++;if(i>=n)return;const start=performance.now();
     try{
      const response=await fetch(url,{method:"POST",headers:{origin:"https://"+host,"content-type":"application/json","x-test-source":source(i)},body:JSON.stringify({op:"update",token:tokens[i],x:1,z:2}),signal:AbortSignal.timeout(15000)});
      assert.equal(response.status,200);const result=await response.json();
      const {room,id}=presenceRoom(tokens[i],count);
      assert.equal(result.state,"ok");assert.equal(result.room,room);assert.ok(result.visitors.length<=39);
      for(const visitor of result.visitors){assert.notEqual(visitor.id,id);assert.equal(expected.get(visitor.id),room);}
     }catch(e){errors.push(String(e));}
     finally{latencies.push(performance.now()-start);}
    }
   }));
   const elapsed=performance.now()-started;latencies.sort((a,b)=>a-b);
   const quantile=p=>Math.round(latencies[Math.ceil(p*latencies.length)-1]*100)/100;
   console.log("BENCH presence "+JSON.stringify({phase:name,sessions:n,concurrency:workers,requests:n,errors:errors.length,elapsedMs:Math.round(elapsed),requestsPerSecond:Math.round(n*100000/elapsed)/100,p50Ms:quantile(.5),p95Ms:quantile(.95),p99Ms:quantile(.99)}));
   assert.equal(errors.length,0,errors.slice(0,3).join("; "));
  }
  await phase("join");now+=5000;await phase("heartbeat");
  let total=0;for(let i=0;i<count;i++){const size=await redis(["ZCARD",roomKeys(namespace,i)[0]]);assert.ok(size<=40);total+=size;}
  assert.equal(total,n);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await redis(["DEL",...keys]);}
});
